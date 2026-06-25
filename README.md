## 论文背景

**题目**: 《基于大模型Agent的电商数据分析与决策系统》
**专业**: 数据科学与大数据技术（本科）
**核心论述点**: 区别于计算机专业，必须重点论述算法（Prophet/FP-Growth/K-Means）与人工智能（Dify大模型Agent），项目背景是企业由数字化转向智能化，在传统电商进销存系统基础上融入数据分析与AI Agent功能。

---

## 项目概述

**ERP订单管理与AI决策系统** — 毕业设计项目，融合AI Agent（Dify大模型）、机器学习（Python FastAPI）与人在回路（Human-in-the-Loop）设计理念，面向电商运营场景。

### 三层架构

1. **仿真层** — Dify Workflow Agent 模拟生成订单与客户行为数据
2. **智能层** — Dify工作流编排 + FastAPI微服务（Prophet销量预测 / FP-Growth关联规则 / K-Means RFM客户分群）
3. **执行层** — Spring Boot 进销存CRUD + AI辅助决策。低风险操作自动执行，高风险操作需人工审批

### 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Java 21, Spring Boot 3.3.6, MyBatis-Plus 3.5.7, Spring WebFlux (WebClient) |
| 数据库 | PostgreSQL (erp_db), Redis 7 |
| 安全 | JWT (jjwt 0.12), BCrypt (Spring Security Crypto) |
| 前端 | Vue 3 (Composition API), TypeScript, Vite 7, Element Plus, Pinia, ECharts 5 |
| AI/ML | Dify (Agent + Workflow API), FastAPI + Prophet + mlxtend(FP-Growth) + scikit-learn(K-Means) |
| 部署 | Docker Compose (MySQL 8, Nginx, Spring Boot) |

---

## 数据库表结构 (PostgreSQL, 共10张表)

### oms_product — 商品主表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 商品ID |
| name | VARCHAR | 商品名称 |
| category | VARCHAR | 品类 |
| main_image | VARCHAR | 主图URL |
| status | INT | 0=下架, 1=上架 |
| is_deleted | INT | 逻辑删除 |

### oms_sku — SKU库存表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | SKU ID |
| product_id | BIGINT FK | 所属商品 |
| sku_code | VARCHAR | SKU编码 |
| specs | VARCHAR | 规格描述 |
| cost_price | DECIMAL | 成本价 |
| origin_price | DECIMAL | 原价 |
| stock_quantity | INT | 当前库存 |
| alert_quantity | INT | 预警阈值 |

### oms_order — 订单主表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 订单ID |
| platform_order_sn | VARCHAR | 平台订单号 |
| source_platform | VARCHAR | TAOBAO/JD/PDD/MANUAL_CREATE |
| total_amount | DECIMAL | 总金额 |
| pay_amount | DECIMAL | 实付金额 |
| post_fee | DECIMAL | 运费 |
| status | INT | 0=待付款,1=待发货,2=已发货,3=已完成,4=已关闭,5=售后中 |
| buyer_nick | VARCHAR | 买家昵称 |
| receiver_name/mobile/address | VARCHAR | 收货信息 |
| logistics_no | VARCHAR | 物流单号 |
| pay_time/deliver_time | TIMESTAMP | 时间节点 |

### oms_order_item — 订单明细表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 明细ID |
| order_id | BIGINT FK | 订单ID |
| sku_id | BIGINT FK | SKU ID |
| sku_code | VARCHAR | SKU编码快照 |
| quantity | INT | 数量 |
| unit_price | DECIMAL | 售价 |
| unit_cost | DECIMAL | 成本价快照 |

### oms_stock_log — 库存流水表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 日志ID |
| sku_id | BIGINT FK | SKU ID |
| type | INT | 1=新品入库,2=销售出库,3=退货入库,4=调整,5=采购入库,6=取消退回 |
| change_count | INT | 变动数量(+/-) |
| before_count | INT | 变动前库存 |
| after_count | INT | 变动后库存 |
| relation_id | VARCHAR | 关联单号 |
| operator | VARCHAR | 操作人 |

### oms_sys_user — 系统用户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 用户ID |
| username | VARCHAR | 用户名 |
| password | VARCHAR | BCrypt加密 |
| nickname | VARCHAR | 显示名 |
| role | VARCHAR | ADMIN/W_MANAGER/STAFF |
| status | INT | 1=启用, 0=禁用 |

