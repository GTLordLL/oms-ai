/**
 * 订单状态常量 (代替 enum)
 */
export const OrderStatusEnum = {
  WAIT_PAY: 0,
  WAIT_DELIVER: 1,
  DELIVERED: 2,
  SUCCESS: 3,
  CANCELLED: 4,
  AFTER_SALE: 5,
} as const;

/** 订单来源平台 */
export type SourcePlatform = "TAOBAO" | "JD" | "PDD" | "MANUAL_CREATE";

// --- 1. 查询与详情相关 ---

/** 订单明细项 (用于详情页展示) */
export interface OrderItemVO {
  id: number;
  orderId: number;
  skuId: number;
  skuCode: string;
  quantity: number;
  unitPrice: number;
  unitCost: number; // 成本价
  totalPrice: number; // 该项总价
  estimatedProfit: number; // 预计利润
}

/** 订单分页查询参数 */
export interface OrderQueryDTO {
  page: number;
  size: number;
  platformOrderSn?: string;
  sourcePlatform?: string;
  status?: number; // 建议传数字 0-5
  keyword?: string; // 模糊搜索：买家昵称/收货人
  receiverMobile?: string;
  payTimeStart?: string;
  payTimeEnd?: string;
  createTimeStart?: string;
  createTimeEnd?: string;
}

/** 订单视图对象 (包含列表和详情) */
export interface OrderVO {
  id: number;
  platformOrderSn: string;
  sourcePlatform: string;
  totalAmount: number;
  payAmount: number;
  postFee: number;
  status: number; // 数字状态，用于判断
  statusName: string; // 文字状态，用于展示
  buyerNick: string;
  receiverName: string;
  receiverMobile: string;
  receiverAddress: string;
  logisticsNo: string;
  payTime: string;
  createTime: string;
  // 详情接口返回时包含此明细数组
  items?: OrderItemVO[];
}

// --- 2. 操作相关 (DTO) ---

/** 手动创建订单请求 */
export interface OrderCreateDTO {
  platformOrderSn: string;
  sourcePlatform: "MANUAL_CREATE";
  totalAmount: number;
  payAmount: number;
  postFee: number;
  receiverName: string;
  receiverMobile: string;
  receiverAddress: string;
  items: {
    skuId: number;
    quantity: number;
    unitPrice: number;
  }[];
}

/** 更新订单信息/状态请求 */
export interface OrderUpdateDTO {
  id: number;
  receiverName?: string;
  receiverMobile?: string;
  receiverAddress?: string;
  logisticsNo?: string;
  // 这里后端定义的可能是字符串枚举名，如 "DELIVERED"
  status?: keyof typeof OrderStatusEnum;
}

/** 取消订单请求体 */
export interface OrderCancelDTO {
  operator: string;
  reason: string;
}

/** 订单详情分页查询参数 */
export interface OrderItemQueryDTO {
  page: number;
  size: number;
  orderId?: number;
  skuId?: number;
  keyword?: string; // 通常匹配 skuCode 或商品名称
  minPrice?: number;
  maxPrice?: number;
}

/**
 * AI 模拟下单状态定义
 */
export interface SimulateStatusVO {
  /** * 状态标识
   * "processing": 模拟中
   * "success": 模拟完成
   * "failed": 模拟失败
   */
  status: "processing" | "success" | "failed" | string;
  /** 预留扩展数据 */
  data: Record<string, any>;
}
