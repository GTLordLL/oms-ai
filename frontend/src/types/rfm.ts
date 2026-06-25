/**
 * RFM 用户价值等级明细
 */
export interface RFMUserDetail {
  buyerIdentifier: string; // 用户标识 (如手机号或 ID)
  buyerNick: string; // 用户昵称
  recency: number; // R: 最近一次消费间隔 (天)
  frequency: number; // F: 消费频率 (次)
  monetary: number; // M: 消费金额 (元)
  customerLevel: string; // 聚类后的等级名称 (如：重要价值客户)
  lastOrderTime: string; // 最后一次下单时间
}

/**
 * 等级分布统计
 */
export interface RFMLevelStat {
  levelName: string;
  count: number;
  percentage: number;
  avgR: number;
  avgF: number;
  avgM: number;
}

/**
 * RFM 看板总览数据
 */
export interface RFMDashboardData {
  totalUsers: number;
  levelStats: RFMLevelStat[];
  userDetails: RFMUserDetail[]; // 通常是 Top N 高价值用户
}

/**
 * 分页查询参数
 */
export interface RFMPageParams {
  page: number;
  size: number;
  level?: string; // 按等级过滤
  keyword?: string; // 手机号或昵称搜索
}

/**
 * 任务状态
 */
export interface RFMStatusResponse {
  status: "processing" | "success" | "error";
  data: any;
}
