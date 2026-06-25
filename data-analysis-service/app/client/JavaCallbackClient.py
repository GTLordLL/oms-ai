import httpx
from typing import Dict, Any, Optional

class JavaCallbackClient:
    def __init__(self):
        # 基础域名
        self.base_url = "http://localhost:8080"
        # 你的固定 Token
        self.token = "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiQURNSU4iLCJ1c2VySWQiOjEsImlhdCI6MTc3NDMzMTM1NCwiZXhwIjo2NzAyMjYyNzA0fQ.5kVbsX1G9kKZdtTsuPSiaDhSDJ0Yrt6DYKkJyqCAjAU"
        # 默认路径（销量预测）
        self.default_forecast_url = f"{self.base_url}/api/forecast/callback"

    async def send_result(self, payload: Dict[str, Any], url_path: Optional[str] = None):
        """
        通用回调方法
        :param payload: 结果数据字典
        :param url_path: 回调路径，例如 /api/rfm/callback
        """
        # 1. 确定请求目标
        target_url = f"{self.base_url}{url_path}" if url_path else self.default_forecast_url
        
        # 2. 构造请求头（加入 JWT 验证）
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        
        try:
            # 💡 使用 headers 参数发送请求
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    target_url, 
                    json=payload, 
                    headers=headers
                )
                
                if response.status_code != 200:
                    print(f"❌ Callback Failed [{target_url}]: {response.status_code}, {response.text}")
                    return False
                
                print(f"✅ Callback Success: {target_url}")
                return True
                
        except Exception as e:
            print(f"❌ Callback Network Error to [{target_url}]: {e}")
            return False