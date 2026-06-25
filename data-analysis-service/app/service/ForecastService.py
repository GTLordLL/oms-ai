import pandas as pd
from prophet import Prophet
from app.dto.ForecastDTO import ForecastRequest, ForecastCallback, PredictionPoint

class ForecastService:
    def predict_sales(self, request: ForecastRequest, task_id: str) -> ForecastCallback:
        print(f"  [Prophet] 开始训练销量预测模型 | SKU: {request.skuCode} | 历史数据: {len(request.history)} 天 | 预测周期: {request.horizon} 天")

        # 1. 算法逻辑
        df = pd.DataFrame([{"ds": h.ds, "y": h.y} for h in request.history])
        model = Prophet(daily_seasonality='auto', yearly_seasonality=False, weekly_seasonality=True)
        model.fit(df)
        print(f"  [Prophet] 模型训练完成, 开始生成未来 {request.horizon} 天预测...")

        # 2. 生成预测
        future = model.make_future_dataframe(periods=request.horizon)
        forecast = model.predict(future)
        future_forecast = forecast.tail(request.horizon)
        print(f"  [Prophet] 预测生成完毕 | 7天累计: {future_forecast['yhat'].head(7).sum():.0f} | 30天累计: {future_forecast['yhat'].head(30).sum():.0f}")
        
        # 3. 封装 DTO
        predictions = [
            PredictionPoint(ds=row['ds'].date(), yhat=row['yhat'], 
                            yhatUpper=row['yhat_upper'], yhatLower=row['yhat_lower'])
            for _, row in future_forecast.iterrows()
        ]
        
        return ForecastCallback(
            taskId=task_id,
            skuId=request.skuId,
            skuCode=request.skuCode,
            predictions=predictions,
            totalForecast7Days=future_forecast['yhat'].head(7).sum(),
            totalForecast30Days=future_forecast['yhat'].head(30).sum()
        )