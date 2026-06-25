import request from "@/utils/request";
import type { PageResult } from "@/types/common";
import type {
  SkuVO,
  SkuQueryDTO,
  SkuUpdateDTO,
  RefundInboundDTO,
  PurchaseInboundDTO,
} from "@/types/sku";

/** 分页查询 SKU */
export function getSkuPage(data: SkuQueryDTO) {
  return request.post<PageResult<SkuVO>>("/skus/page", data);
}

/** 更新 SKU 信息 */
export function updateSku(data: SkuUpdateDTO) {
  return request.put<void>("/skus/update", data);
}

/** 采购入库 */
export function purchaseInbound(data: PurchaseInboundDTO) {
  return request.put<void>("/skus/inbound/purchase", data);
}

/** 退货入库 */
export function refundInbound(data: RefundInboundDTO) {
  return request.put<void>("/skus/inbound/refund", data);
}

/** 删除 SKU */
export function deleteSku(id: number) {
  return request.delete<void>(`/skus/delete/${id}`);
}

/** 根据商品 ID 查询 SKU 列表 */
export function getSkuListByProductId(productId: number) {
  return request.get<SkuVO[]>(`/skus/list/${productId}`);
}
