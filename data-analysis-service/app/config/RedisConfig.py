import redis.asyncio as redis

class RedisConfig:
    def __init__(self):
        self.host = "localhost"
        self.port = 6379
        self.password = "difyai123456"
        self.db = 0
        self._pool = None

    def get_redis_client(self):
        if self._pool is None:
            self._pool = redis.ConnectionPool(
                host=self.host,
                port=self.port,
                password=self.password,
                db=self.db,
                decode_responses=True,
                max_connections=20 # 限制连接数
            )
        return redis.Redis(connection_pool=self._pool)

redis_config = RedisConfig()
redis_client = redis_config.get_redis_client()