<template>
  <div class="dashboard-container">
    <!-- 核心指标看板 -->
    <div class="dashboard-section">
      <div class="section-header">
        <h3 class="section-title">核心指标看板</h3>
      </div>
      <el-row :gutter="20">
        <el-col :span="6" v-for="item in metricConfigs" :key="item.key">
          <el-card shadow="hover" class="metric-card" v-loading="loading">
            <div class="metric-content">
              <div class="metric-icon" :style="{ backgroundColor: item.bgColor }">
                <el-icon :size="24" :color="item.color">
                  <component :is="item.icon" />
                </el-icon>
              </div>
              <div class="metric-info">
                <div class="metric-label">{{ item.label }}</div>
                <div class="metric-value">
                  <span v-if="item.isMoney" class="unit">￥</span>
                  {{ formatValue(data.metrics[item.key as keyof DashboardMetrics]) }}
                </div>
              </div>
            </div>
            <div class="metric-footer" v-if="item.key === 'stockAlertCount' && data.metrics.stockAlertCount > 0">
              <el-link type="danger" :underline="false" @click="$router.push('/stocks')">
                立即处理预警 <el-icon>
                  <ArrowRight />
                </el-icon>
              </el-link>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 财务利润分析 -->
    <div class="dashboard-section mt-20">
      <div class="section-header">
        <h3 class="section-title">财务利润分析</h3>
      </div>

      <el-row :gutter="20">
        <el-col :span="16">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-card shadow="hover" class="profit-mini-card highlight">
                <div class="mini-card-content">
                  <div class="mini-label">今日毛利额</div>
                  <div class="mini-value text-primary">￥{{ data.profitAnalysis.todayGrossProfit.toLocaleString() }}
                  </div>
                  <div class="mini-footer">
                    <span class="text-secondary">环比昨日</span>
                    <span class="compare-up">
                      <el-icon>
                        <CaretTop />
                      </el-icon> 12.5%
                    </span>
                  </div>
                </div>
              </el-card>
            </el-col>
            <el-col :span="12">
              <el-card shadow="hover" class="profit-mini-card">
                <div class="mini-card-content">
                  <div class="mini-label">本月累计毛利</div>
                  <div class="mini-value text-success">￥{{ data.profitAnalysis.monthGrossProfit.toLocaleString() }}
                  </div>
                  <div class="mini-footer goal-box">
                    <span class="goal-label">目标达成率</span>
                    <el-progress :percentage="75" :stroke-width="8" status="success" />
                  </div>
                </div>
              </el-card>
            </el-col>
          </el-row>

          <el-row :gutter="20" class="mt-20">
            <el-col :span="12">
              <el-card shadow="hover" class="profit-mini-card">
                <div class="mini-card-content">
                  <div class="mini-label">客单均利</div>
                  <div class="mini-value text-warning">￥{{ data.profitAnalysis.averageProfitPerOrder.toFixed(2) }}</div>
                  <div class="mini-subtext">扣除进货成本、运费及包装费</div>
                </div>
              </el-card>
            </el-col>
            <el-col :span="12">
              <el-card shadow="hover" class="profit-mini-card loss-alert"
                :class="{ 'is-loss': data.profitAnalysis.lossOrderCount > 0 }">
                <div class="mini-card-content">
                  <div class="mini-label">亏损订单预警</div>
                  <div class="mini-value">
                    {{ data.profitAnalysis.lossOrderCount }} <span class="unit">单</span>
                  </div>
                  <div class="mini-footer">
                    <el-link v-if="data.profitAnalysis.lossOrderCount > 0" type="danger" :underline="false">
                      <b>立即排查异常</b> <el-icon>
                        <ArrowRight />
                      </el-icon>
                    </el-link>
                    <span v-else class="status-ok"><el-icon>
                        <Check />
                      </el-icon> 成本覆盖健康</span>
                  </div>
                </div>
              </el-card>
            </el-col>
          </el-row>
        </el-col>

        <el-col :span="8">
          <el-card shadow="hover" class="gauge-card">
            <template #header>
              <div class="card-header">
                <span class="header-title">整体利润率</span>
                <el-tooltip content="计算公式：(总销售额-总成本)/总销售额">
                  <el-icon>
                    <InfoFilled />
                  </el-icon>
                </el-tooltip>
              </div>
            </template>
            <div ref="profitChartRef" class="gauge-container"></div>
            <div class="finance-ledger">
              <div class="ledger-item">
                <span class="dot blue"></span>
                <span class="label">营收总计</span>
                <span class="val">￥128,400</span>
              </div>
              <div class="ledger-item">
                <span class="dot red"></span>
                <span class="label">成本/费用支出</span>
                <span class="val text-danger">-￥89,200</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 运营时效监控 -->
    <div class="dashboard-section mt-20">
      <div class="section-header">
        <h3 class="section-title">运营时效监控</h3>
      </div>

      <el-row :gutter="20">
        <el-col :span="6">
          <div class="efficiency-sidebar">
            <el-card shadow="hover" class="efficiency-mini-card">
              <div class="eff-content">
                <div class="eff-header">
                  <span class="eff-label">平均发货时长</span>
                  <el-icon class="icon-clock">
                    <Clock />
                  </el-icon>
                </div>
                <div class="eff-main">
                  <span class="eff-value">{{ data.efficiencyAnalysis.avgDeliverHours.toFixed(1) }}</span>
                  <span class="eff-unit">小时</span>
                </div>
                <div class="eff-status">
                  <el-tag :type="data.efficiencyAnalysis.avgDeliverHours > 24 ? 'danger' : 'success'" effect="plain">
                    {{ data.efficiencyAnalysis.avgDeliverHours > 24 ? '需优化' : '时效优秀' }}
                  </el-tag>
                </div>
              </div>
            </el-card>

            <el-card shadow="hover" class="efficiency-mini-card mt-15">
              <div class="eff-content">
                <div class="eff-label">综合退货率</div>
                <div class="eff-main">
                  <span class="eff-value text-warning">{{ data.efficiencyAnalysis.returnRate }}%</span>
                </div>
                <div class="eff-progress-box">
                  <el-progress :percentage="data.efficiencyAnalysis.returnRate"
                    :status="data.efficiencyAnalysis.returnRate > 5 ? 'exception' : 'warning'" :stroke-width="12"
                    :show-text="false" />
                  <span class="sub-text">风控阈值: 5.0%</span>
                </div>
              </div>
            </el-card>

            <el-card shadow="hover" class="efficiency-mini-card mt-15 warn-card"
              :class="{ 'is-active': data.efficiencyAnalysis.overtimeOrderCount > 0 }">
              <div class="eff-content">
                <div class="eff-label">48H 拦截预警</div>
                <div class="eff-main">
                  <span class="eff-value">{{ data.efficiencyAnalysis.overtimeOrderCount }}</span>
                  <span class="eff-unit">单待处理</span>
                </div>
                <div class="eff-footer" v-if="data.efficiencyAnalysis.overtimeOrderCount > 0">
                  <el-button type="danger" size="small" bg>优先调度</el-button>
                </div>
                <div class="eff-footer" v-else>
                  <span class="text-success"><el-icon>
                      <CircleCheck />
                    </el-icon> 暂无超时件</span>
                </div>
              </div>
            </el-card>
          </div>
        </el-col>

        <el-col :span="18">
          <el-card shadow="hover" class="chart-card-full">
            <template #header>
              <div class="card-header">
                <span class="header-title">发货时效波动趋势</span>
                <div class="header-extra">
                  <span class="dot-legend success"></span> <span class="legend-text">时效曲线</span>
                </div>
              </div>
            </template>
            <div ref="deliveryChartRef" class="chart-container-large"></div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 销售深度分析 -->
    <div class="dashboard-section mt-20">
      <div class="section-header">
        <h3 class="section-title">销售深度分析</h3>
        <span class="update-time" v-if="data.lastUpdateTime">
          <el-icon>
            <Refresh />
          </el-icon> 更新于 {{ data.lastUpdateTime }}
        </span>
      </div>

      <el-row :gutter="20">
        <el-col :span="16">
          <el-card shadow="hover" class="analysis-card" v-loading="loading">
            <template #header>
              <div class="card-header">
                <div class="header-title">
                  <span class="title-icon trend"><el-icon>
                      <TrendCharts />
                    </el-icon></span>
                  <span>近七日销售趋势</span>
                </div>
                <div class="header-extra">
                  <el-tooltip content="双轴图表：蓝色柱状代表销售额，折线代表订单量" placement="top">
                    <el-icon class="info-icon">
                      <InfoFilled />
                    </el-icon>
                  </el-tooltip>
                </div>
              </div>
            </template>
            <div ref="trendChartRef" class="chart-container"></div>
          </el-card>
        </el-col>

        <el-col :span="8">
          <el-card shadow="hover" class="analysis-card" v-loading="loading">
            <template #header>
              <div class="card-header">
                <div class="header-title">
                  <span class="title-icon pie"><el-icon>
                      <PieChart />
                    </el-icon></span>
                  <span>渠道来源分布</span>
                </div>
              </div>
            </template>
            <div ref="pieChartRef" class="chart-container"></div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="mt-20">
        <el-col :span="24">
          <el-card shadow="hover" class="rank-card">
            <template #header>
              <div class="card-header">
                <span class="header-title">热销商品排行 (Top 10)</span>
                <el-button link type="primary">查看完整报表</el-button>
              </div>
            </template>
            <el-table :data="data.salesAnalysis.hotProducts" strip size="default">
              <el-table-column type="index" label="排名" width="80" align="center">
                <template #default="scope">
                  <span :class="['rank-badge', `rank-${scope.$index + 1}`]">{{ scope.$index + 1 }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="productName" label="商品名称" min-width="200" show-overflow-tooltip />
              <el-table-column prop="totalQuantity" label="销售热度" width="180">
                <template #default="{ row }">
                  <el-progress :percentage="Math.min((row.totalQuantity / 1000) * 100, 100)" :show-text="false"
                    :stroke-width="8" color="#409EFF" />
                  <span class="progress-label">{{ row.totalQuantity }} 件</span>
                </template>
              </el-table-column>
              <el-table-column prop="totalAmount" label="销售额" width="150" align="right">
                <template #default="{ row }">
                  <span class="amount-text">￥{{ row.totalAmount.toLocaleString() }}</span>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 库存与供应链效率分析 -->
    <div class="dashboard-section mt-20">
      <div class="section-header">
        <h3 class="section-title">库存与供应链效率</h3>
      </div>

      <el-row :gutter="20">
        <el-col :span="10">
          <el-card shadow="hover" class="analysis-card">
            <template #header>
              <div class="card-header">
                <span class="header-title">库存吞吐量构成</span>
                <el-tag size="small" type="info">各类型总量</el-tag>
              </div>
            </template>
            <div ref="stockMoveChartRef" class="chart-container"></div>
          </el-card>
        </el-col>

        <el-col :span="14">
          <el-card shadow="hover" class="analysis-card">
            <template #header>
              <div class="card-header">
                <span class="header-title">高周转 SKU 排行</span>
                <span class="sub-text">近30日活跃商品</span>
              </div>
            </template>
            <div ref="turnoverChartRef" class="chart-container"></div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="mt-20">
        <el-col :span="24">
          <el-card shadow="hover" class="warning-card">
            <template #header>
              <div class="card-header">
                <div class="header-title danger-text">
                  <el-icon>
                    <WarningFilled />
                  </el-icon>
                  <span>待清理滞销库存 (30日无动销)</span>
                </div>
                <el-button type="warning" plain size="small">一键导出清理申请</el-button>
              </div>
            </template>
            <el-table :data="data.stockAnalysis.stagnantSkus" stripe size="default">
              <el-table-column prop="skuCode" label="SKU 编码" width="160">
                <template #default="{ row }">
                  <code class="sku-code">{{ row.skuCode }}</code>
                </template>
              </el-table-column>
              <el-table-column prop="specs" label="规格信息" min-width="180" show-overflow-tooltip />
              <el-table-column prop="stockQuantity" label="积压库存" width="120" align="center">
                <template #default="{ row }">
                  <b class="highlight-num">{{ row.stockQuantity }}</b>
                </template>
              </el-table-column>
              <el-table-column label="风险等级" width="120" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.stockQuantity > 100 ? 'danger' : 'warning'" effect="dark">
                    {{ row.stockQuantity > 100 ? '高风险' : '中风险' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="120" align="center">
                <template #default>
                  <el-button link type="primary">申请促销</el-button>
                  <el-button link type="info">调拨</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </div>


  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted, reactive, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { Money, ShoppingCart, Box, Warning, ArrowRight, InfoFilled } from '@element-plus/icons-vue'
import { getDashboardFull } from '@/api/dashboard'
import type { DashboardFullData, DashboardMetrics } from '@/types/dashboard'

/* 顶层：变量定义（Ref/Reactive） */
// --- 基础状态与 DOM 引用 ---
const loading = ref(false)
const trendChartRef = ref<HTMLElement>()
const pieChartRef = ref<HTMLElement>()
const stockMoveChartRef = ref<HTMLElement>()
const turnoverChartRef = ref<HTMLElement>()
const profitChartRef = ref<HTMLElement>()
const deliveryChartRef = ref<HTMLElement>()

// 图表实例变量
let trendChart: echarts.ECharts | null = null
let pieChart: echarts.ECharts | null = null
let stockMoveChart: echarts.ECharts | null = null
let turnoverChart: echarts.ECharts | null = null
let profitChart: echarts.ECharts | null = null
let deliveryChart: echarts.ECharts | null = null

// 核心响应式数据
const data = reactive<DashboardFullData>({
  metrics: { todaySalesAmount: 0, todayOrderCount: 0, waitDeliverCount: 0, stockAlertCount: 0 },
  salesAnalysis: { dailyTrends: [], platformDistribution: [], hotProducts: [] },
  stockAnalysis: { highTurnoverSkus: [], stagnantSkus: [], movements: [] },
  profitAnalysis: { todayGrossProfit: 0, monthGrossProfit: 0, averageProfitPerOrder: 0, profitMargin: 0, lossOrderCount: 0 },
  efficiencyAnalysis: { avgDeliverHours: 0, returnRate: 0, overtimeOrderCount: 0, deliveryEfficiencyTrend: [] },
  lastUpdateTime: ''
})

/*******中间： 功能函数（LoadData + 五个 init 图表函数）*********/
// --- 核心动作：获取数据 ---
const loadData = async () => {
  loading.value = true
  try {
    const res = await getDashboardFull()
    Object.assign(data, res)
  } finally {
    loading.value = false
  }
}

// --- 1. 核心指标看板逻辑 ---
const metricConfigs = [
  { label: '今日销售额', key: 'todaySalesAmount', icon: Money, color: '#409EFF', bgColor: '#ecf5ff', isMoney: true },
  { label: '今日订单数', key: 'todayOrderCount', icon: ShoppingCart, color: '#67C23A', bgColor: '#f0f9eb', isMoney: false },
  { label: '待发货订单', key: 'waitDeliverCount', icon: Box, color: '#E6A23C', bgColor: '#fdf6ec', isMoney: false },
  { label: '库存预警数', key: 'stockAlertCount', icon: Warning, color: '#F56C6C', bgColor: '#fef0f0', isMoney: false }
]

const formatValue = (val: number | undefined) => {
  if (val === undefined) return 0
  return val.toLocaleString('zh-CN', { minimumFractionDigits: val % 1 === 0 ? 0 : 2 })
}

// --- 2. 销售深度分析逻辑 ---
const initTrendChart = () => {
  if (!trendChartRef.value) return;
  trendChart = echarts.init(trendChartRef.value);
  trendChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: { data: ['销售额', '订单数'], bottom: 0 },
    grid: { left: '3%', right: '4%', bottom: '12%', containLabel: true },
    xAxis: { type: 'category', boundaryGap: false, data: data.salesAnalysis.dailyTrends.map(item => item.date) },
    yAxis: [
      { type: 'value', name: '销售额', axisLabel: { formatter: '￥{value}' } },
      { type: 'value', name: '订单数', splitLine: { show: false }, position: 'right' }
    ],
    series: [
      {
        name: '销售额', type: 'line', smooth: true, itemStyle: { color: '#409EFF' },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(64,158,255,0.3)' }, { offset: 1, color: 'rgba(64,158,255,0)' }]) },
        data: data.salesAnalysis.dailyTrends.map(item => item.salesAmount)
      },
      { name: '订单数', type: 'line', yAxisIndex: 1, smooth: true, itemStyle: { color: '#67C23A' }, data: data.salesAnalysis.dailyTrends.map(item => item.orderCount) }
    ]
  });
};

const initPieChart = () => {
  if (!pieChartRef.value) return;
  pieChart = echarts.init(pieChartRef.value);

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} 元 ({d}%)'
    },
    legend: {
      bottom: '0',
      left: 'center',
      icon: 'circle',
      itemGap: 10
    },
    series: [
      {
        name: '平台分布',
        type: 'pie',
        radius: ['40%', '65%'], // 稍微调小半径，给外部文字留出空间
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 2
        },
        // --- 核心修改：让标签一直显示 ---
        label: {
          show: true,              // 必须为 true
          position: 'outside',     // 显示在饼图外侧
          formatter: '{b}: {d}%',  // 显示内容：渠道名: 占比
          color: '#606266',
          fontSize: 12
        },
        // 引导线设置（连接文字和饼图的线）
        labelLine: {
          show: true,
          length: 10,              // 第一段线长度
          smooth: true
        },
        // 移除或简化 emphasis 里的内容，避免鼠标移入时标签跳变
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold'
          }
        },
        data: data.salesAnalysis.platformDistribution.map(item => ({
          name: item.platform, // 这里是重点！把 platform 赋值给 name
          value: item.value
        })),
      }
    ]
  };
  pieChart.setOption(option);
};

