<template>
  <div class="app-container">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick" class="status-tabs">
      <el-tab-pane label="全部订单" name="ALL" />
      <el-tab-pane label="待付款" :name="String(OrderStatusEnum.WAIT_PAY)" />
      <el-tab-pane label="待发货" :name="String(OrderStatusEnum.WAIT_DELIVER)" />
      <el-tab-pane label="已发货" :name="String(OrderStatusEnum.DELIVERED)" />
      <el-tab-pane label="已完成" :name="String(OrderStatusEnum.SUCCESS)" />
      <el-tab-pane label="已取消" :name="String(OrderStatusEnum.CANCELLED)" />
      <el-tab-pane label="售后中" :name="String(OrderStatusEnum.AFTER_SALE)" />
    </el-tabs>

    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="queryParams">
        <el-form-item label="平台单号">
          <el-input v-model="queryParams.platformOrderSn" placeholder="请输入平台单号" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="收件人手机">
          <el-input v-model="queryParams.receiverMobile" placeholder="手机号" clearable @keyup.enter="handleQuery" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
          <el-button type="success" @click="handleCreate">手动建单</el-button>


        </el-form-item>
        <el-form-item label="模拟次数">
          <el-input-number v-model="simulateTimes" :min="1" :max="10" controls-position="right"
            style="width: 110px; margin-right: 12px;" />
          <el-button type="warning" :loading="simulateLoading" @click="handleAiSimulate">
            <el-icon v-if="!simulateLoading">
              <MagicStick />
            </el-icon>
            {{ simulateLoading ? 'AI 模拟下单中...' : 'AI 模拟下单' }}
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20">
      <el-table v-loading="loading" :data="orderList" stripe border>
        <el-table-column label="平台单号" width="180">
          <template #default="{ row }">
            <el-link type="primary" :underline="false" @click="showDetail(row)">
              {{ row.platformOrderSn }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column prop="sourcePlatform" label="来源" width="120">
          <template #default="{ row }">
            <el-tag effect="plain" size="small">{{ row.sourcePlatform }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="实付金额" width="120">
          <template #default="{ row }">
            <span class="price-text">￥{{ row.payAmount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="statusName" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTag(row.status)">{{ row.statusName }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="收货信息" min-width="250">
          <template #default="{ row }">
            <div class="receiver-info">
              <b>{{ row.receiverName }}</b> <span class="ml-10">{{ row.receiverMobile }}</span>
              <p class="address-text">{{ row.receiverAddress }}</p>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="下单时间" width="170" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">修改</el-button>
            <el-button v-if="row.status === OrderStatusEnum.WAIT_DELIVER" link type="primary"
              @click="handleDeliver(row)">去发货</el-button>
            <el-button v-if="row.status === OrderStatusEnum.WAIT_PAY" link type="danger"
              @click="handleCancel(row)">取消</el-button>
            <el-button link type="info" @click="showDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination v-model:current-page="queryParams.page" v-model:page-size="queryParams.size" :total="total"
          layout="total, sizes, prev, pager, next, jumper" @size-change="getList" @current-change="getList" />
      </div>
    </el-card>

    <el-drawer v-model="drawer.visible" title="订单详情明细" size="50%" direction="rtl">
      <div v-if="drawer.order" v-loading="drawer.loading">
        <el-descriptions title="基本信息" :column="2" border>
          <el-descriptions-item label="订单号">{{ drawer.order.platformOrderSn }}</el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getStatusTag(drawer.order.status)">{{ drawer.order.statusName }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="收货人">{{ drawer.order.receiverName }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ drawer.order.receiverMobile }}</el-descriptions-item>
          <el-descriptions-item label="收货地址" :span="2">{{ drawer.order.receiverAddress }}</el-descriptions-item>
          <el-descriptions-item label="物流单号">{{ drawer.order.logisticsNo || '未发货' }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="section-title mt-20">购买商品清单</h4>
        <el-table :data="drawer.order.items" border size="small">
          <el-table-column prop="skuCode" label="SKU 编码" width="150" />
          <el-table-column label="单价">
            <template #default="{ row }">￥{{ row.unitPrice }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="80" align="center" />
          <el-table-column label="总价">
            <template #default="{ row }">￥{{ row.totalPrice }}</template>
          </el-table-column>
          <el-table-column label="预估利润">
            <template #default="{ row }">
              <span :class="row.estimatedProfit >= 0 ? 'profit-up' : 'profit-down'">
                ￥{{ row.estimatedProfit }}
              </span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>

    <el-dialog v-model="createDialog.visible" title="手动创建新订单" width="800px" destroy-on-close>
      <el-steps :active="createDialog.step" finish-status="success" simple style="margin-bottom: 20px">
        <el-step title="选择商品" />
        <el-step title="填写收货信息" />
      </el-steps>

      <div v-if="createDialog.step === 1">
        <div style="display: flex; gap: 10px; margin-bottom: 15px">
          <el-select v-model="createDialog.skuSearchKeyword" filterable remote reserve-keyword
            placeholder="搜索 SKU 编码或规格" :remote-method="searchSkus" style="flex: 1">
            <el-option v-for="item in createDialog.skuOptions" :key="item.id"
              :label="`${item.skuCode} | ${item.specs} (库存: ${item.stockQuantity})`" :value="item" />
          </el-select>
          <el-button type="primary" @click="addItemToOrder">添加商品</el-button>
        </div>

        <el-table :data="createForm.items" border empty-text="请通过上方搜索框添加商品">
          <el-table-column prop="skuCode" label="编码" />
          <el-table-column prop="specs" label="规格" />
          <el-table-column label="单价" width="120">
            <template #default="{ row }">
              <el-input-number v-model="row.unitPrice" :precision="2" :controls="false" />
            </template>
          </el-table-column>
          <el-table-column label="数量" width="150">
            <template #default="{ row }">
              <el-input-number v-model="row.quantity" :min="1" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80">
            <template #default="{ $index }">
              <el-button link type="danger" @click="createForm.items.splice($index, 1)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-form v-if="createDialog.step === 2" :model="createForm" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="收件人" required>
              <el-input v-model="createForm.receiverName" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手机号" required>
              <el-input v-model="createForm.receiverMobile" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="详细地址" required>
          <el-input v-model="createForm.receiverAddress" type="textarea" />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="运费">
              <el-input-number v-model="createForm.postFee" :precision="2" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实付总额">
              <el-input-number v-model="createForm.payAmount" :precision="2" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <el-button v-if="createDialog.step === 2" @click="createDialog.step = 1">上一步</el-button>
        <el-button v-if="createDialog.step === 1" type="primary" :disabled="createForm.items.length === 0"
          @click="createDialog.step = 2">下一步</el-button>
        <el-button v-if="createDialog.step === 2" type="success" :loading="createDialog.loading"
          @click="submitCreateOrder">完成建单</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialog.visible" title="修改订单信息" width="500px">
      <el-form :model="editDialog.form" label-width="100px">
        <el-form-item label="收件人">
          <el-input v-model="editDialog.form.receiverName" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editDialog.form.receiverMobile" />
        </el-form-item>
        <el-form-item label="详细地址">
          <el-input v-model="editDialog.form.receiverAddress" type="textarea" />
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="editDialog.form.logisticsNo" placeholder="非必填" />
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="editDialog.form.status" placeholder="强制修改状态" style="width: 100%">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="editDialog.loading" @click="submitUpdate">提交修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MagicStick } from '@element-plus/icons-vue';
import { getOrderPage, getOrderDetail, shipOrder, cancelOrder, createOrder, updateOrder, simulateAiOrder, checkSimulateStatus } from '@/api/order'
import { getSkuPage } from '@/api/sku'
import { OrderStatusEnum } from '@/types/order'
import type { OrderVO, OrderQueryDTO } from '@/types/order'


const loading = ref(false)
const orderList = ref<OrderVO[]>([])
const total = ref(0)
const activeTab = ref('ALL')

const simulateTimes = ref(3); // 默认 3 次
const simulateLoading = ref(false);
let simulateTimer: number | null = null;

const queryParams = reactive<OrderQueryDTO>({
  page: 1,
  size: 10,
  platformOrderSn: '',
  receiverMobile: '',
  status: undefined
})

const drawer = reactive({
  visible: false,
  loading: false,
  order: null as OrderVO | null
})

// 编辑弹窗状态
const editDialog = reactive({
  visible: false,
  loading: false,
  form: {
    id: 0,
    receiverName: '',
    receiverMobile: '',
    receiverAddress: '',
    logisticsNo: '',
    status: '' as any // 注意：后端这里接收的是字符串枚举名，如 "WAIT_PAY"
  }
})

// 状态选项映射（用于下拉框选择）
const statusOptions = [
  { label: '待付款', value: 'WAIT_PAY' },
  { label: '待发货', value: 'WAIT_DELIVER' },
  { label: '已发货', value: 'DELIVERED' },
  { label: '已完成', value: 'SUCCESS' },
  { label: '已关闭', value: 'CANCELLED' }
]

// --- 核心逻辑 ---

const getList = async () => {
  loading.value = true;
  try {
    // 浅拷贝查询参数
    const params = { ...queryParams };

    // 统一处理状态逻辑
    if (activeTab.value === 'ALL') {
      params.status = undefined;
    } else {
      // 这里的 activeTab.value 已经是字符串形式的枚举值或数字
      params.status = Number(activeTab.value);
    }

    const res = await getOrderPage(params);
    orderList.value = res.list;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
}

// 修改函数签名，接收 pane 参数
const handleTabClick = () => {
  queryParams.page = 1; // 切换分类时回到第一页
  getList();
}

const showDetail = async (row: OrderVO) => {
  drawer.visible = true
  drawer.loading = true
  try {
    // 调用我们封装的详情接口，它返回的对象自带 items 数组
    const res = await getOrderDetail(row.id)
    drawer.order = res
  } finally {
    drawer.loading = false
  }
}

// 基于数字状态返回 Tag 类型
const getStatusTag = (status: number) => {
  switch (status) {
    case OrderStatusEnum.WAIT_PAY: return 'warning'
    case OrderStatusEnum.WAIT_DELIVER: return 'danger'
    case OrderStatusEnum.DELIVERED: return 'primary'
    case OrderStatusEnum.SUCCESS: return 'success'
    case OrderStatusEnum.CANCELLED: return 'info'
    case OrderStatusEnum.AFTER_SALE: return 'info'
    default: return ''
  }
}

// 订单发货
const handleDeliver = (row: OrderVO) => {
  ElMessageBox.prompt('请输入物流单号', '订单发货', {
    confirmButtonText: '确认发货',
    cancelButtonText: '取消',
    inputPattern: /\S+/, // 简单校验：非空
    inputErrorMessage: '物流单号不能为空',
  }).then(async ({ value }) => {
    try {
      loading.value = true
      // 调用接口，传入 ID 和填写的物流单号
      await shipOrder(row.id, value)
      ElMessage.success('发货成功')
      getList() // 刷新列表，此时订单应该进入“已发货”选项卡
    } catch (error) {
      // 报错已由拦截器处理
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 点击取消
  })
}

// 取消订单
const handleCancel = (row: OrderVO) => {
  ElMessageBox.prompt('请输入取消原因', '取消订单', {
    inputPlaceholder: '如：买家不想要了',
    confirmButtonText: '确定取消',
    cancelButtonText: '点错了'
  }).then(async ({ value }) => {
    await cancelOrder(row.id, {
      operator: 'Admin',
      reason: value || '管理员手动取消'
    })
    ElMessage.success('订单已取消')
    getList()
  })
}

const handleQuery = () => { queryParams.page = 1; getList() }
const resetQuery = () => {
  queryParams.platformOrderSn = ''
  queryParams.receiverMobile = ''
  handleQuery()
}

// 1. 远程搜索 SKU
const searchSkus = async (query: string) => {
  if (query) {
    const res = await getSkuPage({ page: 1, size: 20, keyword: query })
    createDialog.skuOptions = res.list
  }
}

// 2. 将选中的 SKU 加入清单
const addItemToOrder = () => {
  const selectedSku = createDialog.skuSearchKeyword as any
  if (!selectedSku || typeof selectedSku === 'string') return

  // 检查是否已添加
  const exist = createForm.items.find(i => i.skuId === selectedSku.id)
  if (exist) return ElMessage.warning('该规格已在清单中')

  createForm.items.push({
    skuId: selectedSku.id,
    skuCode: selectedSku.skuCode,
    specs: selectedSku.specs,
    quantity: 1,
    unitPrice: selectedSku.originPrice
  })

  // 计算建议总价
  calculateTotal()
}

// 3. 自动计算实付金额
const calculateTotal = () => {
  // 计算商品原价总和
  const productTotal = createForm.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0)

  createForm.totalAmount = productTotal + createForm.postFee
  // 如果是手动建单，默认实付金额等于总额
  createForm.payAmount = createForm.totalAmount
}

// 4. 重写 handleCreate 开启弹窗
const handleCreate = () => {
  createDialog.visible = true
  createDialog.step = 1
  createDialog.skuOptions = []
  // 重置表单
  createForm.items = []
  createForm.receiverName = ''
  createForm.receiverMobile = ''
  createForm.receiverAddress = ''
  createForm.platformOrderSn = 'MANUAL-' + Date.now()
}

// 5. 最终提交
const submitCreateOrder = async () => {
  if (!createForm.receiverName || !createForm.receiverMobile) return ElMessage.warning('请补全收货信息')

  createDialog.loading = true
  try {
    // 过滤掉前端展示用的 specs 和 skuCode，只传后端需要的字段
    const submitData = {
      ...createForm,
      items: createForm.items.map(item => ({
        skuId: item.skuId,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      }))
    }
    await createOrder(submitData)
    ElMessage.success('手动订单创建成功')
    createDialog.visible = false
    getList() // 刷新列表
  } finally {
    createDialog.loading = false
  }
}

// 建单弹窗状态
const createDialog = reactive({
  visible: false,
  loading: false,
  step: 1, // 1: 选择商品, 2: 填写信息
  skuSearchKeyword: '',
  skuOptions: [] as any[], // 搜索到的 SKU 列表
})

// 创建订单的表单数据
const createForm = reactive({
  platformOrderSn: 'MANUAL-' + Date.now(), // 自动生成临时单号
  sourcePlatform: 'MANUAL_CREATE' as const,
  receiverName: '',
  receiverMobile: '',
  receiverAddress: '',
  totalAmount: 0,
  payAmount: 0,
  postFee: 0,
  items: [] as { skuId: number; skuCode: string; specs: string; quantity: number; unitPrice: number }[]
})

// 深度监听 items 数组和运费的变化
watch(
  () => [createForm.items, createForm.postFee],
  () => {
    calculateTotal()
  },
  { deep: true }
)

// 1. 打开编辑弹窗并回显
const handleEdit = (row: OrderVO) => {
  editDialog.form = {
    id: row.id,
    receiverName: row.receiverName,
    receiverMobile: row.receiverMobile,
    receiverAddress: row.receiverAddress,
    logisticsNo: row.logisticsNo,
    // 这里要注意：后端 API 要求传字符串(WAIT_PAY)，但列表里 status 可能是数字(0)
    // 我们需要通过数字反查出字符串名
    status: Object.keys(OrderStatusEnum).find(key => (OrderStatusEnum as any)[key] === row.status)
  }
  editDialog.visible = true
}

// 2. 提交修改请求
const submitUpdate = async () => {
  if (!editDialog.form.id) return

  editDialog.loading = true
  try {
    await updateOrder(editDialog.form)
    ElMessage.success('订单信息更新成功')
    editDialog.visible = false
    getList() // 重新加载列表刷新展示状态
  } finally {
    editDialog.loading = false
  }
}

// AI 模拟下单
/**
 * 停止轮询
 */
const stopSimulatePolling = () => {
  simulateLoading.value = false;
  if (simulateTimer) {
    clearInterval(simulateTimer);
    simulateTimer = null;
  }
};

/**
 * 处理 AI 模拟下单
 */
const handleAiSimulate = async () => {
  try {
    // 1. 二次确认（动态显示次数）
    await ElMessageBox.confirm(
      `系统将模拟真实顾客行为进行 ${simulateTimes.value} 次下单，这可能需要一段时间，是否继续？`,
      'AI 模拟提醒',
      {
        confirmButtonText: '开始模拟',
        cancelButtonText: '取消',
        type: 'info',
        draggable: true // 允许拖拽，体验更好
      }
    );

    simulateLoading.value = true;

    // 2. 触发异步任务 (传入次数)
    // 注意：确保你的 API 定义已更新为 simulateAiOrder(times: number)
    const res = await simulateAiOrder(simulateTimes.value);

    // 假设后端返回的是 ResultVO<String>，jobId 在 res.data 中
    // 如果你的拦截器直接返回了 data 字符串，则直接使用 res
    const jobId = res;

    ElMessage.info(`已提交 ${simulateTimes.value} 个 AI 下单任务，正在后台处理...`);

    // 3. 开启轮询
    simulateTimer = window.setInterval(async () => {
      try {
        const statusRes = await checkSimulateStatus(jobId);

        // 根据后端状态判断
        if (statusRes.status === 'success' || statusRes.status === 'finished') {
          stopSimulatePolling();
          ElMessage.success('AI 批量模拟下单任务全部完成！');
          handleQuery(); // 刷新订单列表
        } else if (statusRes.status === 'failed' || statusRes.status === 'error') {
          stopSimulatePolling();
          ElMessage.error('AI 模拟过程中出现错误，请检查系统日志');
          handleQuery(); // 即使失败也刷新一下，可能部分订单已成功
        }
        // 如果是 'processing'，计时器继续工作
      } catch (error) {
        // 接口异常（如 404/500）时停止轮询，防止死循环
        stopSimulatePolling();
      }
    }, 3000);

  } catch (error) {
    // 处理取消操作或其他错误
    if (error !== 'cancel') {
      simulateLoading.value = false;
      console.error('AI Simulate Error:', error);
    }
  }
};

/**
 * 页面销毁时清除定时器
 */
onUnmounted(() => {
  stopSimulatePolling();
});

onMounted(() => getList())
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.status-tabs {
  background: #fff;
  padding: 0 20px;
  margin-bottom: 20px;
  border-radius: 4px;
}

.search-wrapper {
  margin-bottom: 20px;
}

.mt-20 {
  margin-top: 20px;
}

.ml-10 {
  margin-left: 10px;
}

.ml-20 {
  margin-left: 20px;
}

.price-text {
  color: #f56c6c;
  font-weight: bold;
}

.receiver-info b {
  color: #303133;
}

.address-text {
  margin: 4px 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 抽屉内样式 */
.drawer-content {
  padding: 0 20px 20px;
}

.section-title {
  margin: 25px 0 15px;
  border-left: 4px solid #409eff;
  padding-left: 10px;
}

.drawer-footer-info {
  margin-top: 20px;
  text-align: right;
  font-size: 16px;
  border-top: 1px solid #eee;
  padding-top: 15px;
}

.profit-up {
  color: #67c23a;
  font-weight: bold;
}

.profit-down {
  color: #f56c6c;
}
</style>