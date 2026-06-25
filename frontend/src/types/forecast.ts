/**
 * 销量趋势枚举
 */
export type TrendType = "up" | "down" | "stable";

/**
 * 风险等级枚举
 */
export type RiskLevel = "low" | "medium" | "high";

/**
 * 任务状态枚举 (对应 Redis 状态机)
 */
export type TaskStatus = "none" | "processing" | "success" | "error";

/**
 * 单条预测记录 (对应后端 ForecastRecord)
 */
export interface ForecastRecord {
  id: number;
  skuId: number;
  skuCode: string;
  forecastDate: string; // 日期字符串，如 "2026-03-19"
  forecastValue: number; // 预测中心值
  upperBound: number; // 置信区间上界
  lowerBound: number; // 置信区间下界
  computeTime: string; // 计算时间
}

/**
 * SKU 预测详情数据 (对应后端 SKUForecastVO)
 */
export interface ForecastDetail {
  skuId: number;
  skuCode: string;
  productName: string;
  category: string;
  currentStock: number;
  alertQuantity: number;
  demandNext7Days: number | null; // 考虑到初始可能为 null
  demandNext30Days: number | null;
  suggestedReplenishment: number | null;
  trend: string | null; // 后端返回的是大写字符串，这里先用 string 兼容
  riskLevel: string | null; // 同上

  // --- 新增字段 ---
  records?: ForecastRecord[]; // 设为可选，因为列表页通常不带这个字段
}

/**
 * 异步任务状态响应
 */
export interface TaskStatusResponse {
  status: TaskStatus;
  data: any; // 如果 success 后返回具体数据，可在此扩展
}
