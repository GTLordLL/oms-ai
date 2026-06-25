from pydantic import BaseModel, Field
from typing import List, Optional

# --- 接收侧：来自 Redis 的任务请求 ---

class AssociationTaskRequest(BaseModel):
    """
    对应 Java 的 AssociationTaskRequestDTO
    """
    taskId: str
    transactions: List[List[str]] = Field(..., description="订单-商品矩阵，例如 [['A', 'B'], ['C']]")
    minSupport: float = Field(default=0.05, ge=0.0, le=1.0)
    minConfidence: float = Field(default=0.3, ge=0.0, le=1.0)

class RedisAssociationTask(BaseModel):
    """
    包裹 taskId 和 payload 的容器（适配 Redis 里的 message 结构）
    """
    taskId: str
    payload: AssociationTaskRequest


# --- 发送侧：回传给 Java 的分析结果 ---

class AssociationRule(BaseModel):
    """
    单条关联规则：{A} -> {B}
    """
    antecedents: List[str] = Field(..., description="前项（因）")
    consequents: List[str] = Field(..., description="后项（果）")
    support: float = Field(..., description="支持度")
    confidence: float = Field(..., description="置信度")
    lift: float = Field(..., description="提升度 (Lift > 1 表示正相关)")
    count: int = Field(..., description="该组合出现的频次")

class AssociationResultCallback(BaseModel):
    """
    对应 Java 的 AssociationResultDTO
    """
    taskId: str
    rules: List[AssociationRule]