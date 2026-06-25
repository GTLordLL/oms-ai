import request from "@/utils/request"; // 假设你的 axios 封装在 utils 下
import type { LoginDTO, LoginVO } from "@/types/login";

/**
 * 用户登录接口
 * @param data 包含用户名和密码
 * @returns 返回 LoginVO 包含 token 和用户信息
 */
export function loginApi(data: LoginDTO): Promise<LoginVO> {
  return request.post<LoginVO>("/auth/login", data);
}

/**
 * 获取当前用户信息 (可选，如果后续需要单独校验 Token 有效性)
 */
export function getUserInfoApi() {
  return request.get("/auth/info");
}
