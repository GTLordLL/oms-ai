# OMS 项目部署说明文档

## ERP订单管理与AI决策系统 — 复现指南

---

## 目录

1. [环境要求](#1-环境要求)
2. [项目结构说明](#2-项目结构说明)
3. [第一步：部署 Dify 大模型平台（含 PostgreSQL + Redis）](#3-第一步部署-dify-大模型平台含-postgresql--redis)
4. [第二步：初始化项目数据库](#4-第二步初始化项目数据库)
5. [第三步：启动 Java 后端](#5-第三步启动-java-后端)
6. [第四步：启动 FastAPI 数据分析服务](#6-第四步启动-fastapi-数据分析服务)
7. [第五步：启动 Vue 前端](#7-第五步启动-vue-前端)
8. [第六步：导入种子数据](#8-第六步导入种子数据)
9. [第七步：配置 Dify 工作流](#9-第七步配置-dify-工作流)
10. [第八步：验证系统](#10-第八步验证系统)
11. [常见问题排查](#11-常见问题排查)

---

## 1. 环境要求

| 软件 | 版本要求 | 说明 |
|------|---------|------|
| JDK | 17 或 21 | 推荐 Java 21 |
| Maven | 3.8+ | 项目自带 Maven Wrapper (`./mvnw`) |
| Python | 3.10+ | 数据分析服务 |
| Node.js | 18+ | 前端构建 |
| Docker | 24+ | 运行 Dify（含 PostgreSQL + Redis） |
| Docker Compose | v2 | `docker compose`（非 `docker-compose`） |
| Git | 2.x | 克隆 Dify 仓库 |

**最低硬件配置**：4 核 CPU、8 GB 内存、20 GB 磁盘空间。

---

## 2. 项目结构说明

解压源代码后，你会看到以下目录结构：

```
oms/
├── pom.xml                          # Maven 构建配置（Spring Boot 父项目）
├── mvnw / mvnw.cmd                  # Maven Wrapper（无需安装 Maven）
├── .gitignore
│
├── src/main/java/com/erp/oms/       # Java 后端源码（128 个 .java 文件）
├── src/main/resources/
│   └── application.yml              # Spring Boot 配置文件
│
├── frontend/                        # Vue 3 前端源码
│   ├── package.json                 # 前端依赖清单
│   └── src/                         # 前端源码目录
│
├── data-analysis-service/           # FastAPI 数据分析服务
│   ├── requirements.txt             # Python 依赖清单
│   └── app/                         # Python 源码目录
│
├── deploy/
│   └── init-db.sql                  # 数据库建表脚本（10 张表 + 索引 + 触发器）
│
└── data-exports/                    # 种子数据（CSV 格式）
    └── data/
        ├── oms_product.csv
        ├── oms_sku.csv
        ├── oms_order.csv
        ├── oms_order_item.csv
        ├── oms_stock_log.csv
        ├── oms_sys_user.csv
        ├── oms_ai_report.csv
        ├── oms_forecast_record.csv
        ├── oms_association_rule.csv
        └── oms_rfm_analysis.csv
```

---

## 3. 第一步：部署 Dify 大模型平台（含 PostgreSQL + Redis）

> **核心说明**：本项目的 PostgreSQL 和 Redis **完全由 Dify 的 Docker Compose 提供**。
> Dify 官方仓库自带 `docker-compose.yaml`，启动后包含以下服务：
>
> | 服务 | 容器名 | 端口 | 用途 |
> |------|--------|------|------|
> | PostgreSQL 15 | `docker-db_postgres-1` | 5432 | 项目数据库 |
> | Redis 7 | `docker-redis-1` | 6379 | 缓存 + 任务队列 |
> | Dify API | `docker-api-1` | 5001 | AI Agent + Workflow |
> | Dify Worker | `docker-worker-1` | — | 后台异步任务 |
> | Dify Web (Nginx) | `docker-nginx-1` | 80 | 管理后台 |

### 3.1 克隆 Dify 官方仓库

```bash
# 在任意目录（建议放在用户目录下）
cd ~
git clone https://github.com/langgenius/dify.git
cd dify/docker
```

### 3.2 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env
```

用编辑器打开 `.env`，确认以下关键配置（**默认值即可，通常无需修改**）：

```bash
# ========== 数据库配置 ==========
DB_TYPE=postgresql
DB_USERNAME=postgres
DB_PASSWORD=difyai123456          # 与项目 application.yml 中的密码一致
DB_HOST=db_postgres
DB_PORT=5432
DB_DATABASE=dify                  # Dify 自己的数据库

# ========== Redis 配置 ==========
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=difyai123456       # 与项目 application.yml 中的密码一致

# ========== 对外端口 ==========
EXPOSE_POSTGRES_PORT=5432         # 将 PostgreSQL 暴露给宿主机
EXPOSE_REDIS_PORT=6379            # 将 Redis 暴露给宿主机
EXPOSE_NGINX_PORT=80              # Dify Web 管理后台
```

> ⚠️ 以上端口（5432、6379、80）不能与宿主机已有服务冲突。如果冲突，修改 `EXPOSE_*_PORT` 的值，
> 同时需要修改 `application.yml` 中对应的连接端口。

### 3.3 启动 Dify

```bash
# 在 dify/docker 目录下
docker compose up -d
```

首次启动会拉取约 10 个镜像（PostgreSQL、Redis、Dify API、Worker、Nginx 等），需要 5–10 分钟。

### 3.4 验证服务状态

```bash
# 查看所有容器运行状态
docker compose ps

# 必须确保以下 5 个容器都是 Up（running）状态：
#   docker-db_postgres-1    → PostgreSQL 15
#   docker-redis-1          → Redis 7
#   docker-api-1            → Dify API (端口 5001)
#   docker-worker-1         → Dify 后台任务
#   docker-nginx-1          → Dify Web UI (端口 80)
```

逐个验证核心服务：

```bash
# 验证 PostgreSQL
docker exec docker-db_postgres-1 pg_isready -U postgres
# 应输出: /var/run/postgresql:5432 - accepting connections

# 验证 Redis
docker exec docker-redis-1 redis-cli -a difyai123456 ping
# 应输出: PONG

# 验证 Dify API
curl http://localhost:5001/v1/health
```

### 3.5 访问 Dify 管理后台

1. 浏览器打开 `http://localhost`
2. 首次访问需要设置管理员邮箱和密码（记住此密码，后续配置需要）
3. 登录后进入右上角头像 →「设置」→「模型供应商」
4. 配置至少一个 LLM 模型（如 OpenAI API Key、DeepSeek API Key 等）
5. **必须配置模型**，否则后续 AI Agent、AI 报告生成等功能无法使用

---

## 4. 第二步：初始化项目数据库

Dify 启动后，PostgreSQL 中只有 `dify` 数据库。项目需要一个独立的 `erp_db` 数据库。

### 4.1 创建 erp_db 数据库

```bash
docker exec docker-db_postgres-1 psql -U postgres -c "CREATE DATABASE erp_db;"
```

### 4.2 执行建表脚本

```bash
cd oms
docker exec -i docker-db_postgres-1 psql -U postgres -d erp_db < deploy/init-db.sql
```

### 4.3 验证表结构

```bash
docker exec docker-db_postgres-1 psql -U postgres -d erp_db -c "\dt"
```

应显示 10 张表：

```
oms_product, oms_sku, oms_order, oms_order_item, oms_stock_log,
oms_sys_user, oms_ai_report, oms_forecast_record,
oms_association_rule, oms_rfm_analysis
```

---

## 5. 第三步：启动 Java 后端

### 5.1 确认配置文件

检查 `src/main/resources/application.yml` 中的连接信息是否与 Dify 的配置一致：

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/erp_db
    username: postgres
    password: difyai123456          # 与 Dify .env 中 DB_PASSWORD 一致
  data:
    redis:
      host: localhost
      port: 6379
      password: difyai123456        # 与 Dify .env 中 REDIS_PASSWORD 一致

dify:
  workflow:
    url: http://172.17.0.1/v1/workflows/run    # Docker 网桥网关
  agent:
    url: http://172.17.0.1/v1/chat-messages
```

> 📌 **关于 `172.17.0.1`**：这是 Docker 默认 `bridge` 网络的网关 IP，
> 用于从宿主机访问容器内部服务（Dify 的 Nginx 监听 80 端口）。
> 如果你的 Docker 使用了不同的网络配置，请用以下命令确认：
> ```bash
> docker network inspect bridge | grep Gateway
> ```

### 5.2 编译并启动

```bash
cd oms

# 使用 Maven Wrapper 编译（跳过测试，首次编译较慢）
./mvnw clean install -DskipTests

# 启动 Spring Boot
./mvnw spring-boot:run
```

首次启动会下载 Maven 依赖（约 500 MB），需要 3–5 分钟。

**验证后端启动成功**：

```bash
curl http://localhost:8080/api/auth/login -X POST \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

如果返回包含 JWT token 的 JSON，说明后端正常运行。

### 5.3 创建初始管理员用户

如果数据库中还没有用户，可以通过以下方式创建：

**方式一**：如果代码中有注册接口，直接调用：
```bash
curl http://localhost:8080/api/auth/register -X POST \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123","nickname":"管理员"}'
```

**方式二**：手动插入数据库（需要先生成 BCrypt 哈希）：
```bash
# 使用 Spring Security 的 BCryptPasswordEncoder 生成密码哈希后：
docker exec -i docker-db_postgres-1 psql -U postgres -d erp_db <<SQL
INSERT INTO oms_sys_user (username, password, nickname, role)
VALUES ('admin', '<BCRYPT_HASH>', '系统管理员', 'ADMIN');
SQL
```

> 💡 如果项目中没有注册接口，请参考 `SecurityConfig.java` 确认 BCrypt 配置，
> 然后使用在线工具或 Java 代码生成 `admin123` 的 BCrypt 哈希，手动插入 `oms_sys_user` 表。

---

## 6. 第四步：启动 FastAPI 数据分析服务

### 6.1 创建 Python 虚拟环境

```bash
cd oms/data-analysis-service

# 创建虚拟环境
python3 -m venv .venv

# 激活虚拟环境
source .venv/bin/activate   # Linux / macOS
# .venv\Scripts\activate    # Windows
```

### 6.2 安装依赖

```bash
pip install -r requirements.txt
```

依赖包括：`fastapi`, `uvicorn`, `pandas`, `prophet`, `scikit-learn`, `mlxtend`, `httpx`, `redis`, `numpy`

> ⚠️ Prophet 在部分平台（特别是 Windows）安装可能遇到编译问题。
> 解决方案：先安装 C++ 编译工具，或使用 conda 安装 prophet。

### 6.3 启动服务

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**验证数据分析服务启动成功**：

```bash
curl http://localhost:8000/health
```

应返回：

```json
{
  "status": "running",
  "active_services": [
    "sales_forecast (Prophet)",
    "association_rules (FP-Growth)",
    "rfm_clustering (K-Means)"
  ]
}
```

服务启动后会自动启动 3 个 Redis 队列监听器，分别监听：
- `q:forecast:tasks` — Prophet 销量预测任务
- `q:association:tasks` — FP-Growth 关联规则任务
- `q:rfm:tasks` — K-Means RFM 聚类任务

---

## 7. 第五步：启动 Vue 前端

### 7.1 安装依赖

```bash
cd oms/frontend
npm install
```

### 7.2 启动开发服务器

```bash
npm run dev
```

前端默认运行在 `http://localhost:5173`。

### 7.3 访问系统

1. 浏览器打开 `http://localhost:5173`
2. 使用管理员账号登录（用户名 `admin`，密码 `admin123`）
3. 登录后进入仪表盘页面

---

## 8. 第六步：导入种子数据

为了让系统有数据可以分析和展示，需要导入预生成的种子数据（约 5 万条订单）。

### 8.1 导入顺序

数据有外键依赖，**必须按以下顺序导入**：

```bash
cd oms/data-exports/data

# 设置数据库容器名（Dify 自带的 PostgreSQL）
DB_CONTAINER="docker-db_postgres-1"

# 1. 基础数据：商品 + SKU
cat oms_product.csv | docker exec -i $DB_CONTAINER psql -U postgres -d erp_db -c "\copy oms_product FROM STDIN WITH CSV HEADER"
cat oms_sku.csv | docker exec -i $DB_CONTAINER psql -U postgres -d erp_db -c "\copy oms_sku FROM STDIN WITH CSV HEADER"

# 2. 用户数据
cat oms_sys_user.csv | docker exec -i $DB_CONTAINER psql -U postgres -d erp_db -c "\copy oms_sys_user FROM STDIN WITH CSV HEADER"

# 3. 订单数据（数据量较大，可能需要 1-2 分钟）
cat oms_order.csv | docker exec -i $DB_CONTAINER psql -U postgres -d erp_db -c "\copy oms_order FROM STDIN WITH CSV HEADER"
cat oms_order_item.csv | docker exec -i $DB_CONTAINER psql -U postgres -d erp_db -c "\copy oms_order_item FROM STDIN WITH CSV HEADER"

# 4. 库存流水
cat oms_stock_log.csv | docker exec -i $DB_CONTAINER psql -U postgres -d erp_db -c "\copy oms_stock_log FROM STDIN WITH CSV HEADER"
```

### 8.2 重置自增序列

导入数据后，更新 PostgreSQL 的自增序列，避免后续插入数据时主键冲突：

```bash
docker exec $DB_CONTAINER psql -U postgres -d erp_db <<'SQL'
SELECT setval('oms_product_id_seq', COALESCE((SELECT MAX(id) FROM oms_product), 1));
SELECT setval('oms_sku_id_seq', COALESCE((SELECT MAX(id) FROM oms_sku), 1));
SELECT setval('oms_order_id_seq', COALESCE((SELECT MAX(id) FROM oms_order), 1));
SELECT setval('oms_order_item_id_seq', COALESCE((SELECT MAX(id) FROM oms_order_item), 1));
SELECT setval('oms_stock_log_id_seq', COALESCE((SELECT MAX(id) FROM oms_stock_log), 1));
SELECT setval('oms_sys_user_id_seq', COALESCE((SELECT MAX(id) FROM oms_sys_user), 1));
SQL
```

### 8.3 验证数据

```bash
docker exec $DB_CONTAINER psql -U postgres -d erp_db -c "
SELECT 'oms_product' AS tab, COUNT(*) FROM oms_product
UNION ALL SELECT 'oms_sku', COUNT(*) FROM oms_sku
UNION ALL SELECT 'oms_order', COUNT(*) FROM oms_order
UNION ALL SELECT 'oms_order_item', COUNT(*) FROM oms_order_item
UNION ALL SELECT 'oms_stock_log', COUNT(*) FROM oms_stock_log;
"
```

---

## 9. 第七步：配置 Dify 工作流

项目依赖两个 Dify 工作流：

| 工作流 | 用途 | Java 回调地址 |
|--------|------|---------------|
| `DAILY_REPORT` | AI 每日经营分析报告生成 | `/api/ai/report/save` |
| `SIMULATE_CUSTOMER` | AI 模拟客户下单 | `/api/order/ai-create` |

以及一个 Agent 对话应用：
- **OMS AI 助手**：前端浮动聊天窗口的 AI 对话能力

### 9.1 创建 Agent 对话应用

1. 登录 Dify 管理后台 `http://localhost`
2. 进入「工作室」→「创建应用」→ 选择「聊天助手」
3. 命名为「OMS AI助手」
4. 编写系统提示词（角色设定为"电商运营数据分析师"）
5. 进入「API 访问」页面，复制 API Key
6. 将 API Key 填入 `application.yml` 的 `dify.agent.api-key.local`

### 9.2 创建工作流应用

进入「工作室」→「创建应用」→ 选择「工作流」：

**工作流 1：DAILY_REPORT（AI 经营分析报告）**

需要包括以下节点：
- **开始节点**：接收输入参数（日期、KPI 数据、高风险 SKU 列表）
- **LLM 节点**：系统提示词设定为"资深电商运营分析师"，根据输入的 KPI 数据生成结构化分析报告
- **HTTP 请求节点**：POST 回调 `http://172.17.0.1:8080/api/ai/report/save`，将生成的报告保存到数据库
- **结束节点**：返回报告内容

**工作流 2：SIMULATE_CUSTOMER（AI 模拟客户下单）**

需要包括以下节点：
- **开始节点**：接收输入参数（客户画像、商品列表、下单时间范围）
- **LLM 节点**：模拟真实客户行为，生成符合逻辑的订单数据
- **HTTP 请求节点**：POST 回调 `http://172.17.0.1:8080/api/order/ai-create`
- **结束节点**：返回生成的订单信息

### 9.3 配置 API Key

将获取到的 API Key 填入 `src/main/resources/application.yml`：

```yaml
dify:
  workflow:
    url: http://172.17.0.1/v1/workflows/run
    api-key:
      generate-report: <DAILY_REPORT工作流的API Key>
      simulate-customer: <SIMULATE_CUSTOMER工作流的API Key>
  agent:
    url: http://172.17.0.1/v1/chat-messages
    api-key:
      local: <Agent对话应用的API Key>
```

修改后需要重启 Spring Boot 后端。

> ⚠️ **注意**：如果 Dify 和 Spring Boot 都在 Docker 容器中运行，回调地址需要使用容器网络。
> 本项目的 Spring Boot 运行在宿主机上，所以 Dify 回调使用 `172.17.0.1:8080`（Docker 网桥访问宿主机）。

---

## 10. 第八步：验证系统

### 10.1 验证后端 API

```bash
# 测试登录
TOKEN=$(curl -s http://localhost:8080/api/auth/login -X POST \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | grep -o '"token":"[^"]*"')

# 测试仪表盘数据
curl http://localhost:8080/api/dashboard/overview \
  -H "Authorization: Bearer ${TOKEN#*:\"}"
```

### 10.2 验证三大 ML 算法

**1. 销量预测（Prophet）**：
1. 前端进入「销量预测」页面
2. 点击某个 SKU 的「开始预测」按钮
3. 前端显示"处理中"，3-5 秒后刷新显示预测结果表格和图表
4. FastAPI 终端应输出 `[Prophet] 模型训练完成`

**2. 关联规则挖掘（FP-Growth）**：
1. 前端进入「关联规则」页面，点击「开始分析」
2. 前端轮询状态，完成后显示关联规则卡片（商品组合 + 置信度 + 提升度）
3. FastAPI 终端应输出 `[FP-Growth] 关联规则生成完毕`

**3. RFM 客户分群（K-Means）**：
1. 前端进入「RFM分析」页面，点击「开始分析」
2. 完成后显示雷达图 + 饼图 + 客户分层表格
3. FastAPI 终端应输出 `[K-Means] 聚类完成`

### 10.3 验证 AI 助手

- 前端：点击右下角浮动 AI 按钮
- 输入"今天有哪些产品需要补货？"
- AI 助手应返回结构化回答

### 10.4 验证 AI 报告生成

- 前端：进入「AI报告」页面，点击「生成今日报告」
- 状态显示"生成中"，约 30 秒后显示 Markdown 格式的 AI 分析报告

---

## 11. 常见问题排查

### Q1: PostgreSQL 端口 5432 被占用

**症状**：Dify 启动时报 `port is already allocated`

**解决**：
```bash
# 查看占用 5432 端口的进程
sudo lsof -i :5432

# 如果宿主机已有 PostgreSQL 在运行，停掉它
sudo systemctl stop postgresql
```

### Q2: Dify 容器启动后立即退出

**解决**：检查 `.env` 文件是否存在且格式正确：
```bash
cd ~/dify/docker
ls -la .env
docker compose logs db_postgres   # 查看数据库日志
docker compose logs redis         # 查看 Redis 日志
```

### Q3: Spring Boot 报 "database erp_db does not exist"

**症状**：`FATAL: database "erp_db" does not exist`

**解决**：
```bash
# 检查 PostgreSQL 容器是否在运行
docker ps | grep db_postgres

# 手动创建 erp_db
docker exec docker-db_postgres-1 psql -U postgres -c "CREATE DATABASE erp_db;"

# 然后执行建表脚本
docker exec -i docker-db_postgres-1 psql -U postgres -d erp_db < deploy/init-db.sql
```

### Q4: FastAPI 无法连接 Redis

**症状**：`redis.exceptions.ConnectionError`

**解决**：
```bash
# 确保 Redis 容器在运行
docker ps | grep redis

# 测试 Redis 连接
docker exec docker-redis-1 redis-cli -a difyai123456 ping
# 应返回 PONG
```

### Q5: Dify API 返回 401 Unauthorized

**解决**：
1. 进入 Dify 管理后台 `http://localhost`
2. 找到对应应用的「API 访问」页面
3. 确认 `application.yml` 中的 API Key 与 Dify 后台显示的完全一致
4. 修改后重启 Spring Boot

### Q6: Prophet 安装失败（编译错误）

**Linux**：
```bash
sudo apt-get install -y build-essential python3-dev
pip install prophet
```

**macOS**：
```bash
brew install gcc
pip install prophet
```

**Windows**（推荐 conda）：
```bash
conda install -c conda-forge prophet
```

### Q7: Java 编译内存不足

**症状**：`java.lang.OutOfMemoryError: Java heap space`

**解决**：
```bash
export MAVEN_OPTS="-Xmx1024m"
./mvnw clean install -DskipTests
```

### Q8: Dify 回调 Java 失败（HTTP 请求节点超时）

**症状**：Dify 工作流中 HTTP 节点报错 `Connection refused` 或超时

**原因**：Dify 容器内访问宿主机的 IP 可能不是 `172.17.0.1`

**解决**：
```bash
# 在 Dify worker 容器中测试连通性
docker exec docker-worker-1 sh -c "nc -zv 172.17.0.1 8080"

# 如果 172.17.0.1 不通，查看宿主机在 Docker 网络中的 IP
docker network inspect bridge | grep Gateway

# 或者在启动 Dify 时添加 extra_hosts
# 编辑 docker-compose.yaml，在 api 和 worker 服务下添加：
#   extra_hosts:
#     - "host.docker.internal:host-gateway"
# 然后将回调地址改为 http://host.docker.internal:8080/...
```

---

## 附录：端口映射总览

| 服务 | 端口 | 来源 | 说明 |
|------|------|------|------|
| Dify Web UI (Nginx) | 80 | Dify Docker | Dify 管理后台 |
| PostgreSQL 15 | 5432 | Dify Docker | 项目数据库（erp_db + dify） |
| Redis 7 | 6379 | Dify Docker | 缓存 + 任务队列 |
| Dify API | 5001 | Dify Docker | Dify 内部 API |
| Spring Boot | 8080 | 宿主机 | Java 后端 REST API |
| FastAPI | 8000 | 宿主机 | 数据分析服务 |
| Vue Dev Server | 5173 | 宿主机 | 前端开发服务器 |

**一句话总结：Dify Docker Compose 提供了全部基础设施（PostgreSQL + Redis + Dify），Java/FastAPI/Vue 运行在宿主机上。**

---

## 附录：一键启动脚本（开发环境）

将以下脚本保存为 `start-all.sh`，修改路径后执行 `bash start-all.sh`：

```bash
#!/bin/bash
# start-all.sh — OMS 项目一键启动

echo "=== 1/5 启动 Dify（含 PostgreSQL + Redis）==="
cd ~/dify/docker
docker compose up -d
echo "等待 PostgreSQL 就绪..."
until docker exec docker-db_postgres-1 pg_isready -U postgres 2>/dev/null; do
  sleep 2
done
echo "PostgreSQL 已就绪."

echo "=== 2/5 创建 erp_db 数据库 ==="
docker exec docker-db_postgres-1 psql -U postgres -c "CREATE DATABASE erp_db;" 2>/dev/null || echo "erp_db 已存在，跳过."

echo "=== 3/5 启动 Java 后端 ==="
cd /path/to/oms
./mvnw spring-boot:run &
sleep 10  # 等待 Spring Boot 启动

echo "=== 4/5 启动 FastAPI ==="
cd /path/to/oms/data-analysis-service
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 &

echo "=== 5/5 启动 Vue 前端 ==="
cd /path/to/oms/frontend
npm run dev &

echo ""
echo "==================== 全部启动完成 ===================="
echo "  前端:       http://localhost:5173"
echo "  Dify 后台:  http://localhost"
echo "  FastAPI:    http://localhost:8000/health"
echo "  Spring Boot: http://localhost:8080"
echo "======================================================"
```

## 附录：Dify 配置文件关键项速查

以下是 Dify `.env` 文件中与项目相关的关键配置项（位于 `~/dify/docker/.env`）：

| 配置项 | 默认值 | 项目中的对应位置 |
|--------|--------|-----------------|
| `DB_USERNAME` | `postgres` | `application.yml` → `spring.datasource.username` |
| `DB_PASSWORD` | `difyai123456` | `application.yml` → `spring.datasource.password` |
| `DB_PORT` | `5432` | `application.yml` → `spring.datasource.url` |
| `REDIS_PASSWORD` | `difyai123456` | `application.yml` → `spring.data.redis.password` |
| `REDIS_PORT` | `6379` | `application.yml` → `spring.data.redis.port` |
| `EXPOSE_POSTGRES_PORT` | `5432` | 确保 PostgreSQL 对宿主机可见 |
| `EXPOSE_REDIS_PORT` | `6379` | 确保 Redis 对宿主机可见 |
| `SECRET_KEY` | `sk-9f73s3lj...` | Dify 内部密钥，无需修改 |
| `INIT_PASSWORD` | （空） | Dify 管理员初始密码（首次登录设置） |

> 📌 如果你的 `.env` 中修改了 `DB_PASSWORD` 或 `REDIS_PASSWORD`，请同步更新 `application.yml` 中的对应值。