### oms_ai_report — AI分析报告表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 报告ID |
| report_date | DATE | 报告日期 |
| report_type | INT | 1=日报,2=周报,3=季报 |
| content | TEXT | AI生成的Markdown内容 |
| reasoning | TEXT | AI推理链 |
| summary_data | TEXT | KPI快照JSON |
| model_name | VARCHAR | 模型名(如GLM-4-FlashX) |
| tokens_used | INT | Token消耗 |

### oms_forecast_record — Prophet预测记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 记录ID |
| sku_id | BIGINT | SKU ID |
| sku_code | VARCHAR | SKU编码 |
| forecast_date | DATE | 预测日期 |
| forecast_value | DECIMAL | 预测值(yhat) |
| upper_bound | DECIMAL | 置信上界 |
| lower_bound | DECIMAL | 置信下界 |
| compute_time | TIMESTAMP | 计算时间 |

### oms_association_rule — FP-Growth关联规则表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 规则ID |
| ante_sku_ids | VARCHAR | 前项SKU ID(逗号分隔) |
| ante_names | VARCHAR | 前项商品名 |
| cons_sku_ids | VARCHAR | 后项SKU ID |
| cons_names | VARCHAR | 后项商品名 |
| support | DECIMAL | 支持度 |
| confidence | DECIMAL | 置信度 |
| lift | DECIMAL | 提升度 |
| occurrence_count | INT | 出现频次 |
| compute_time | TIMESTAMP | 计算时间 |

### oms_rfm_analysis — K-Means客户分群表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 记录ID |
| buyer_identifier | VARCHAR | 客户标识(手机号) |
| buyer_nick | VARCHAR | 客户昵称 |
| recency | INT | 近度(距上次购买天数) |
| frequency | INT | 频度(购买次数) |
| monetary | DECIMAL | 金额(累计消费) |
| cluster_label | INT | K-Means簇标签(0,1,2...) |
| customer_level | VARCHAR | 客户层级名称 |
| last_order_time | TIMESTAMP | 最后购买时间 |
| compute_time | TIMESTAMP | 计算时间 |

---

## 完整API端点清单

### 认证 — `/api/auth`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 登录，返回JWT |

### 订单管理 — `/api/orders`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/orders/page` | 分页查询订单 |
| GET | `/api/orders/get/{id}` | 获取订单 |
| GET | `/api/orders/details/{id}` | 订单+明细 |
| POST | `/api/orders/create` | 手动建单(含库存扣减) |
| PUT | `/api/orders/update` | 更新订单 |
| PUT | `/api/orders/cancel/{id}` | 取消订单(含库存回退) |
| PUT | `/api/orders/ship/{id}` | 发货 |
| POST | `/api/orders/ai/simulate` | AI模拟下单(Dify) |
| GET | `/api/orders/ai/simulate/check-status` | 查询模拟状态 |

### 商品管理 — `/api/products`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/products/page` | 分页查询 |
| POST | `/api/products/create` | 创建商品+SKU |
| PUT | `/api/products/update` | 更新商品+SKU |
| DELETE | `/api/products/delete/{id}` | 安全删除 |
| GET | `/api/products/details/{id}` | 商品+SKU详情 |

### SKU管理 — `/api/skus`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/skus/page` | 分页查询 |
| PUT | `/api/skus/update` | 更新SKU |
| PUT | `/api/skus/inbound/purchase` | 采购入库 |
| PUT | `/api/skus/inbound/refund` | 退货入库 |
| DELETE | `/api/skus/delete/{id}` | 安全删除 |
| GET | `/api/skus/list/{productId}` | 按商品查SKU |

### 库存流水 — `/api/stockLogs`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/stockLogs/page` | 分页查询流水 |

### 仪表盘 — `/api/dashboard`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/dashboard/full` | 全维度仪表盘(异步并行) |
| GET | `/api/dashboard/metrics` | 实时核心指标 |
| GET | `/api/dashboard/sales-analysis` | 销售分析 |
| GET | `/api/dashboard/stock-analysis` | 库存分析 |
| GET | `/api/dashboard/profit-analysis` | 利润分析 |
| GET | `/api/dashboard/efficiency-analysis` | 效率分析 |

### AI Agent — `/api/agent`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/agent/chat` | 同步对话(SSE流式转同步) |

