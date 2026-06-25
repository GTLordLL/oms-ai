import request from "@/utils/request";
import type {
  AssociationRule,
  AssociationStatusResponse,
} from "@/types/association";

/**
 * 购物篮关联分析模块接口
 */
export const associationApi = {
  /**
   * 启动关联分析任务
   * POST /api/association/analyze
   * @returns taskId (string)
   */
  analyze() {
    // 拦截器会返回 Result.data，即 taskId
    return request.post<string>("/association/analyze");
  },

  /**
   * 查询分析任务状态
   * GET /api/association/status/{taskId}
   */
  getTaskStatus(taskId: string) {
    return request.get<AssociationStatusResponse>(
      `/association/status/${taskId}`,
    );
  },

  /**
   * 获取关联规则列表
   * GET /api/association/list
   */
  getRuleList() {
    return request.get<AssociationRule[]>("/association/list");
  },
};
