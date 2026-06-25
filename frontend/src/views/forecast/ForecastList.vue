<template>
  <div class="forecast-container">
    <ForecastStats :data="tableData" v-loading="loading" />
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title">Prophet 销量预测</span>
          <el-button type="primary" :icon="Refresh" @click="fetchList" :loading="loading">
            刷新列表
          </el-button>
        </div>
      </template>

      <el-table :data="tableData" v-loading="loading" border style="width: 100%">
        <el-table-column prop="skuCode" label="商品编码" width="120" />
        <el-table-column prop="productName" label="商品名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="100" />

        <el-table-column label="库存 / 警戒值" width="150">
          <template #default="{ row }">
            <el-tag :type="row.currentStock <= row.alertQuantity ? 'danger' : 'info'">
              {{ row.currentStock }} / {{ row.alertQuantity }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="未来7天预测" width="120" sortable>
          <template #default="{ row }">
            <span :class="{ 'empty-data': row.demandNext7Days === null }">
              {{ row.demandNext7Days ?? '--' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="未来30天预测" width="130" sortable>
          <template #default="{ row }">
            {{ row.demandNext30Days ?? '--' }}
          </template>
        </el-table-column>

        <el-table-column label="预测趋势" width="100">
          <template #default="{ row }">
            <el-tag :type="getTrendType(row.trend).color">
              <el-icon>
                <component :is="getTrendType(row.trend).icon" />
              </el-icon>
              {{ getTrendType(row.trend).text }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="风险等级" width="120">
          <template #default="{ row }">
            <el-tag effect="dark" :type="getRiskStyle(row.riskLevel).color">
              {{ getRiskStyle(row.riskLevel).text }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="showTrend(row)">
              查看趋势
            </el-button>
            <el-button type="primary" link :loading="predictingIds.has(row.skuId)" @click="handleStartForecast(row)">
              重新预测
            </el-button>
          </template>
        </el-table-column>

        <ForecastChartDialog ref="chartDialogRef" :sku-id="currentSkuId" :sku-code="currentSkuCode" />
      </el-table>
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, reactive, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh, CaretTop, CaretBottom, Minus } from '@element-plus/icons-vue'
import { forecastApi } from '@/api/forecast'
import type { ForecastDetail } from '@/types/forecast'
import ForecastStats from './ForecastStats.vue'
import ForecastChartDialog from './ForecastChartDialog.vue'

const loading = ref(false)
const tableData = ref<ForecastDetail[]>([])
const predictingIds = reactive(new Set<number>())

const chartDialogRef = ref<any>(null)
const currentSkuId = ref<number | null>(null)
const currentSkuCode = ref<string>('')

// 1. 获取列表
const fetchList = async () => {
  loading.value = true
  try {
    // 此时 res 直接就是 SKUForecastVO[] 数组
    const res = await forecastApi.getForecastList()

    // 直接判断并赋值
    if (Array.isArray(res)) {
      tableData.value = res
    } else {
      // 预防万一后端返回的是 null 或非数组
      tableData.value = []
    }
  } catch (error) {
    // 拦截器已经弹出过 ElMessage.error 了，这里只需处理 loading 即可
    console.error('获取列表失败', error)
  } finally {
    loading.value = false
  }
}

// 2. 趋势映射逻辑（兼容大小写和 null）
const getTrendType = (trend: string | null) => {
  if (!trend) return { text: '无数据', icon: Minus, color: 'info' as const }

  const val = trend.toLowerCase()
  const maps: Record<string, any> = {
    up: { text: '上升', icon: CaretTop, color: 'danger' as const },
    down: { text: '下降', icon: CaretBottom, color: 'success' as const },
    stable: { text: '平稳', icon: Minus, color: 'info' as const }
  }
  return maps[val] || { text: trend, icon: Minus, color: 'info' as const }
}

// 3. 风险等级样式（修正了方法名和返回值逻辑）
const getRiskStyle = (level: string | null) => {
  if (!level) return { color: 'info' as const, text: '未评估' }

  const val = level.toLowerCase()
  const maps: Record<string, { color: string, text: string }> = {
    critical: { color: 'danger', text: '紧急补货' },
    warning: { color: 'warning', text: '库存预警' },
    safe: { color: 'success', text: '库存安全' }
  }
  return maps[val] || { color: 'info', text: level.toUpperCase() }
}

/**
 * 启动预测任务
 */
const handleStartForecast = async (row: ForecastDetail) => {
  predictingIds.add(row.skuId)
  try {
    // res 现在直接就是后端返回的那个 taskId 字符串
    const taskId = await forecastApi.startForecast(row.skuId)

    if (taskId) {
      ElMessage.success(`SKU ${row.skuCode} 预测任务已提交`)
      pollTaskStatus(taskId, row.skuId)
    }
  } catch (error) {
    predictingIds.delete(row.skuId)
  }
}

/**
 * 轮询
 */
const pollTaskStatus = (taskId: string, skuId: number) => {
  const timer = setInterval(async () => {
    try {
      const { data } = await forecastApi.getTaskStatus(taskId)
      if (data.status === 'success') {
        clearInterval(timer)
        predictingIds.delete(skuId)
        ElMessage.success('预测完成')
        fetchList()
      } else if (data.status === 'error') {
        clearInterval(timer)
        predictingIds.delete(skuId)
        ElMessage.error('算法执行失败')
      }
    } catch {
      clearInterval(timer)
      predictingIds.delete(skuId)
    }
  }, 3000)
}

const showTrend = (row: any) => {
  console.log('当前点击行数据:', row);
  currentSkuId.value = row.skuId;
  currentSkuCode.value = row.skuCode;

  // 使用 nextTick 确保数据更新到 props 后再打开
  nextTick(() => {
    if (chartDialogRef.value) {
      console.log('正在打开弹窗...');
      chartDialogRef.value.open();
    } else {
      console.error('错误：无法获取 chartDialogRef 实例，请检查 ref 名称是否一致');
    }
  });
};

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.forecast-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 18px;
  font-weight: bold;
}

.empty-data {
  color: #909399;
  font-style: italic;
}
</style>