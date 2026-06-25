<template>
  <div class="app-container">
    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="queryParams">
        <el-form-item label="关键字">
          <el-input v-model="queryParams.keyword" placeholder="SKU编码/规格" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="所属商品">
          <el-input v-model="queryParams.productName" placeholder="输入商品名称关联查询" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="库存状态">
          <el-checkbox v-model="queryParams.lowStock" @change="handleQuery">
            仅看库存预警
          </el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
        <div class="right-actions">
          <el-button type="success" @click="openInboundDialog('purchase')">采购入库</el-button>
          <el-button type="warning" @click="openInboundDialog('refund')">退货入库</el-button>
        </div>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20">
      <el-table v-loading="loading" :data="skuList" border stripe>
        <el-table-column prop="skuCode" label="SKU 编码" width="150" />
        <el-table-column prop="specs" label="规格信息" show-overflow-tooltip />
        <el-table-column label="价格 (成本/原价)" width="180">
          <template #default="{ row }">
            <span class="text-gray">￥{{ row.costPrice }}</span> /
            <span>￥{{ row.originPrice }}</span>
          </template>
        </el-table-column>

        <el-table-column label="当前库存" width="120" align="center">
          <template #default="{ row }">
            <span :class="['stock-num', { 'is-danger': row.stockQuantity <= row.alertQuantity }]">
              {{ row.stockQuantity }}
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="alertQuantity" label="预警水位" width="100" align="center" />

        <el-table-column label="安全状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.isStockSafe ? 'success' : 'danger'" size="small">
              {{ row.isStockSafe ? '安全' : '不足' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="openQuickInbound(row)">快捷入库</el-button>
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination v-model:current-page="queryParams.page" v-model:page-size="queryParams.size" :total="total"
          layout="total, sizes, prev, pager, next, jumper" @size-change="getList" @current-change="getList" />
      </div>
    </el-card>

    <el-dialog v-model="inboundDialog.visible" :title="inboundDialog.type === 'purchase' ? '采购补货入库' : '手动退货入库'"
      width="450px">
      <el-form :model="inboundForm" label-width="110px">
        <el-form-item label="目标 SKU" v-if="!inboundDialog.isQuick">
          <el-select v-model="inboundForm.skuId" placeholder="请选择或输入搜索" filterable style="width: 100%">
            <el-option v-for="item in skuList" :key="item.id" :label="`${item.skuCode} (${item.specs})`"
              :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="当前 SKU" v-else>
          <el-tag type="info">{{ inboundDialog.currentCode }}</el-tag>
        </el-form-item>

        <el-form-item :label="inboundDialog.type === 'purchase' ? '采购数量' : '退货数量'">
          <el-input-number v-model="inboundForm.changeCount" :min="1" />
        </el-form-item>

        <el-form-item :label="inboundDialog.type === 'purchase' ? '采购单号' : '售后单号'">
          <el-input v-model="inboundForm.relationId"
            :placeholder="inboundDialog.type === 'purchase' ? '如：CG2026... ' : '如：AS2026...'" />
        </el-form-item>

        <el-form-item v-if="inboundDialog.type === 'refund'" label="平台订单号" required>
          <el-input v-model="inboundForm.platformOrderSn" placeholder="请输入对应的平台订单 SN" clearable />
        </el-form-item>

        <el-form-item label="备注" v-if="inboundDialog.type === 'refund'">
          <el-input v-model="inboundForm.remark" type="textarea" :rows="2" placeholder="填写退货原因等" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="inboundDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitInbound">确认入库</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="editDialog.visible" title="编辑 SKU 信息" width="500px">
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="SKU 编码">
          <el-input v-model="editForm.skuCode" />
        </el-form-item>
        <el-form-item label="规格描述">
          <el-input v-model="editForm.specs" />
        </el-form-item>
        <el-form-item label="成本价">
          <el-input-number v-model="editForm.costPrice" :precision="2" :step="0.1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="销售价">
          <el-input-number v-model="editForm.originPrice" :precision="2" :step="0.1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="预警水位">
          <el-input-number v-model="editForm.alertQuantity" :min="0" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="editDialog.loading" @click="submitEdit">保存修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getSkuPage, purchaseInbound, refundInbound, getSkuListByProductId, updateSku, deleteSku } from '@/api/sku'
import { getProductPage } from '@/api/product'
import type { SkuVO, SkuQueryDTO } from '@/types/sku'
import { useRoute } from 'vue-router'


// --- 数据定义 ---
const loading = ref(false)
const submitLoading = ref(false)
const skuList = ref<SkuVO[]>([])
const total = ref(0)
const route = useRoute()
const queryParams = reactive<SkuQueryDTO>({
  page: 1,
  size: 10,
  keyword: (route.query.keyword as string) || '', // 自动填充从商品页传来的编码
  lowStock: false
})


// 入库表单状态控制
const inboundDialog = reactive({
  visible: false,
  type: 'purchase', // 'purchase' | 'refund'
  isQuick: false,
  currentCode: ''
})

const inboundForm = reactive({
  skuId: 0,
  changeCount: 1,
  relationId: '',       // 对应单据号（采购单或售后单）
  platformOrderSn: '',  // 对应平台订单号 (String)
  operator: 'Admin',    // 建议之后从 store 获取
  remark: ''
})

// --- 逻辑方法 ---

const getList = async () => {
  loading.value = true;
  try {
    // 逻辑：如果用户输入了商品名称，但没有 ID
    // 我们可以先调用商品接口查到对应的 ID，再调用你的 listByProductId

    if (queryParams.productName) {
      // 1. 调用商品搜索接口 (getProductPage)，取第一个匹配项的 ID
      const productRes = await getProductPage({
        page: 1,
        size: 1,
        keyword: queryParams.productName
      });

      if (productRes?.list?.length) {
        // 解构出数组的第一个元素并重命名为 firstProduct
        const [firstProduct] = productRes.list;

        if (firstProduct) {
          const skus = await getSkuListByProductId(firstProduct.id);
          skuList.value = skus;
          total.value = skus.length;
        }
      } else {
        skuList.value = [];
        total.value = 0;
      }
    } else {
      // 3. 常规分页逻辑
      const res = await getSkuPage(queryParams);
      skuList.value = res.list;
      total.value = res.total;
    }
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.page = 1
  getList()
}

const resetQuery = () => {
  queryParams.keyword = ''
  queryParams.lowStock = false
  handleQuery()
}

// 打开入库弹窗 (工具栏按钮)
const openInboundDialog = (type: 'purchase' | 'refund') => {
  inboundDialog.type = type
  inboundDialog.isQuick = false
  inboundDialog.visible = true
  // 重置表单
  inboundForm.skuId = 0
  inboundForm.changeCount = 1
  inboundForm.relationId = ''
  inboundForm.remark = ''
}

// 行内快捷入库
const openQuickInbound = (row: SkuVO) => {
  inboundDialog.type = 'purchase'
  inboundDialog.isQuick = true
  inboundDialog.currentCode = row.skuCode
  inboundDialog.visible = true

  inboundForm.skuId = row.id
  inboundForm.changeCount = 1
  inboundForm.relationId = 'QUICK-' + Date.now().toString().slice(-6)
}

// 提交入库
const submitInbound = async () => {
  if (!inboundForm.skuId) return ElMessage.warning('请选择 SKU')

  // 退货时的额外校验
  if (inboundDialog.type === 'refund' && !inboundForm.platformOrderSn) {
    return ElMessage.warning('平台订单号不能为空，否则无法关联订单状态')
  }

  submitLoading.value = true
  try {
    if (inboundDialog.type === 'purchase') {
      await purchaseInbound({
        skuId: inboundForm.skuId,
        changeCount: inboundForm.changeCount,
        relationId: inboundForm.relationId,
        operator: inboundForm.operator
      })
    } else {
      await refundInbound({
        skuId: inboundForm.skuId,
        changeCount: inboundForm.changeCount,
        platformOrderSn: inboundForm.platformOrderSn, // 发送字符串
        relationId: inboundForm.relationId,
        operator: inboundForm.operator,
        remark: inboundForm.remark
      })
    }
    ElMessage.success('入库成功')
    inboundDialog.visible = false
    getList()
  } finally {
    submitLoading.value = false
  }
}

// 编辑弹窗状态
const editDialog = reactive({
  visible: false,
  loading: false
})

// 编辑表单数据
const editForm = reactive({
  id: 0,
  skuCode: '',
  specs: '',
  costPrice: 0,
  originPrice: 0,
  alertQuantity: 0
})

// 点击编辑按钮
const handleEdit = (row: SkuVO) => {
  // 1. 将行数据回显到表单中
  editForm.id = row.id
  editForm.skuCode = row.skuCode
  editForm.specs = row.specs
  editForm.costPrice = row.costPrice
  editForm.originPrice = row.originPrice
  editForm.alertQuantity = row.alertQuantity

  // 2. 打开弹窗
  editDialog.visible = true
}

// 提交修改
const submitEdit = async () => {
  if (!editForm.id) return

  editDialog.loading = true
  try {
    // 调用 api/sku.ts 中的 updateSku
    await updateSku(editForm)
    ElMessage.success('修改成功')
    editDialog.visible = false
    getList() // 刷新列表
  } catch (error) {
    // 错误已被拦截器处理
  } finally {
    editDialog.loading = false
  }
}

const handleDelete = (row: SkuVO) => {
  ElMessageBox.confirm(
    `确定要删除规格 [${row.specs}] (编码: ${row.skuCode}) 吗？`,
    '严重警告',
    {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    try {
      loading.value = true
      await deleteSku(row.id)
      ElMessage.success('删除成功')
      getList() // 刷新列表
    } catch (error) {
      // 如果后端报错（例如：库存不为0禁止删除），拦截器会弹出错误提示
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 点击取消，无动作
  })
}

onMounted(() => {
  getList()
})
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.search-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.right-actions {
  float: right;
}

.mt-20 {
  margin-top: 20px;
}

/* 库存预警样式 */
.stock-num {
  font-weight: 500;
  font-size: 15px;
}

.is-danger {
  color: #f56c6c;
  font-weight: bold;
  text-decoration: underline;
}

.text-gray {
  color: #909399;
  font-size: 12px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>