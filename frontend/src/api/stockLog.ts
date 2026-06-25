import request from "@/utils/request";
import type { PageResult } from "@/types/common";
import type { StockLogVO, StockLogQueryDTO } from "@/types/stockLog";

/** 分页查询库存流水记录 */
export function getStockLogPage(data: StockLogQueryDTO) {
  return request.post<PageResult<StockLogVO>>("/stockLogs/page", data);
}