// --- 3. 库存与供应链分析逻辑 ---
const initStockMoveChart = () => {
  if (!stockMoveChartRef.value) return
  stockMoveChart = echarts.init(stockMoveChartRef.value)

  stockMoveChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: '10%', left: '3%', right: '10%', bottom: '5%', containLabel: true },
    xAxis: { type: 'value', axisLine: { show: false } },
    yAxis: {
      type: 'category',
      data: data.stockAnalysis.movements.map(i => i.typeName),
      axisTick: { show: false }
    },
    series: [{
      name: '变动量',
      type: 'bar',
      label: { show: true, position: 'inside' },
      data: data.stockAnalysis.movements.map(i => i.totalChange),
      itemStyle: {
        // 自动逻辑：入库类(正数)绿色，出库/损耗(负数)红色
        color: (params: any) => params.value >= 0 ? '#67C23A' : '#F56C6C',
        borderRadius: 4
      }
    }]
  })
}

const initTurnoverChart = () => {
  if (!turnoverChartRef.value) return
  turnoverChart = echarts.init(turnoverChartRef.value)

  turnoverChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { top: '5%', left: '3%', right: '8%', bottom: '5%', containLabel: true },
    xAxis: { type: 'value', splitLine: { lineStyle: { type: 'dashed' } } },
    yAxis: {
      type: 'category',
      data: data.stockAnalysis.highTurnoverSkus.map(i => i.skuCode).reverse(),
      axisLabel: { color: '#606266' }
    },
    series: [{
      type: 'bar',
      barWidth: '40%',
      data: data.stockAnalysis.highTurnoverSkus.map(i => i.salesCount30Days).reverse(),
      itemStyle: {
        // 渐变色：从右往左，深蓝到浅蓝
        color: new echarts.graphic.LinearGradient(1, 0, 0, 0, [
          { offset: 0, color: '#409EFF' },
          { offset: 1, color: '#a0cfff' }
        ]),
        borderRadius: [0, 20, 20, 0]
      }
    }]
  })
}