### AI报告 — `/api/ai`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/ai/report/generate` | 触发AI报告生成(Dify工作流) |
| GET | `/api/ai/report/check-status` | 轮询生成状态 |
| GET | `/api/ai/report/latest` | 最新报告 |
| GET | `/api/ai/report/page` | 历史报告分页 |
| GET | `/api/ai/report/get/{id}` | 报告详情 |
| POST | `/api/ai/report/save` | Dify回调保存报告 |
| GET | `/api/ai/statistical-analysis` | 5维KPI分析(供LLM) |

### Prophet销量预测 — `/api/forecast`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/forecast/start/{skuId}` | 触发预测(异步→Redis队列) |
| GET | `/api/forecast/status/{taskId}` | 轮询预测状态 |
| POST | `/api/forecast/callback` | FastAPI回调保存结果 |
| GET | `/api/forecast/view/{skuId}` | SKU预测详情+趋势图数据 |
| GET | `/api/forecast/list` | 全部SKU预测看板 |

### FP-Growth关联规则 — `/api/association`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/association/analyze` | 触发分析(异步→Redis队列) |
| GET | `/api/association/status/{taskId}` | 轮询分析状态 |
| POST | `/api/association/callback` | FastAPI回调保存结果 |
| GET | `/api/association/list` | 全部关联规则 |

### K-Means RFM聚类 — `/api/rfm`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/rfm/analyze` | 触发聚类(异步→Redis队列) |
| GET | `/api/rfm/status/{taskId}` | 轮询聚类状态 |
| POST | `/api/rfm/callback` | FastAPI回调保存结果 |
| GET | `/api/rfm/dashboard` | RFM看板(雷达图+饼图数据) |
| POST | `/api/rfm/page` | 客户分群明细分页 |

---

## 三大ML算法详细实现

### 1. Prophet 销量预测 (时间序列)

**流程**: 前端点击预测 → Java查询SKU历史销量(聚合oms_order+oms_order_item，已支付/已完成订单) → 验证≥14天数据 → 构建ForecastRequestDTO推入Redis队列`q:forecast:tasks` → FastAPI Worker消费 → Prophet拟合+预测 → POST回调Java → 保存oms_forecast_record

**算法参数** (Python端 `ForecastService.py`):
- `Prophet(daily_seasonality='auto', yearly_seasonality=False, weekly_seasonality=True)`
- 默认预测周期: 30天
- 输出: yhat（预测值）, yhat_upper（置信上界）, yhat_lower（置信下界）

**业务计算** (Java端):
- 7日/30日累计需求
- 建议补货量 = max(0, 7日需求 - 当前库存 + 预警阈值)
- 趋势: UP/DOWN/STABLE（前7天均值 vs 整体均值，5%阈值）
- 风险: 断货(库存=0) / 紧急(不够7天) / 警告(低于预警线) / 安全

**定时任务**: 每日凌晨2点全量SKU自动预测

### 2. FP-Growth 关联规则挖掘 (购物篮分析)

**流程**: 前端点击分析 → Java查询全部订单商品(string_agg聚合sku_code) → 转换为List<List<String>>事务矩阵 → 构建AssociationTaskRequestDTO(minSupport=0.05, minConfidence=0.3)推入Redis队列`q:association:tasks` → FastAPI Worker消费 → TransactionEncoder独热编码 → fpgrowth频繁项集挖掘 → association_rules规则生成 → POST回调Java → 反查商品名保存oms_association_rule

**算法参数** (Python端 `AssociationService.py`):
- `fpgrowth(df, min_support=0.05, use_colnames=True)` — FP-Growth频繁项集
- `association_rules(frequent_itemsets, metric="confidence", min_threshold=0.3)` — 置信度规则
- 输出: antecedents, consequents, support, confidence, lift, count

**业务增强** (Java端):
- 动态建议文案: "购买X的客户有高概率同时购买Y"
- 强度分级: Strong(lift>2.0), Medium(lift>1.2), Weak
- 前端展示: 商品图片+SKU码+名称+置信度进度条

**定时任务**: 每周日凌晨4点自动更新

### 3. K-Means RFM 客户价值分群

**流程**: 前端点击分析 → Java查询RFM指标(聚合oms_order，过滤status IN(3,5)，排除空手机号) → R=距上次下单天数, F=订单总数, M=累计实付金额 → 构建RfmTaskRequestDTO推入Redis队列`q:rfm:tasks` → FastAPI Worker消费 → StandardScaler标准化 → 肘部法则选K → KMeans聚类 → 业务标签生成 → POST回调Java → 保存oms_rfm_analysis

