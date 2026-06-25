import json
import asyncio
from app.config.RedisConfig import redis_client
from app.service.AssociationService import AssociationService
from app.client.JavaCallbackClient import JavaCallbackClient  # 确保这个 client 能支持不同的 callback 路径
from app.dto.association import RedisAssociationTask, AssociationResultCallback

class AssociationTaskListener:
    def __init__(self):
        self.association_service = AssociationService()
        self.callback_client = JavaCallbackClient()
        self.queue_name = "q:association:tasks"
        self.callback_url = "/api/association/callback" # 明确关联分析的回调地址

    def clean_java_format(self, data):
        """复用你的 Jackson 清理逻辑"""
        if isinstance(data, list):
            if len(data) == 2 and isinstance(data[0], str) and "." in data[0]:
                return self.clean_java_format(data[1])
            return [self.clean_java_format(item) for item in data]
        elif isinstance(data, dict):
            return {k: self.clean_java_format(v) for k, v in data.items()}
        return data

    async def listen(self):
        print(f"🚀 Association Analysis Listener started on {self.queue_name}...")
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
                        task = RedisAssociationTask(**cleaned_data)
                        
                        print(f"📦 正在处理关联分析任务: {task.taskId}, 样本量: {len(task.payload.transactions)}")

                        # 4. 在线程池中运行 FP-Growth (避免阻塞异步循环)
                        loop = asyncio.get_running_loop()
                        rules = await loop.run_in_executor(
                            None, self.association_service.analyze_patterns, task.payload
                        )

                        # 5. 构造回调对象
                        callback_data = AssociationResultCallback(
                            taskId=task.taskId,
                            rules=rules
                        )

                        # 6. 回传结果给 Java
                        # 核心修正：将 callback_data 序列化为字典，并作为 payload 参数传入
                        await self.callback_client.send_result(
                            payload=callback_data.model_dump(mode='json'), # 变量匹配：使用刚才构造好的 callback_data
                            url_path=self.callback_url
                        )
                        print(f"✅ 购物篮关联分析任务 {task.taskId} 完成，挖掘出 {len(rules)} 条规则")
                    else:
                        print(f"⚠️ 无效的任务格式: {cleaned_data}")

            except Exception as e:
                print(f"❌ Association Listener Error: {e}")
            
            await asyncio.sleep(0.1)

async def start_association_worker():
    listener = AssociationTaskListener()
    try:
        await listener.listen()
    except Exception as e:
        print(f"Association Worker crashed: {e}")