// --- 4. 财务利润分析逻辑 ---
const initProfitChart = () => {
  if (!profitChartRef.value) return;
  profitChart = echarts.init(profitChartRef.value);

  const option = {
    series: [
      {
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        radius: '100%',
        center: ['50%', '80%'],
        axisLine: {
          lineStyle: {
            width: 12,
            color: [
              [0.15, '#F56C6C'], // 低于15%红色警示
              [0.3, '#E6A23C'],  // 15%-30%黄色过渡
              [1, '#67C23A']     // 30%以上绿色健康
            ]
          }
        },
        pointer: { icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z', length: '12%', width: 6, offsetCenter: [0, '-55%'] },
        progress: { show: true, width: 12 },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '-10%'],
          fontSize: 22,
          formatter: '{value}%',
          color: 'inherit'
        },
        data: [{ value: data.profitAnalysis.profitMargin, name: '' }]
      }
    ]
  };
  profitChart.setOption(option);
};

// --- 5. 运营时效监控逻辑 ---
const initDeliveryChart = () => {
  if (!deliveryChartRef.value) return
  deliveryChart = echarts.init(deliveryChartRef.value)
  deliveryChart.setOption({
    tooltip: { trigger: 'axis', formatter: '{b} <br/>平均时长: {c} 小时' },
    xAxis: { type: 'category', boundaryGap: false, data: data.efficiencyAnalysis.deliveryEfficiencyTrend.map(i => i.date) },
    yAxis: { type: 'value', axisLabel: { formatter: '{value} h' } },
    series: [{
      name: '发货耗时', type: 'line', smooth: true, itemStyle: { color: '#67C23A' },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(103,194,58,0.3)' }, { offset: 1, color: 'rgba(103,194,58,0)' }]) },
      data: data.efficiencyAnalysis.deliveryEfficiencyTrend.map(i => i.hours.toFixed(1))
    }]
  })
}
/*****底层： 驱动逻辑（Watch + OnMounted + OnUnmounted*****/

