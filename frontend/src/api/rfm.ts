import request from "@/utils/request";
import type {
  RFMUserDetail,
  RFMDashboardData,
  RFMPageParams,
  RFMStatusResponse,
} from "@/types/rfm";

/**
 * RFM 用户价值分析模块接口
 */
export const rfmApi = {
  /**
   * 启动 K-Means 聚类分析任务 (FastAPI 处理)
   * POST /api/rfm/analyze
   * @returns taskId
   */
  analyze() {
    return request.post<string>("/rfm/analyze");
  },

  /**
   * 查询分析状态
   * GET /api/rfm/status/{taskId}
   */
  getTaskStatus(taskId: string) {
    return request.get<RFMStatusResponse>(`/rfm/status/${taskId}`);
  },

  /**
   * 分页查询用户价值明细
   * POST /api/rfm/page
   */
  getUserPage(queryDTO: RFMPageParams) {
    // 必须使用 request.post，且数据直接作为第二个参数传入
    return request.post<{ total: number; list: RFMUserDetail[] }>(
      "/rfm/page",
      queryDTO,
    );
  },

  /**
   * 获取 RFM 看板数据 (可视化图表用)
   * GET /api/rfm/dashboard
   */
  getDashboard() {
    return request.get<RFMDashboardData>("/rfm/dashboard");
  },
};
