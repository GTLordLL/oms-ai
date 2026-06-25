import json
import asyncio
from app.config.RedisConfig import redis_client
from app.service.ForecastService import ForecastService
from app.client.JavaCallbackClient import JavaCallbackClient
from app.dto.ForecastDTO import RedisTask

class RedisTaskListener:
    def __init__(self):
        self.forecast_service = ForecastService()
        self.callback_client = JavaCallbackClient()
        self.queue_name = "q:forecast:tasks"


    def clean_java_format(self, data):
        """递归清理 Java Jackson 序列化带入的类路径信息"""
        if isinstance(data, list):
            # 如果是 ["java.util.HashMap", {...}] 这种结构
            if len(data) == 2 and isinstance(data[0], str) and "." in data[0]:
                return self.clean_java_format(data[1])
            # 如果是普通的列表 [item1, item2]
            return [self.clean_java_format(item) for item in data]
        elif isinstance(data, dict):
            # 递归处理字典的每一个 value
            return {k: self.clean_java_format(v) for k, v in data.items()}
        return data
    

    async def listen(self):
        print(f"Inventory Listener started on {self.queue_name}...")
        while True:
            try:
                msg = await redis_client.brpop(self.queue_name, timeout=5) # type: ignore
                if msg:
                    # 1. 解析原始 JSON
                    raw_json = json.loads(msg[1])
                    
                    # 2. 清理 Java 格式并强制标记为字典类型
                    cleaned_data = self.clean_java_format(raw_json)
                    
                    # 核心修正：显式判断 cleaned_data 是否为满足条件的字典
                    if isinstance(cleaned_data, dict) and "taskId" in cleaned_data and "payload" in cleaned_data:
                        
                        # 3. 过滤 history 中的空日期（针对你之前 log 里的 ds: null）
                        payload = cleaned_data["payload"]
                        if isinstance(payload, dict) and "history" in payload:
                            payload["history"] = [
                                h for h in payload["history"] 
                                if isinstance(h, dict) and h.get("ds") is not None
                            ]

                        # 4. 实例化 DTO
                        task = RedisTask(**cleaned_data)
                        
                        # 5. 提交到线程池运行 Prophet
                        loop = asyncio.get_running_loop()
                        result = await loop.run_in_executor(
                            None, self.forecast_service.predict_sales, task.payload, task.taskId
                        )
                        
                        # 6. 回调 Java (核心修改处)
                        # 将 result 转换为字典，并赋值给参数名 payload
                        # 由于销量预测使用的是默认 URL (default_forecast_url)，所以不需要传 url_path
                        await self.callback_client.send_result(
                            payload=result.model_dump(mode='json')
                        )
                        
                        print(f"✅ SKU单品销量预测任务 {task.taskId} 完成并已回调")
                    else:
                        print(f"⚠️ 收到无效的任务格式: {cleaned_data}")

            except Exception as e:
                print(f"❌ Listener Error: {e}")
            await asyncio.sleep(0.1)


async def start_forecast_worker():
    listener = RedisTaskListener()
    try:
        await listener.listen()
    except asyncio.CancelledError:
        print("Worker task cancelled safely.")
    except Exception as e:
        print(f"Worker crashed: {e}")