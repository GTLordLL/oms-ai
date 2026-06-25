<template>
  <div class="rfm-container">
    <el-card shadow="never" class="mb-20">
      <div class="header-actions">
        <div>
          <h3 class="title">AI 客户价值聚类分析 (K-Means)</h3>
          <p class="subtitle">利用手肘法自动确定 K 值，通过标准化向量空间对客户进行全维度分层</p>
        </div>
        <el-button type="primary" :loading="analyzing" @click="startRFMAnalysis" :icon="MagicStick">
          {{ analyzing ? '模型聚类计算中...' : '启动 K-Means 聚类' }}
        </el-button>
      </div>
      <el-progress v-if="analyzing" :percentage="progress" striped striped-flow class="mt-20" />
    </el-card>

    <el-row :gutter="20" class="mb-20">
      <el-col :span="16">
        <el-card shadow="hover" header="客群画像雷达图 (均值对比)">
          <div ref="radarChartRef" style="width: 100%; height: 350px;"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" header="各价值等级占比">
          <div ref="pieChartRef" style="width: 100%; height: 350px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <div class="table-toolbar">
        <el-radio-group v-model="queryParams.level" @change="handleQuery" size="small">
          <el-radio-button label="">全部</el-radio-button>
          <el-radio-button v-for="stat in dashboardData?.levelStats" :key="stat.levelName" :label="stat.levelName">
            {{ stat.levelName }}
          </el-radio-button>
        </el-radio-group>

        <el-input v-model="queryParams.keyword" placeholder="搜索昵称或手机号" style="width: 250px" clearable
          @clear="handleQuery" @keyup.enter="handleQuery">
          <template #append>
            <el-button :icon="Search" @click="handleQuery" />
          </template>
        </el-input>
      </div>

      <el-table :data="userList" v-loading="tableLoading" border stripe>
        <el-table-column prop="buyerNick" label="客户昵称" min-width="120" />
        <el-table-column prop="buyerIdentifier" label="用户标识" width="140" />
        <el-table-column prop="customerLevel" label="价值等级" width="130">
          <template #default="{ row }">
            <el-tag :type="getLevelTag(row.customerLevel)">{{ row.customerLevel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="recency" label="R (天)" sortable width="100" />
        <el-table-column prop="frequency" label="F (次)" sortable width="100" />
        <el-table-column prop="monetary" label="M (元)" sortable width="120">
          <template #default="{ row }">¥{{ row.monetary.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column prop="lastOrderTime" label="最后下单时间" width="180">
          <template #default="{ row }">{{ new Date(row.lastOrderTime).toLocaleString() }}</template>
        </el-table-column>
      </el-table>

      <el-pagination v-model:current-page="queryParams.page" v-model:page-size="queryParams.size" :total="total"
        :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" class="mt-20"
        @current-change="fetchUserPage" @size-change="fetchUserPage" />
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue'
import { MagicStick, Search } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { rfmApi } from '@/api/rfm'
import type { RFMUserDetail, RFMDashboardData, RFMLevelStat } from '@/types/rfm'
import { ElMessage } from 'element-plus'

// 状态变量
const analyzing = ref(false)
const progress = ref(0)
const tableLoading = ref(false)
const userList = ref<RFMUserDetail[]>([])
const total = ref(0)
const dashboardData = ref<RFMDashboardData | null>(null)

// 图表 Ref
const radarChartRef = ref<HTMLElement | null>(null)
const pieChartRef = ref<HTMLElement | null>(null)

// 查询参数
const queryParams = reactive({
  page: 1,
  size: 10,
  level: '',
  keyword: ''
})

// 1. 获取分页数据 (POST)
const fetchUserPage = async () => {
  tableLoading.value = true
  try {
    const res = await rfmApi.getUserPage(queryParams)
    userList.value = res.list
    total.value = res.total
  } finally {
    tableLoading.value = false
  }
}

// 2. 获取看板数据并渲染图表
const fetchDashboard = async () => {
  const data = await rfmApi.getDashboard()
  dashboardData.value = data
  renderRadarChart(data.levelStats)
  renderPieChart(data.levelStats)
}

const renderRadarChart = (stats: RFMLevelStat[]) => {
  if (!radarChartRef.value) return
  const myChart = echarts.init(radarChartRef.value)

  const indicator = [
    { name: 'R (最近消费)', max: Math.max(...stats.map(s => s.avgR)) * 1.2 }, // 增加20%余量防止贴边
    { name: 'F (消费频率)', max: Math.max(...stats.map(s => s.avgF)) * 1.2 },
    { name: 'M (消费金额)', max: Math.max(...stats.map(s => s.avgM)) * 1.2 }
  ]

  const option = {
    tooltip: { trigger: 'item' }, // 开启悬浮提示
    legend: { data: stats.map(s => s.levelName), bottom: 0 },
    radar: {
      indicator,
      center: ['50%', '45%'],
      radius: '65%',
      splitArea: { show: true } // 背景网格填充
    },
    series: [{
      type: 'radar',
      data: stats.map(s => ({
        value: [s.avgR, s.avgF, s.avgM],
        name: s.levelName,
        // --- 新增：填充面积样式 ---
        areaStyle: {
          opacity: 0.4 // 设置透明度，防止多个簇重叠时看不清
        },
        lineStyle: {
          width: 2
        },
        symbolSize: 6
      }))
    }]
  }
  myChart.setOption(option)
}

const renderPieChart = (stats: RFMLevelStat[]) => {
  if (!pieChartRef.value) return
  const myChart = echarts.init(pieChartRef.value)
  const option = {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      data: stats.map(s => ({ value: s.count, name: s.levelName })),
      emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)' } }
    }]
  }
  myChart.setOption(option)
}

// 3. 异步任务处理
const startRFMAnalysis = async () => {
  const taskId = await rfmApi.analyze()
  analyzing.value = true
  progress.value = 10

  const timer = setInterval(async () => {
    const res = await rfmApi.getTaskStatus(taskId)
    if (res.status === 'success') {
      clearInterval(timer)
      progress.value = 100
      analyzing.value = false
      ElMessage.success('K-Means 聚类分析完成')
      handleQuery()
    } else if (res.status === 'error') {
      clearInterval(timer)
      analyzing.value = false
      ElMessage.error('计算失败')
    } else if (progress.value < 90) {
      progress.value += 5
    }
  }, 2000)
}

const handleQuery = () => {
  queryParams.page = 1
  fetchUserPage()
  fetchDashboard()
}

const getLevelTag = (level: string) => {
  if (level.includes('重要')) return 'danger'
  if (level.includes('保持')) return 'success'
  if (level.includes('挽留')) return 'warning'
  return 'info'
}

onMounted(() => {
  fetchUserPage()
  fetchDashboard()
})
</script>

<style scoped>
.rfm-container {
  padding: 20px;
}

.mb-20 {
  margin-bottom: 20px;
}

.mt-20 {
  margin-top: 20px;
}

.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.subtitle {
  color: #909399;
  font-size: 14px;
  margin-top: 5px;
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
}
</style>