**算法参数** (Python端 `RfmService.py`):
- `StandardScaler()` — Z-score标准化
- `KMeans(n_clusters=best_k, n_init=10, random_state=42)` — K-Means聚类
- 肘部法则: K搜索范围2~min(n,6)-1，计算SSE(inertia_)
- 业务标签: 按(F+M-R)综合得分排序 → 核心价值客户 / 潜力/平庸客户 / 流失/边缘客户

**前端展示**:
- ECharts雷达图: 各客户群体R/F/M均值对比
- ECharts饼图: 客户层级占比分布
- 分页表格: 支持按层级筛选+关键词搜索

---

## Dify大模型集成详解

### 双模式集成

**1. Agent对话模式** (`DifyAgentServiceImpl.java`)
- 端点: `POST /api/agent/chat`
- Dify API: `POST /v1/chat-messages`, `response_mode=streaming`
- 技术: Spring WebClient (Project Reactor) 订阅SSE流，收集成同步响应
- 前端: 浮动AI助手气泡(FAB) + 抽屉式聊天面板，Markdown渲染

**2. Workflow工作流模式** (`OrchestratorServiceImpl.java`)
- Dify API: `POST /v1/workflows/run`, `response_mode=blocking`
- 状态管理: Redis存储任务状态(`AI_TASK:{WORKFLOW_NAME}:{DATE}`)，TTL 30min
- 两个工作流:
  - `DAILY_REPORT`: AI经营分析报告生成（Dify HTTP节点回调`/api/ai/report/save`）
  - `SIMULATE_CUSTOMER`: AI模拟客户下单
- 前端轮询: 每3秒查询状态，progress模拟进度的90%

### 异步任务模式 (Redis状态机)

所有异步操作（预测/关联/聚类/报告/模拟）共用同一模式:
1. 前端POST → 返回taskId
2. Redis写入`processing`状态
3. 任务推入Redis List队列
4. 前端轮询`/status/{taskId}`(2-3秒间隔)
5. Worker处理后回调 → 更新Redis为`success`

---

## Java后端包结构

```
com.erp.oms
├── OmsApplication.java              # @EnableScheduling, @EnableAsync
├── config/                          # MyBatisPlus, Redis, Security(BCrypt), Async线程池, WebMvc(CORS+JWT)
├── controller/                      # 12个REST控制器
├── service/                         # 业务逻辑层(接口+实现)
│   ├── DifyAgent/                   # Dify Agent对话(WebClient SSE→同步)
│   ├── DifyOrchestrator/            # Dify工作流编排(Redis状态机)
│   ├── order/product/sku/stockLog/orderItem/  # 进销存CRUD
│   ├── DemandForecast/              # 调用FastAPI Prophet
│   ├── AssociationRule/             # 调用FastAPI FP-Growth
│   ├── RfmAnalysis/                 # 调用FastAPI K-Means
│   ├── dashboard/                   # CompletableFuture并行聚合5维度
│   ├── AiAnalysis/                  # LLM数据喂料(风险扫描+KPI汇总)
│   └── sysUser/                     # 用户认证(BCrypt+JWT)
├── entity/                          # MyBatis-Plus实体
├── mapper/                          # MyBatis-Plus Mapper(含自定义SQL)
├── dto/                             # 分层DTO: add/update/pageQuery/viewObject/api
├── enums/                           # OrderStatus(0-5), StockChangeType(1-6)
├── interceptor/                     # JwtInterceptor(Docker IP白名单)
├── exception/                       # BizException(400), StockException(409)
├── advice/                          # GlobalExceptionHandler → ResultVO
└── util/                            # JwtUtils(HMAC-SHA256, 100年有效期)
```

---

## FastAPI数据分析服务包结构

