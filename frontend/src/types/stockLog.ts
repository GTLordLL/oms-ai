/** * 库存变动类型常量
 */
export const StockLogType = {
  NEW_PRODUCT_IN: 1, // 商品上新
  SALE_OUT: 2, // 销售出库
  REFUND_IN: 3, // 退货入库
  ADJUST: 4, // 盘点调整
  REPLENISH_IN: 5, // 采购补货
  CANCEL_RETURN: 6, // 订单取消回库
} as const;

export type StockLogTypeVal = (typeof StockLogType)[keyof typeof StockLogType];

/** 库存流水分页查询参数 */
export interface StockLogQueryDTO {
  page: number;
  size: number;
  skuId?: number;
  keyword?: string; // 通常匹配 SKU 编码或关联单号
  type?: StockLogTypeVal;
  operator?: string;
  startTime?: string;
  endTime?: string;
}

/** 库存流水记录对象 - StockLogVO */
export interface StockLogVO {
  id: number;
  skuId: number;
  skuCode: string;
  type: number;
  typeName: string; // 类型名称（后端通常直接返回 "采购入库"）
  changeCount: number; // 变动数量（正数增加，负数减少）
  beforeCount: number; // 变动前库存
  afterCount: number; // 变动后库存
  relationId: string; // 关联单号（如订单号或采购单号）
  operator: string; // 操作人
  createTime: string; // 记录时间
}
