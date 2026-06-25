<template>
  <el-row :gutter="20" class="forecast-stats-container">
    <el-col :span="10">
      <el-row :gutter="20">
        <el-col :span="12" v-for="item in statCards" :key="item.level">
          <el-card shadow="hover" class="stat-card">
            <el-statistic :title="item.title" :value="item.count" :value-style="{ color: item.color }">
              <template #prefix>
                <el-icon>
                  <component :is="item.icon" />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
      </el-row>
    </el-col>

    <el-col :span="14">
      <el-card shadow="never">
        <div ref="pieChartRef" class="pie-chart-container"></div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script lang="ts" setup>
import { ref, watch, nextTick, onMounted, computed, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { Warning, CircleClose, SuccessFilled } from '@element-plus/icons-vue'
import type { ForecastDetail } from '@/types/forecast'

const props = defineProps<{
  data: ForecastDetail[]
}>()

const pieChartRef = ref<HTMLElement | null>(null)
let myChart: echarts.ECharts | null = null

// 1. 计算风险分布数据 (针对饼图)
const riskMap = computed(() => {
  const map = { critical: 0, warning: 0, safe: 0, unknown: 0 }
  props.data.forEach(item => {
    // 兼容后端可能传大写或 null
    const level = (item.riskLevel || 'unknown').toLowerCase()
    if (level in map) {
      map[level as keyof typeof map]++
    } else {
      map.unknown++
    }
  })
  return map
})

// 2. 计算卡片数据
const statCards = computed(() => [
  { level: 'critical', title: '断货风险 (CRITICAL)', count: riskMap.value.critical, color: '#F56C6C', icon: CircleClose },
  { level: 'warning', title: '警戒水位 (WARNING)', count: riskMap.value.warning, color: '#E6A23C', icon: Warning },
  { level: 'safe', title: '库存安全 (SAFE)', count: riskMap.value.safe, color: '#67C23A', icon: SuccessFilled }
])

// 3. 渲染饼图
const renderPieChart = () => {
  nextTick(() => {
    if (!pieChartRef.value) return
    if (!myChart) myChart = echarts.init(pieChartRef.value)

    const chartData = [
      { value: riskMap.value.critical, name: '断货风险', itemStyle: { color: '#F56C6C' } },
      { value: riskMap.value.warning, name: '警戒水位', itemStyle: { color: '#E6A23C' } },
      { value: riskMap.value.safe, name: '库存安全', itemStyle: { color: '#67C23A' } }
    ].filter(item => item.value > 0) // 只显示大于0的数据

    const option = {
      title: { text: '库存风险等级分布', left: 'center' },
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: '0%', left: 'center' },
      series: [
        {
          name: '风险分布',
          type: 'pie',
          radius: ['40%', '70%'], // 环形图更时尚
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
          label: { show: false, position: 'center' },
          emphasis: {
            label: { show: true, fontSize: 16, fontWeight: 'bold' }
          },
          labelLine: { show: false },
          data: chartData
        }
      ]
    }
    myChart.setOption(option)
  })
}

// 监听数据变化重绘
watch(() => props.data, () => {
  renderPieChart()
}, { deep: true })

onMounted(() => {
  renderPieChart()
  window.addEventListener('resize', () => myChart?.resize())
})

onUnmounted(() => {
  window.removeEventListener('resize', () => myChart?.resize())
})
</script>

<style scoped>
.forecast-stats-container {
  margin-bottom: 20px;
}

.stat-card {
  height: 120px;
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.pie-chart-container {
  width: 100%;
  height: 260px;
  /* 饼图高度 */
}
</style>