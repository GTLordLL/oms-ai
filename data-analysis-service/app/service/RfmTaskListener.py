import json
import asyncio
from app.config.RedisConfig import redis_client
from app.service.RfmService import RfmService
from app.client.JavaCallbackClient import JavaCallbackClient
from app.dto.rfm import RedisRfmTask

class RfmTaskListener:
    def __init__(self):
        self.rfm_service = RfmService()
        self.callback_client = JavaCallbackClient()
        self.queue_name = "q:rfm:tasks"
        self.callback_url = "/api/rfm/callback"

    def clean_java_format(self, data):
        """递归清理 Java Jackson 序列化信息"""
        if isinstance(data, list):
            if len(data) == 2 and isinstance(data[0], str) and "." in data[0]:
                return self.clean_java_format(data[1])
            return [self.clean_java_format(item) for item in data]
        elif isinstance(data, dict):
            return {k: self.clean_java_format(v) for k, v in data.items()}
        return data

    async def listen(self):
        print(f"📊 RFM Clustering Listener started on {self.queue_name}...")
        while True:
            try:
                # 1. 从 Redis 阻塞式弹出任务
                msg = await redis_client.brpop(self.queue_name, timeout=5) # type: ignore
                if msg:
                    # 2. 解析与清理数据
                    raw_json = json.loads(msg[1])
                    cleaned_data = self.clean_java_format(raw_json)

                    if isinstance(cleaned_data, dict) and "taskId" in cleaned_data:
                        # 3. 实例化 DTO
                        task = RedisRfmTask(**cleaned_data)
                        
                        print(f"👥 正在处理 RFM 聚类任务: {task.taskId}, 样本用户数: {len(task.payload.metrics)}")

                        # 4. 在线程池中运行 K-Means (涉及大量矩阵运算，不阻塞事件循环)
                        loop = asyncio.get_running_loop()
                        # 注意：analyze_clusters 返回的是 RfmResultCallback 对象
                        result_dto = await loop.run_in_executor(
                            None, self.rfm_service.analyze_clusters, task.payload
                        )

                        # 5. 回传结果给 Java
                        # 使用 model_dump(mode='json') 将 Pydantic 对象转为字典
                        await self.callback_client.send_result(
                            payload=result_dto.model_dump(mode='json'), 
                            url_path=self.callback_url
                        )
                        print(f"✅ RFM 用户价值分层任务 {task.taskId} 处理完成，已划分 {len(result_dto.clusterLabels)} 个群体")
                    else:
                        print(f"⚠️ 无效的 RFM 任务格式: {cleaned_data}")

            except Exception as e:
                print(f"❌ RFM Listener Error: {e}")
            
            await asyncio.sleep(0.1)

async def start_rfm_worker():
    listener = RfmTaskListener()
    try:
        await listener.listen()
    except Exception as e:
        print(f"RFM Worker crashed: {e}")