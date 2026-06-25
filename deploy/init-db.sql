-- ============================================================
-- OMS 数据库初始化脚本
-- 适用于 PostgreSQL 15+
-- ============================================================

-- 1. 商品主表
CREATE TABLE IF NOT EXISTS oms_product (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50),
    main_image VARCHAR(500),
    status SMALLINT DEFAULT 1,
    is_deleted SMALLINT DEFAULT 0,
    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. SKU 库存规格表
CREATE TABLE IF NOT EXISTS oms_sku (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES oms_product(id),
    sku_code VARCHAR(100) UNIQUE NOT NULL,
    specs VARCHAR(255),
    cost_price DECIMAL(10, 2) NOT NULL,
    origin_price DECIMAL(10, 2),
    stock_quantity INT DEFAULT 0,
    alert_quantity INT DEFAULT 10,
    is_deleted SMALLINT DEFAULT 0
);

-- 3. 订单主表
CREATE TABLE IF NOT EXISTS oms_order (
    id BIGSERIAL PRIMARY KEY,
    platform_order_sn VARCHAR(100) UNIQUE NOT NULL,
    source_platform VARCHAR(20) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    pay_amount DECIMAL(10, 2) NOT NULL,
    post_fee DECIMAL(10, 2) DEFAULT 0.00,
    status SMALLINT NOT NULL DEFAULT 1,
    buyer_nick VARCHAR(100),
    receiver_name VARCHAR(50),
    receiver_mobile VARCHAR(20),
    receiver_address VARCHAR(500),
    logistics_no VARCHAR(100),
    deliver_time TIMESTAMP NULL,
    pay_time TIMESTAMP,
    is_deleted SMALLINT DEFAULT 0,
    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. 订单详情表
CREATE TABLE IF NOT EXISTS oms_order_item (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES oms_order(id),
    sku_id BIGINT NOT NULL,
    sku_code VARCHAR(100) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    unit_cost DECIMAL(10, 2) NOT NULL
);

-- 5. 库存流水表
CREATE TABLE IF NOT EXISTS oms_stock_log (
    id BIGSERIAL PRIMARY KEY,
    sku_id BIGINT NOT NULL,
    type SMALLINT NOT NULL,
    change_count INT NOT NULL,
    before_count INT NOT NULL,
    after_count INT NOT NULL,
    relation_id VARCHAR(100),
    operator VARCHAR(50),
    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. AI 智能经营报表
CREATE TABLE IF NOT EXISTS oms_ai_report (
    id BIGSERIAL PRIMARY KEY,
    report_date DATE NOT NULL,
    report_type SMALLINT NOT NULL DEFAULT 1,
    content TEXT NOT NULL,
    reasoning TEXT,
    summary_data TEXT,
    model_name VARCHAR(50),
    tokens_used INT,
    operator VARCHAR(50) DEFAULT 'SYSTEM',
    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_report_date ON oms_ai_report (report_date);
CREATE INDEX IF NOT EXISTS idx_report_type ON oms_ai_report (report_type);

-- 自动更新 update_time 的触发器
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.update_time = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_ai_report_time ON oms_ai_report;
CREATE TRIGGER trg_update_ai_report_time
    BEFORE UPDATE ON oms_ai_report
    FOR EACH ROW
    EXECUTE PROCEDURE update_timestamp();

-- 7. Prophet 销量预测结果表
CREATE TABLE IF NOT EXISTS oms_forecast_record (
    id BIGSERIAL PRIMARY KEY,
    sku_id BIGINT NOT NULL,
    sku_code VARCHAR(100),
    forecast_date DATE NOT NULL,
    forecast_value DECIMAL(10, 2),
    upper_bound DECIMAL(10, 2),
    lower_bound DECIMAL(10, 2),
    compute_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_forecast_sku_date ON oms_forecast_record(sku_id, forecast_date);

-- 8. 关联分析结果表
CREATE TABLE IF NOT EXISTS oms_association_rule (
    id BIGSERIAL PRIMARY KEY,
    ante_sku_ids VARCHAR(500) NOT NULL,
    ante_names VARCHAR(1000),
    cons_sku_ids VARCHAR(500) NOT NULL,
    cons_names VARCHAR(1000),
    support DECIMAL(10, 5),
    confidence DECIMAL(10, 5),
    lift DECIMAL(10, 5),
    rule_type VARCHAR(20) DEFAULT 'SKU',
    occurrence_count INT,
    compute_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. RFM 用户价值分层表
CREATE TABLE IF NOT EXISTS oms_rfm_analysis (
    id BIGSERIAL PRIMARY KEY,
    buyer_identifier VARCHAR(100) NOT NULL UNIQUE,
    buyer_nick VARCHAR(100),
    recency INT,
    frequency INT,
    monetary DECIMAL(12, 2),
    cluster_label INT,
    customer_level VARCHAR(50),
    last_order_time TIMESTAMP,
    compute_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. 系统用户表
CREATE TABLE IF NOT EXISTS oms_sys_user (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL,
    nickname VARCHAR(50),
    role VARCHAR(20) NOT NULL DEFAULT 'STAFF',
    status INT DEFAULT 1,
    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 默认管理员用户（密码: admin123）
-- 注意：BCrypt 密码哈希需要在应用首次启动后通过注册接口生成，
-- 或者使用 Java 的 BCryptPasswordEncoder 手动生成后替换此处的占位符。
-- 如果不需要初始用户，可以删除以下 INSERT 语句。
-- INSERT INTO oms_sys_user (username, password, nickname, role)
-- VALUES ('admin', '<BCRYPT_HASH_HERE>', '系统管理员', 'ADMIN')
-- ON CONFLICT (username) DO NOTHING;
