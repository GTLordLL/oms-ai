from pydantic import BaseModel, Field
from typing import List, Dict, Any
from decimal import Decimal

# --- 接收侧：来自 Redis 的任务请求 ---

class UserRfmMetric(BaseModel):
    """
    对应 Java 的 UserRfmMetric 内部类
    """
    identifier: str = Field(..., description="用户唯一标识（如用户名或 ID）")
    r: int = Field(..., description="Recency: 距离上次购买的天数")
    f: int = Field(..., description="Frequency: 购买频次")
    m: Decimal = Field(..., description="Monetary: 累计消费金额")

class RfmTaskRequest(BaseModel):
    """
    对应 Java 的 RfmTaskRequestDTO
    """
    taskId: str
    metrics: List[UserRfmMetric]

class RedisRfmTask(BaseModel):
    """
    包裹 taskId 和 payload 的容器
    """
    taskId: str
    payload: RfmTaskRequest


# --- 发送侧：回传给 Java 的分析结果 ---

class RfmUserResult(BaseModel):
    """
    单个用户的聚类结果
    """
    identifier: str
    cluster: int = Field(..., description="所属簇 ID (如 0, 1, 2)")

class RfmResultCallback(BaseModel):
    """
    对应 Java 的 /api/rfm/callback 请求体
    """
    taskId: str
    results: List[RfmUserResult]
    # clusterLabels 用于描述每个簇的特征，例如 {"0": "高价值忠诚客户", "1": "流失预警客户"}
    clusterLabels: Dict[str, str] = Field(default_factory=dict)