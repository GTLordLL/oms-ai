import type { SkuUpdateDTO } from "./sku";

/**
 * 0: 下架/草稿, 1: 上架
 */
// 用常量对象代替 enum
export const ProductStatus = {
  OFF_SHELF: 0,
  ON_SHELF: 1,
} as const;

// 定义状态的类型 (0 | 1)
export type ProductStatusType =
  (typeof ProductStatus)[keyof typeof ProductStatus];
// --- 1. 查询相关 ---

/** 商品分页查询参数 */
export interface ProductQueryDTO {
  page: number;
  size: number;
  keyword?: string;
  category?: string;
  status?: ProductStatusType;
  startTime?: string;
  endTime?: string;
}

/** 商品简要信息 (用于分页列表展示) */
export interface ProductVO {
  id: number;
  name: string;
  category: string;
  mainImage: string;
  status: ProductStatusType;
  createTime: string;
}

// --- 2. 增删改相关 ---

/** 商品上新请求体 - 对应 ProductCreateDTO */
export interface ProductCreateDTO {
  product: {
    name: string;
    category: string;
    mainImage: string;
    status: ProductStatusType;
  };
  skus: {
    skuCode: string;
    specs: string;
    costPrice: number;
    originPrice: number;
    stockQuantity: number;
    alertQuantity: number;
  }[];
}

/** 修改商品请求体 - 对应 ProductUpdateDTO */
export interface ProductUpdateDTO {
  id: number;
  name: string;
  category: string;
  mainImage: string;
  status: ProductStatusType;
  skus: SkuUpdateDTO[];
}
