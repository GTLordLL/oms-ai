from pydantic import BaseModel
from datetime import date
from typing import List

# 1. 先定义基础组件 (SalesHistory)
class SalesHistory(BaseModel):
    ds: date
    y: float  # 虽然销量是 int，但 Prophet 处理时通常转为 float

# 2. 定义请求体 (ForecastRequest) - 被 RedisTask 引用
class ForecastRequest(BaseModel):
    skuId: int
    skuCode: str
    horizon: int = 30
    history: List[SalesHistory]

# 3. 定义 Redis 包装任务 (注意：这里删除了原来的 from .analysis import ...)
class RedisTask(BaseModel):
    taskId: str
    payload: ForecastRequest

# 4. 定义预测点结果
class PredictionPoint(BaseModel):
    ds: date
    yhat: float
    yhatUpper: float
    yhatLower: float

# 5. 定义整体回调结构
class ForecastCallback(BaseModel):
    taskId: str
    skuId: int
    skuCode: str
    predictions: List[PredictionPoint]
    totalForecast7Days: float
    totalForecast30Days: float