```
data-analysis-service/app/
├── main.py                          # FastAPI入口+lifespan管理+3个Worker启动
├── config/RedisConfig.py            # Redis连接池(localhost:6379, difyai123456)
├── controller/HealthController.py   # 健康检查(未挂载，死代码)
├── dto/
│   ├── ForecastDTO.py               # SalesHistory, ForecastRequest, RedisTask, PredictionPoint, ForecastCallback
│   ├── association.py               # AssociationTaskRequest, RedisAssociationTask, AssociationRule, AssociationResultCallback
│   └── rfm.py                       # UserRfmMetric, RfmTaskRequest, RedisRfmTask, RfmUserResult, RfmResultCallback
├── service/
│   ├── ForecastService.py           # Prophet模型: fit→make_future_dataframe→predict→封装
│   ├── AssociationService.py        # FP-Growth: TransactionEncoder→fpgrowth→association_rules
│   ├── RfmService.py                # K-Means: StandardScaler→肘部法则→KMeans→业务标签
│   ├── ForecastTaskListener.py      # 监听q:forecast:tasks, BRPOP消费
│   ├── AssociationTaskListener.py   # 监听q:association:tasks
│   └── RfmTaskListener.py           # 监听q:rfm:tasks
├── client/JavaCallbackClient.py     # httpx异步POST回调Java(带JWT Bearer)
└── (simulate_java_push.py)          # 测试脚本: 向三个队列注入模拟数据
```

### Redis队列设计

| 队列名 | 消费者 | 算法 | Java回调 |
|--------|--------|------|----------|
| `q:forecast:tasks` | ForecastTaskListener | Prophet | `/api/forecast/callback` |
| `q:association:tasks` | AssociationTaskListener | FP-Growth | `/api/association/callback` |
| `q:rfm:tasks` | RfmTaskListener | K-Means | `/api/rfm/callback` |

---

## 前端页面结构

```
frontend/src/
├── main.ts / App.vue / style.css
├── components/
│   ├── Layout.vue       # 左侧Sidebar + 顶部Header + <router-view> + Agent浮窗
│   ├── Header.vue       # 折叠按钮、面包屑、搜索、通知、用户下拉菜单
│   ├── Sidebar.vue      # Logo + 多级菜单(控制台/智能分析/数据分析/货品/库存/订单/设置)
│   └── Agent.vue        # AI助手: FAB浮动按钮 + 右侧抽屉式对话面板，Markdown渲染
├── router/index.ts      # 12条路由, beforeEach JWT守卫
├── store/user.ts        # Pinia: token/nickname/role, login()/logout()
├── utils/request.ts     # Axios: baseURL=/api, 请求加Bearer, 响应解包ResultVO
├── api/                 # 11个API模块(agent, association, dashboard, forecast, login, order, product, report, rfm, sku, stockLog)
├── types/               # 12个TypeScript类型定义文件
└── views/
    ├── Login.vue                    # 渐变卡片登录页
    ├── Dashboard.vue                # 仪表盘: 5维ECharts(指标卡/利润仪表盘/效率趋势/销售双轴/库存柱状图)
    ├── AiReportList.vue             # AI报告: 生成+轮询+Markdown预览(md-editor-v3)
    ├── OrderList.vue                # 订单管理: 7状态Tab/手动建单/发货/取消/AI模拟
    ├── ProductList.vue              # 商品管理: 可展开SKU明细行
    ├── SkuList.vue                  # 库存管理: 采购入库/退货入库
    ├── StockLogList.vue             # 库存流水: 类型筛选+日期范围
    ├── Settings.vue                 # 系统设置(模板页)
    ├── AssociationList.vue          # 关联规则: 商品卡片+置信度进度条+策略建议
    ├── RfmList.vue                  # RFM分群: 雷达图+饼图+分页表格(层级筛选)
    └── forecast/
        ├── ForecastList.vue         # 预测看板: 统计卡片+SKU表格+趋势/风险标签
        ├── ForecastStats.vue        # 风险分布统计卡片+饼图
        └── ForecastChartDialog.vue  # 库存消耗趋势图(柱状+折线+预警线)
```

---

## 关键设计模式

- **统一响应**: 所有Controller返回`ResultVO<T>` (code=0成功, 非0失败) + `PageResultVO<T>`分页
- **异步工作流**: `@Async` + Redis状态机 → 前端轮询，Dify回调
- **Redis双用途**: 任务状态缓存(String) + 任务队列(List, BRPOP消费)
- **库存原子操作**: `UPDATE ... SET stock = stock ± n WHERE id = ? AND stock >= n` 防止超卖
- **JWT认证**: 自定义拦截器，Docker网桥IP(172.17.0.1)白名单自动放行
- **安全密钥**: JWT密钥和Dify API Key均硬编码(毕设项目，非生产环境)
- **线程池**: Core=5, Max=10, Queue=20, 前缀"AI-Thread-"
