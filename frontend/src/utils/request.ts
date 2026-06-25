import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
  type AxiosResponse,
} from "axios";
import { ElMessage } from "element-plus"; // 假设你使用 Element Plus 提示错误
import type { Result } from "@/types/common";

// 创建 axios 实例
const service: AxiosInstance = axios.create({
  baseURL: "/api",
  timeout: 300000,
  headers: { "Content-Type": "application/json;charset=utf-8" },
});

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 这里可以从 localStorage 获取 token 放入 Header
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  },
);

// 响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    // 对应后端的 ResultDTO
    const { code, message, data } = response.data as Result;

    // 根据后端约定的 code 判断业务逻辑
    if (code === 0) {
      // 成功：直接返回 data 里的内容，不再返回包装层
      return data;
    } else {
      // 失败：弹出错误提示
      ElMessage.error(message || "系统出错");
      return Promise.reject(new Error(message || "Error"));
    }
  },
  (error: any) => {
    // 处理 HTTP 状态码错误 (401, 404, 500 等)
    let msg = "网络连接异常";
    if (error.response?.status === 401) {
      msg = "登录已过期，请重新登录";
      // 此处可执行登出逻辑，如清除 token、跳转登录页
    }
    ElMessage.error(msg);
    return Promise.reject(error);
  },
);

const request = service as {
  get<T = any>(url: string, config?: any): Promise<T>;
  post<T = any>(url: string, data?: any, config?: any): Promise<T>;
  put<T = any>(url: string, data?: any, config?: any): Promise<T>;
  delete<T = any>(url: string, config?: any): Promise<T>;
};

export default request; // 导出这个增强后的对象
