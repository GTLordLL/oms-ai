/**
 * 商品简要信息 (用于关联规则展示)
 */
export interface ProductBrief {
  skuCode: string;
  productName: string;
  mainImage: string;
}

/**
 * 关联规则数据项
 */
export interface AssociationRule {
  id: number;
  anteProducts: ProductBrief[]; // 关联前项 (如果你买了这些...)
  consProducts: ProductBrief[]; // 关联后项 (...那么你可能还会买这些)
  support: number; // 支持度：这些商品组合在总订单中出现的概率
  confidence: number; // 置信度：买了 A 后买 B 的概率
  lift: number; // 提升度：衡量 A 对 B 的购买驱动力 (>1 表示强关联)
  suggestion: string; // 业务建议 (如：捆绑销售、交叉陈列)
  strengthLevel: string; // 关联强度：HIGH, MEDIUM, LOW
}

/**
 * 任务状态类型
 */
export type TaskStatus = "processing" | "success" | "error";

/**
 * 状态查询响应
 */
export interface AssociationStatusResponse {
  status: TaskStatus;
  data: any;
}
