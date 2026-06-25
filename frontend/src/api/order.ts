import request from "@/utils/request";
import type { PageResult } from "@/types/common";
import type {
  OrderVO,
  OrderQueryDTO,
  OrderCreateDTO,
  OrderUpdateDTO,
  OrderCancelDTO,
  SimulateStatusVO,
} from "@/types/order";

/** 分页查询订单 */
export function getOrderPage(data: OrderQueryDTO) {
  return request.post<PageResult<OrderVO>>("/orders/page", data);
}

/** 获取订单详情 (包含明细 items) */
export function getOrderDetail(id: number) {
  return request.get<OrderVO>(`/orders/details/${id}`);
}

/** 手动创建新订单 */
export function createOrder(data: OrderCreateDTO) {
  return request.post<void>("/orders/create", data);
}

/** 手动更新订单信息/状态 */
export function updateOrder(data: OrderUpdateDTO) {
  return request.put<void>("/orders/update", data);
}

/** 手动执行发货 */
export function shipOrder(id: number, logisticsNo: string) {
  // 必须把 logisticsNo 拼在 URL 后面
  return request.put<void>(
    `/orders/ship/${id}?logisticsNo=${encodeURIComponent(logisticsNo)}`,
  );
}

/** 手动取消订单 */
export function cancelOrder(orderId: number, data: OrderCancelDTO) {
  return request.put<void>(`/orders/cancel/${orderId}`, data);
}

/**
 * AI 模拟顾客下单
 * POST /api/orders/ai/simulate
 * 异步触发 Dify 工作流，返回任务 ID
 */
export function simulateAiOrder(times: number) {
  return request.post<string>("/orders/ai/simulate", { times });
}

/**
 * 检查 AI 模拟下单生成状态
 * GET /api/orders/ai/simulate/check-status
 * @param jobId 触发下单时返回的任务 ID
 */
export function checkSimulateStatus(jobId?: string) {
  return request.get<SimulateStatusVO>("/orders/ai/simulate/check-status", {
    params: { jobId },
  });
}
