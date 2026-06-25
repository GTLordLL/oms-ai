/** 核心指标卡片 */
export interface DashboardMetrics {
  todaySalesAmount: number;
  todayOrderCount: number;
  waitDeliverCount: number;
  stockAlertCount: number;
}

/** 销售分析子模块 */
export interface SalesAnalysis {
  dailyTrends: {
    date: string;
    salesAmount: number;
    orderCount: number;
  }[];
  platformDistribution: {
    platform: string;
    value: number;
  }[];
  hotProducts: {
    productName: string;
    totalQuantity: number;
    totalAmount: number;
  }[];
}

/** 库存分析子模块 */
export interface StockAnalysis {
  highTurnoverSkus: {
    skuCode: string;
    specs: string;
    stockQuantity: number;
    salesCount30Days: number;
  }[];
  stagnantSkus: {
    skuCode: string;
    specs: string;
    stockQuantity: number;
    salesCount30Days: number;
  }[];
  movements: {
    typeName: string;
    totalChange: number;
  }[];
}

/** 利润分析子模块 */
export interface ProfitAnalysis {
  todayGrossProfit: number;
  monthGrossProfit: number;
  averageProfitPerOrder: number;
  profitMargin: number;
  lossOrderCount: number;
}

/** 效率分析子模块 */
export interface EfficiencyAnalysis {
  avgDeliverHours: number;
  returnRate: number;
  overtimeOrderCount: number;
  deliveryEfficiencyTrend: {
    date: string;
    hours: number;
  }[];
}

/** 全量看板数据接口 */
export interface DashboardFullData {
  metrics: DashboardMetrics;
  salesAnalysis: SalesAnalysis;
  stockAnalysis: StockAnalysis;
  profitAnalysis: ProfitAnalysis;
  efficiencyAnalysis: EfficiencyAnalysis;
  lastUpdateTime: string;
}
