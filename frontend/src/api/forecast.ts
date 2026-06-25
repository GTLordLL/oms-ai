import request from "@/utils/request";
import type { ForecastDetail, TaskStatusResponse } from "@/types/forecast";

export const forecastApi = {
  /**
   * 启动任务 - 返回的是 taskId (string)
   */
  startForecast(skuId: number | string) {
    // 拦截器已经剥离了 Result，这里直接声明 string
    return request.post<string>(`/forecast/start/${skuId}`);
  },

  /**
   * 获取详情 - 返回的是 ForecastDetail 对象
   */
  getForecastDetail(skuId: number | string) {
    return request.get<ForecastDetail>(`/forecast/view/${skuId}`);
  },

  /**
   * 查询状态 - 返回的是 TaskStatusResponse 对象
   */
  getTaskStatus(taskId: string) {
    return request.get<TaskStatusResponse>(`/forecast/status/${taskId}`);
  },

  /**
   * 获取列表 - 返回的是 ForecastDetail 数组
   */
  getForecastList() {
    return request.get<ForecastDetail[]>("/forecast/list");
  },
};
