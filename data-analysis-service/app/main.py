import asyncio
from fastapi import FastAPI
from contextlib import asynccontextmanager

# 1. 导入三个 Listener 的启动函数
from app.service.ForecastTaskListener import start_forecast_worker
from app.service.AssociationTaskListener import start_association_worker
from app.service.RfmTaskListener import start_rfm_worker  # 新增 RFM

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 【启动阶段】
    print("🚀 Starting All Data Analysis Services (Prophet, FP-Growth, K-Means)...")
    
    # 2. 为三个队列监听器创建并发任务
    # 它们会分别监听 q:forecast:tasks, q:association:tasks, q:rfm:tasks
    forecast_task = asyncio.create_task(start_forecast_worker())
    association_task = asyncio.create_task(start_association_worker())
    rfm_task = asyncio.create_task(start_rfm_worker())
    
    yield
    
    # 【关闭阶段】: 优雅停止所有后台任务
    print("🛑 Shutting down all worker services...")
    forecast_task.cancel()
    association_task.cancel()
    rfm_task.cancel()
    
    # 确保任务安全取消
    try:
        await asyncio.gather(
            forecast_task, 
            association_task, 
            rfm_task, 
            return_exceptions=True
        )
    except Exception as e:
        print(f"Error during shutdown: {e}")

app = FastAPI(lifespan=lifespan)

@app.get("/health")
def health_check():
    return {
        "status": "running",
        "active_services": [
            "sales_forecast (Prophet)", 
            "association_rules (FP-Growth)", 
            "rfm_clustering (K-Means)"
        ]
    }