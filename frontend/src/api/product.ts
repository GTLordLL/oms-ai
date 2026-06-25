import request from "@/utils/request";
import type { PageResult } from "@/types/common";
import type {
  ProductVO,
  ProductQueryDTO,
  ProductCreateDTO,
  ProductUpdateDTO,
} from "@/types/product";

/** 分页查询商品 */
export function getProductPage(data: ProductQueryDTO) {
  return request.post<PageResult<ProductVO>>("/products/page", data);
}

/** 商品上新 (创建) */
export function createProduct(data: ProductCreateDTO) {
  return request.post<void>("/products/create", data);
}

/** 修改商品 */
export function updateProduct(data: ProductUpdateDTO) {
  return request.put<void>("/products/update", data);
}

/** 删除商品 */
export function deleteProduct(id: number) {
  return request.delete<void>(`/products/delete/${id}`);
}

/** 查询商品详情(含所有SKU) */
export function getProductDetails(id: number) {
  // 注意路径对应你的后端：/api/products/details/{id}
  return request.get<any>(`/products/details/${id}`);
}
