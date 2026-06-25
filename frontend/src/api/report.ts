import request from "@/utils/request";
import type { PageResult } from "@/types/common";
import type { ReportVO, ReportQueryDTO, ReportStatusVO } from "@/types/report";

/**
 * 分页查询历史报告
 * GET /api/ai/report/page
 */
export function getReportPage(params: ReportQueryDTO) {
  return request.get<PageResult<ReportVO>>("/ai/report/page", { params });
}

/**
 * 根据 ID 获取分析报告
 * GET /api/ai/report/get/{id}
 */
export function getReportById(id: string | number) {
  // 注意：这里使用模板字符串拼接 ID
  return request.get<ReportVO>(`/ai/report/get/${id}`);
}

/**
 * 获取最新的分析报告
 * GET /api/ai/report/latest
 */
export function getLatestReport() {
  return request.get<ReportVO>("/ai/report/latest");
}

/**
 * 触发生成报告
 * POST /api/ai/report/generate
 */
export function generateReport() {
  // 假设后端返回任务 ID 或初始状态
  return request.post<string>("/ai/report/generate");
}

/**
 * 检查报告生成状态
 * GET /api/ai/report/check-status
 * 成功时 data 字段包含 { status: "...", data: { reportId: Long } }
 */
export function checkReportStatus(jobId?: string) {
  return request.get<ReportStatusVO>("/ai/report/check-status", {
    params: { jobId },
  });
}