// --- 副作用处理 ---
// 监听数据变化，数据回来后立刻渲染/刷新所有图表
watch(() => data.salesAnalysis, () => {
  nextTick(() => {
    initTrendChart()
    initPieChart()
    initStockMoveChart()
    initTurnoverChart()
    initProfitChart()
    initDeliveryChart()
  })
}, { deep: true })

// 窗口缩放自适应逻辑
const handleResize = () => {
  trendChart?.resize()
  pieChart?.resize()
  stockMoveChart?.resize()
  turnoverChart?.resize()
  profitChart?.resize()
  deliveryChart?.resize()
}

// --- 生命周期钩子 ---
onMounted(() => {
  loadData() // 页面加载先拿数据
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  // 销毁实例，释放内存
  trendChart?.dispose()
  pieChart?.dispose()
  stockMoveChart?.dispose()
  turnoverChart?.dispose()
  profitChart?.dispose()
  deliveryChart?.dispose()
})
</script>

<style scoped>
.dashboard-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 100px);
}

/* 标题栏对齐 */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 20px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  /* 强制设为深色，避免背景冲突 */
  margin: 0;
}

.metric-card {
  border: none;
  border-radius: 12px;
  /* 稍微圆润一点更现代 */
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.metric-card:hover {
  transform: translateY(-4px);
  /* 悬浮稍微上移，增加灵动感 */
}

.metric-content {
  display: flex;
  align-items: center;
}

.metric-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.metric-info {
  flex: 1;
}

.metric-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.unit {
  font-size: 14px;
  margin-right: 2px;
}

.metric-footer {
  margin-top: 15px;
  padding-top: 10px;
  border-top: 1px solid #f0f2f5;
  text-align: right;
  font-size: 12px;
}

/********************************************/
.mt-20 {
  margin-top: 20px;
}

.update-time {
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 卡片头部样式 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.title-icon {
  display: flex;
  padding: 4px;
  border-radius: 4px;
}

.title-icon.trend {
  background-color: #ecf5ff;
  color: #409eff;
}

.title-icon.pie {
  background-color: #f0f9eb;
  color: #67c23a;
}

.info-icon {
  color: #c0c4cc;
  cursor: pointer;
}

/* 图表容器：核心是高度 */
.chart-container {
  width: 100%;
  height: 350px;
  /* 给图表一个固定的高度 */
}

/* 响应式微调 */
@media (max-width: 1200px) {
  .chart-container {
    height: 300px;
  }
}

/* 排名徽章样式 */
.rank-badge {
  display: inline-block;
  width: 24px;
  height: 24px;
  line-height: 24px;
  text-align: center;
  border-radius: 50%;
  background-color: #f4f4f5;
  color: #909399;
  font-size: 12px;
  font-weight: bold;
}

.rank-1 {
  background-color: #ffde4d;
  color: #8a6d3b;
}

/* 金 */
.rank-2 {
  background-color: #e5e5e5;
  color: #666;
}

/* 银 */
.rank-3 {
  background-color: #f3a683;
  color: #7d4627;
}

/* 铜 */

/* 销售额加重显示 */
.amount-text {
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-weight: 600;
  color: #303133;
}

.progress-label {
  font-size: 12px;
  color: #606266;
  margin-top: 4px;
  display: block;
}

/********************************************/

.profit-mini-card {
  border: none;
  border-radius: 12px;
  height: 180px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  /* 核心：均匀分布内容，让头部和底部拉开距离 */
  justify-content: space-between;
  padding: 10px 5px;
  /* 增加一点内边距 */
  transition: all 0.3s ease;
}

/* 鼠标悬停增加阴影，提升视觉厚度 */
.profit-mini-card:hover {
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.08);
}

.mini-value {
  font-size: 32px;
  /* 调大字体，增加存在感 */
  font-weight: 800;
  margin: 15px 0;
  /* 增加上下间距 */
  font-family: 'Din Condensed', 'PingFang SC', sans-serif;
  line-height: 1;
}

.mini-label {
  font-size: 15px;
  /* 稍微调大一点 */
  color: #606266;
  font-weight: 500;
}

.mini-footer {
  font-size: 13px;
  border-top: 1px solid #f0f2f5;
  /* 增加一条极细的分隔线 */
  padding-top: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* 左右对齐布局更饱满 */
}

/* 异常提醒卡片动画 */
.loss-alert.is-loss {
  background-color: #fff1f0;
  border: 1px solid #ffccc7;
  box-shadow: 0 0 10px rgba(245, 108, 108, 0.1);
}

.loss-alert.is-loss .mini-value {
  color: #f56c6c;
}

.compare-up {
  color: #67c23a;
  font-weight: bold;
}

.goal-box {
  width: 100%;
}

.goal-label {
  margin-bottom: 6px;
  display: block;
}

.gauge-container {
  height: 220px;
}

.finance-ledger {
  margin-top: 10px;
  padding: 15px;
  background: #f8f9fb;
  border-radius: 8px;
}

.ledger-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 8px;
}

