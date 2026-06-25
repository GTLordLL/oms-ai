/**
 * SKU 相关数据模型
 */

// --- 1. 查询与返回 (VO/Query) ---

/** SKU 分页查询参数 - 对应 SkuQueryDTO */
export interface SkuQueryDTO {
  page: number;
  size: number;
  productId?: number;
  keyword?: string;
  lowStock?: boolean; // 是否只看库存不足
  minPrice?: number;
  maxPrice?: number;
  productName?: string;
}

/** SKU 视图对象 - 对应分页列表中的每一项 SkuVO */
export interface SkuVO {
  id: number;
  productId: number;
  skuCode: string;
  specs: string; // 规格详情
  costPrice: number; // 成本价
  originPrice: number; // 零售价/原价
  stockQuantity: number; // 当前库存
  alertQuantity: number; // 预警水位
  isStockSafe: boolean; // 库存是否安全
}

// --- 2. 增删改 (DTO) ---

/** 修改 SKU - 对应 SkuUpdateDTO */
export interface SkuUpdateDTO {
  id: number;
  skuCode: string;
  specs: string;
  costPrice: number;
  originPrice: number;
  alertQuantity: number;
}

/** 手动退货入库 - 对应 RefundInboundDTO */
export interface RefundInboundDTO {
  platformOrderSn?: string;
  relationId: string; // 关联单号
  skuId: number;
  changeCount: number; // 入库数量
  operator: string; // 操作人
  remark?: string; // 备注
}

/** 手动采购入库 - 对应 PurchaseInboundDTO */
export interface PurchaseInboundDTO {
  skuId: number;
  changeCount: number;
  relationId: string;
  operator: string;
}
