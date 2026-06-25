<template>
  <div class="app-container">
    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="queryParams">
        <el-form-item label="单据搜索">
          <el-input v-model="queryParams.keyword" placeholder="SKU编码 / 关联单号" clearable style="width: 220px"
            @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="变动类型">
          <el-select v-model="queryParams.type" placeholder="全部类型" clearable style="width: 150px">
            <el-option label="商品上新" :value="StockLogType.NEW_PRODUCT_IN" />
            <el-option label="销售出库" :value="StockLogType.SALE_OUT" />
            <el-option label="退货入库" :value="StockLogType.REFUND_IN" />
            <el-option label="盘点调整" :value="StockLogType.ADJUST" />
            <el-option label="采购补货" :value="StockLogType.REPLENISH_IN" />
            <el-option label="订单取消回库" :value="StockLogType.CANCEL_RETURN" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期"
            end-placeholder="结束日期" value-format="YYYY-MM-DDTHH:mm:ss.SSSZ" @change="handleDateChange" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20">
      <el-table v-loading="loading" :data="logList" border stripe>
        <el-table-column prop="createTime" label="变动时间" width="180" sortable />

        <el-table-column prop="skuId" label="SKU ID" width="90" align="center" />

        <el-table-column label="商品信息" width="180">
          <template #default="{ row }">
            <div style="display: flex; flex-direction: column">
              <span style="font-weight: bold; color: #409EFF">{{ row.skuCode }}</span>
              <span style="font-size: 12px; color: #909399">ID: {{ row.skuId }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="typeName" label="类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="getTypeTag(row.type)">{{ row.typeName }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="变动详情 (前 -> 后)" min-width="200">
          <template #default="{ row }">
            <div class="change-detail">
              <span>{{ row.beforeCount }}</span>
              <el-icon class="mx-10">
                <Right />
              </el-icon>
              <span :class="row.changeCount >= 0 ? 'text-success' : 'text-danger'" class="fw-bold">
                {{ row.changeCount >= 0 ? '+' + row.changeCount : row.changeCount }}
              </span>
              <el-icon class="mx-10">
                <Right />
              </el-icon>
              <span class="after-count">{{ row.afterCount }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="relationId" label="关联单号" width="180">
          <template #default="{ row }">
            <el-link type="primary" :underline="false">{{ row.relationId }}</el-link>
          </template>
        </el-table-column>

        <el-table-column prop="operator" label="操作人" width="120" align="center" />
      </el-table>

      <div class="pagination-container">
        <el-pagination v-model:current-page="queryParams.page" v-model:page-size="queryParams.size" :total="total"
          layout="total, sizes, prev, pager, next, jumper" @size-change="getList" @current-change="getList" />
      </div>
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue'
import { Right } from '@element-plus/icons-vue'
import { getStockLogPage } from '@/api/stockLog'
import { StockLogType } from '@/types/stockLog'
import type { StockLogVO, StockLogQueryDTO } from '@/types/stockLog'

// --- 数据定义 ---
const loading = ref(false)
const logList = ref<StockLogVO[]>([])
const total = ref(0)
const dateRange = ref([])

const queryParams = reactive<StockLogQueryDTO>({
  page: 1,
  size: 15,
  keyword: '',
  type: undefined,
  startTime: '',
  endTime: ''
})

// --- 方法逻辑 ---

const getList = async () => {
  loading.value = true
  try {
    const res = await getStockLogPage(queryParams)
    logList.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.page = 1
  getList()
}

const resetQuery = () => {
  dateRange.value = []
  queryParams.keyword = ''
  queryParams.type = undefined
  queryParams.startTime = ''
  queryParams.endTime = ''
  handleQuery()
}

const handleDateChange = (val: any) => {
  if (val) {
    queryParams.startTime = val[0]
    queryParams.endTime = val[1]
  } else {
    queryParams.startTime = ''
    queryParams.endTime = ''
  }
}

// 标签颜色：根据变动性质定义颜色
const getTypeTag = (type: number) => {
  const map: Record<number, string> = {
    [StockLogType.NEW_PRODUCT_IN]: 'success', // 绿
    [StockLogType.REPLENISH_IN]: 'success',   // 绿
    [StockLogType.REFUND_IN]: 'warning',      // 黄
    [StockLogType.CANCEL_RETURN]: 'warning',  // 黄
    [StockLogType.SALE_OUT]: 'danger',        // 红
    [StockLogType.ADJUST]: 'info'             // 灰
  }
  return map[type] || ''
}

onMounted(() => {
  getList()
})
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.mt-20 {
  margin-top: 20px;
}

.mx-10 {
  margin-left: 10px;
  margin-right: 10px;
}

.change-detail {
  display: flex;
  align-items: center;
  font-family: 'Courier New', Courier, monospace;
}

.text-success {
  color: #67c23a;
}

.text-danger {
  color: #f56c6c;
}

.fw-bold {
  font-weight: bold;
}

.after-count {
  font-size: 1.1em;
  background-color: #f0f2f5;
  padding: 2px 6px;
  border-radius: 4px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.search-wrapper :deep(.el-form-item) {
  margin-bottom: 10px;
}
</style>