.dot.blue {
  background: #409eff;
}

.dot.red {
  background: #f56c6c;
}

.status-ok {
  color: #67c23a;
  display: flex;
  align-items: center;
  gap: 3px;
}

/***************/
.efficiency-mini-card {
  height: 140px;
  /* 降低单卡高度，三卡组合正好匹配右侧大图 */
  border-radius: 12px;
  border: none;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.mt-15 {
  margin-top: 15px;
}

.profit-mini-card.bg-danger-light {
  background-color: #fff5f5;
  border-left-color: #f56c6c;
}

.mini-card-content {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.mini-subtext {
  margin-top: 10px;
  font-size: 11px;
  color: #c0c4cc;
}

.text-primary {
  color: #409EFF;
}

.text-success {
  color: #67C23A;
}

.text-warning {
  color: #E6A23C;
}

.text-danger {
  color: #F56C6C;
}


.eff-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}

.eff-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.eff-label {
  font-size: 14px;
  color: #909399;
}

.eff-main {
  margin: 8px 0;
}

.eff-value {
  font-size: 26px;
  font-weight: 700;
  font-family: 'Din Condensed', sans-serif;
}

.eff-unit {
  font-size: 12px;
  color: #909399;
  margin-left: 4px;
}

.eff-footer {
  font-size: 12px;
  color: #f56c6c;
  font-weight: bold;
  margin-top: 5px;
}

/* 预警卡片特殊效果 */
.warn-card.is-active {
  background: linear-gradient(135deg, #fff5f5 0%, #fff 100%);
  border: 1px solid #ffccc7;
}

.warn-card.is-active .eff-value {
  color: #f56c6c;
}

.icon-clock {
  color: #409eff;
  font-size: 18px;
}

.sub-text {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 4px;
  display: block;
}

/* 图表卡片高度对齐 */
.chart-card-full {
  height: 450px;
  /* (140 * 3) + (15 * 2) = 450px 完美对齐左侧 */
}

.chart-container-large {
  height: 380px;
  width: 100%;
}

.dot-legend {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 4px;
}

.dot-legend.success {
  background: #67c23a;
}

.legend-text {
  font-size: 12px;
  color: #606266;
}
</style>
