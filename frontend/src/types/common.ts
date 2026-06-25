/**
 * 统一接口返回结构 - 对应后端 ResultDTO<T>
 */
export interface Result<T = any> {
  code: number; // 0 为成功，非 0 为失败
  message: string; // 提示信息
  data: T; // 泛型数据
}

/**
 * 分页返回结果包装 - 对应后端 PageResultDTO<T>
 */
export interface PageResult<T = any> {
  total: number; // 总记录数
  list: T[]; // 数据列表
}

/**
 * 通用分页查询参数 (如果你后端 PageQueryDTO 也有公共父类的话)
 */
export interface PageQueryParam {
  pageNum: number;
  pageSize: number;
}
