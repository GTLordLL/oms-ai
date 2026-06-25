import request from "@/utils/request";
import type {
  DashboardFullData,
  DashboardMetrics,
  SalesAnalysis,
} from "@/types/dashboard";

/**
 * 获取看板完整聚合数据（初次进入页面使用）
 */
export function getDashboardFull() {
  return request.get<DashboardFullData>("/dashboard/full");
}

/**
 * 仅获取实时核心指标（用于定时刷新或手动局部刷新指标卡）
 */
export function getDashboardMetrics() {
  return request.get<DashboardMetrics>("/dashboard/metrics");
}

/**
 * 仅获取销售分析数据
 */
export function getDashboardSalesAnalysis() {
  return request.get<SalesAnalysis>("/dashboard/sales-analysis");
}
