<template>
  <div class="association-container">
    <el-card shadow="never" class="mb-20">
      <div class="header-actions">
        <div>
          <h3 class="title">购物篮关联规则分析</h3>
          <p class="subtitle">采用 FP-Tree 树结构实现高效频繁模式挖掘，识别商品间的深层关联</p>
        </div>
        <el-button type="primary" :loading="analyzing" @click="startAnalysis" :icon="Cpu">
          {{ analyzing ? '正在深度分析中...' : '启动全量关联分析' }}
        </el-button>
      </div>

      <el-progress v-if="analyzing" :percentage="progress" :stroke-width="10" striped striped-flow class="mt-20" />
    </el-card>

    <el-empty v-if="rules.length === 0 && !loading" description="暂无关联数据，请启动分析" />

    <div v-loading="loading" class="rule-grid">
      <el-row :gutter="20">
        <el-col :span="12" v-for="rule in rules" :key="rule.id" class="mb-20">
          <el-card shadow="hover" class="rule-card">
            <div class="rule-content">
              <div class="product-group">
                <div class="group-label">购买了：</div>
                <div class="product-item" v-for="p in rule.anteProducts" :key="p.skuCode">
                  <el-image :src="p.mainImage" class="product-img" />
                  <div class="product-info">
                    <span class="sku">{{ p.skuCode }}</span>
                    <span class="name">{{ p.productName }}</span>
                  </div>
                </div>
              </div>

              <div class="arrow-box">
                <el-icon :size="30" color="#409EFF">
                  <Right />
                </el-icon>
                <div class="lift-tag">Lift: {{ rule.lift.toFixed(2) }}</div>
              </div>

              <div class="product-group">
                <div class="group-label">推荐购买：</div>
                <div class="product-item" v-for="p in rule.consProducts" :key="p.skuCode">
                  <el-image :src="p.mainImage" class="product-img" />
                  <div class="product-info">
                    <span class="sku">{{ p.skuCode }}</span>
                    <span class="name">{{ p.productName }}</span>
                  </div>
                </div>
              </div>
            </div>

            <el-divider border-style="dashed" />

            <div class="rule-footer">
              <div class="metrics">
                <div class="metric-item">
                  <span class="label">置信度 (Confidence):</span>
                  <el-progress :percentage="Math.round(rule.confidence * 100)"
                    :color="getConfidenceColor(rule.confidence)" style="width: 120px" />
                </div>
                <el-tag :type="getStrengthType(rule.strengthLevel)">
                  {{ rule.strengthLevel }}
                </el-tag>
              </div>
              <div class="suggestion">
                <strong>策略建议：</strong> {{ rule.suggestion }}
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue'
import { Cpu, Right } from '@element-plus/icons-vue'
import { associationApi } from '@/api/association'
import type { AssociationRule } from '@/types/association'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const analyzing = ref(false)
const progress = ref(0)
const rules = ref<AssociationRule[]>([])

// 获取列表
const fetchList = async () => {
  loading.value = true
  try {
    rules.value = await associationApi.getRuleList()
  } finally {
    loading.value = false
  }
}

// 启动分析
const startAnalysis = async () => {
  try {
    const taskId = await associationApi.analyze()
    if (taskId) {
      analyzing.value = true
      progress.value = 10
      pollStatus(taskId)
    }
  } catch (err) {
    analyzing.value = false
  }
}

// 状态轮询
const pollStatus = async (taskId: string) => {
  const timer = setInterval(async () => {
    try {
      const res = await associationApi.getTaskStatus(taskId)
      if (res.status === 'success') {
        clearInterval(timer)
        progress.value = 100
        analyzing.value = false
        ElMessage.success('关联分析完成！')
        fetchList()
      } else if (res.status === 'error') {
        clearInterval(timer)
        analyzing.value = false
        ElMessage.error('分析过程中出现异常')
      } else {
        // 模拟进度增长
        if (progress.value < 90) progress.value += 5
      }
    } catch (err) {
      clearInterval(timer)
      analyzing.value = false
    }
  }, 2000)
}

// 工具函数
const getConfidenceColor = (val: number) => {
  if (val > 0.7) return '#67C23A'
  if (val > 0.4) return '#E6A23C'
  return '#F56C6C'
}

const getStrengthType = (level: string) => {
  const map: any = { 'HIGH': 'danger', 'MEDIUM': 'warning', 'LOW': 'info' }
  return map[level.toUpperCase()] || 'info'
}

onMounted(fetchList)
</script>

<style scoped>
.association-container {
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

.title {
  margin: 0;
  font-size: 18px;
}

.subtitle {
  margin: 5px 0 0;
  color: #909399;
  font-size: 14px;
}

.rule-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.product-group {
  flex: 1;
}

.group-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.product-item {
  display: flex;
  align-items: center;
  background: #f8f9fa;
  padding: 8px;
  border-radius: 4px;
  margin-bottom: 5px;
}

.product-img {
  width: 50px;
  height: 50px;
  border-radius: 4px;
  margin-right: 10px;
}

.product-info {
  display: flex;
  flex-direction: column;
}

.product-info .sku {
  font-size: 12px;
  color: #606266;
}

.product-info .name {
  font-size: 13px;
  font-weight: bold;
}

.arrow-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0 20px;
}

.lift-tag {
  font-size: 12px;
  color: #409EFF;
  font-weight: bold;
  margin-top: 5px;
}

.rule-footer {
  font-size: 13px;
}

.metrics {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.metric-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.suggestion {
  color: #606266;
  line-height: 1.5;
  background: #fdf6ec;
  padding: 10px;
  border-radius: 4px;
  border-left: 4px solid #e6a23c;
}
</style>