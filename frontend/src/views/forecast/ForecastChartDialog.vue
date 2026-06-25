<template>
  <el-dialog v-model="visible" :title="`销量预测与库存对比 - ${skuCode}`" width="1350px" append-to-body destroy-on-close
    draggable>
    <div v-loading="loading" element-loading-text="正在聚合历史数据并计算未来30天需求..." ref="chartRef" class="chart-container"></div>

    <template #footer>
      <div class="footer-tip">
        <el-tag type="info">提示：蓝色面积代表预测消耗，灰色柱状代表当前库存水位，交点即为预计断货时刻</el-tag>
      </div>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, nextTick, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { forecastApi } from '@/api/forecast'
// 核心修改点 4：移除了未使用的 ForecastDetail
import type { ForecastRecord } from '@/types/forecast'

const props = defineProps<{
  skuId: number | null
  skuCode: string
}>()

const visible = ref(false)
const loading = ref(false)
const chartRef = ref<HTMLElement | null>(null)
let myChart: echarts.ECharts | null = null

// 存储当前库存，用于图表展示
const currentStock = ref(0)

const open = () => {
  visible.value = true
  fetchData()
}
defineExpose({ open })

const fetchData = async () => {
  if (!props.skuId) return
  loading.value = true
  try {
    const res = await forecastApi.getForecastDetail(props.skuId)
    currentStock.value = res.currentStock || 0
    const records = res.records || []

    if (records.length > 0) {
      renderChart(records)
    }
  } catch (error) {
    console.error('获取趋势失败', error)
  } finally {
    loading.value = false
  }
}

const renderChart = (data: ForecastRecord[]) => {
  nextTick(() => {
    // 核心修改点 5：缩短延迟至 50ms，因为draggable不需要等待布局动画
    setTimeout(() => {
      if (!chartRef.value) return
      if (myChart) myChart.dispose()
      myChart = echarts.init(chartRef.value)

      const dates = data.map(item => item.forecastDate)
      const dailyForecast = data.map(item => item.forecastValue)

      // 计算累积消耗量 (Cumulative Demand)
      let sum = 0
      const cumulativeDemand = dailyForecast.map(val => {
        sum += val
        return Math.round(sum)
      })

      // 生成当前库存的恒定数组
      const stockData = new Array(dates.length).fill(currentStock.value)

      const option = {
        title: { text: '库存消耗预警分析 (未来30天)', left: 'center', top: 10, textStyle: { fontSize: 22 } },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const date = params[0].name
            const stock = params[0].value
            const demand = params[1].value
            const diff = stock - demand
            let status = diff > 0 ? `<span style="color:#67C23A">安全</span>` : `<span style="color:#F56C6C">缺货</span>`
            return `${date}<br/>当前库存: ${stock}<br/>预测累计需求: ${demand}<br/>可用差额: ${Math.abs(diff)} (${status})`
          }
        },
        // 核心修改点 6：legend字体放大，更清晰
        legend: { data: ['当前库存', '累计预测需求'], top: 50, textStyle: { fontSize: 16 } },
        grid: { left: '5%', right: '5%', bottom: '10%', top: '15%', containLabel: true },
        xAxis: { type: 'category', data: dates, boundaryGap: true, axisLabel: { fontSize: 14 } },
        yAxis: { type: 'value', name: '数量 (件)', nameTextStyle: { fontSize: 14 }, axisLabel: { fontSize: 14 } },
        series: [
          {
            name: '当前库存',
            type: 'bar',
            data: stockData,
            barWidth: '70%',
            itemStyle: { color: 'rgba(180, 180, 180, 0.2)' }, // 灰色透明柱状图作为背景
            silent: true // 柱子不响应鼠标，仅作为背景
          },
          {
            name: '累计预测需求',
            type: 'line',
            data: cumulativeDemand,
            smooth: true,
            symbolSize: 10, // 核心修改点 7：symbol放大
            lineStyle: { width: 4, color: '#409EFF' }, // 线宽放大
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(64, 158, 255, 0.6)' },
                { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
              ])
            },
            markLine: {
              silent: true,
              data: [
                {
                  yAxis: currentStock.value,
                  lineStyle: { color: '#F56C6C', type: 'dashed', width: 3 }, // 水平线放大
                  label: { formatter: '库存水平线', position: 'end', fontSize: 14 }
                }
              ]
            }
          }
        ]
      }
      myChart.setOption(option)
    }, 50)
  })
}

// 核心修改点 8：移除时销毁图表，防止内存泄漏
onUnmounted(() => {
  if (myChart) {
    myChart.dispose()
    myChart = null
  }
})
</script>

<style scoped>
.chart-container {
  width: 100%;
  /* 核心修改点 9：高度调整为 675px (原 450px * 1.5) */
  height: 675px;
}

.footer-tip {
  float: left;
  margin-top: 5px;
}

/* 核心修改点 10：设置拖拽时的鼠标样式 */
:deep(.el-dialog__header) {
  cursor: move;
  padding-bottom: 20px;
}
</style>