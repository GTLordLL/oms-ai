/**
 * AI 分析报告对象
 */
export interface ReportVO {
  /** 报告 ID (新增字段) */
  id: number | string;
  /** 报告日期 */
  reportDate: string;
  /** 报告类型名称 (如：经营日报) */
  reportTypeName: string;
  /** 报告核心内容 */
  content: string;
  /** AI 推理过程/深度分析 */
  reasoning: string;
  /** 汇总指标数据 */
  summaryData: Record<string, any>;
  /** 使用的模型名称 */
  modelName: string;
  /** 消耗的 Token 数量 */
  tokensUsed: number;
  /** 创建时间 */
  createTime: string;
}

/**
 * 报告状态检查返回结果
 */
export interface ReportStatusVO {
  /** 状态标识 (如 "processing", "success", "failed") */
  status: string;
  /** * 成功时此字段包含数据，例如 { reportId: 12345 }
   * 注意：根据你的 API 描述，成功时内部 data 只有 Long reportId
   */
  data: {
    reportId?: number | string;
    [key: string]: any;
  };
}

/**
 * 报告分页查询参数
 * 匹配 GET /api/ai/report/page 的 Params
 */
export interface ReportQueryDTO {
  /** 当前页码 (后端通常对应 query 里的 current) */
  current?: number;
  /** 每页条数 (后端通常对应 query 里的 size) */
  size?: number;
  /** 可选：按日期过滤 */
  reportDate?: string;
}
