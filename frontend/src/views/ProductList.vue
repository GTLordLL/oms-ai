<template>
  <div class="app-container">
    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="queryParams">
        <el-form-item label="商品名称">
          <el-input v-model="queryParams.keyword" placeholder="请输入名称" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="queryParams.category" placeholder="请选择" clearable style="width: 150px">
            <el-option label="电子产品" value="electronics" />
            <el-option label="日用品" value="daily" />
            <el-option label="食品" value="food" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="请选择" clearable style="width: 120px">
            <el-option label="上架" :value="1" />
            <el-option label="下架" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
          <el-button type="success" @click="openDialog">上新商品</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20">
      <el-table v-loading="loading" :data="productList" row-key="id" stripe @expand-change="handleExpandChange">
        <el-table-column type="expand">
          <template #default="{ row }">
            <div class="sku-table-wrapper">
              <h4>SKU 规格列表</h4>
              <el-table :data="row.skus" border size="small">
                <el-table-column prop="skuCode" label="SKU 编码" />
                <el-table-column prop="specs" label="规格信息" />
                <el-table-column prop="costPrice" label="成本价">
                  <template #default="scope">￥{{ scope.row.costPrice }}</template>
                </el-table-column>
                <el-table-column prop="originPrice" label="销售价">
                  <template #default="scope">￥{{ scope.row.originPrice }}</template>
                </el-table-column>
                <el-table-column prop="stockQuantity" label="当前库存" align="center" />
                <el-table-column label="操作" width="100">
                  <template #default="{ row }">
                    <el-button link type="primary" @click="goToStock(row)">
                      调整库存
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="商品图" width="100">
          <template #default="{ row }">
            <el-image :src="row.mainImage" class="product-img" :preview-src-list="[row.mainImage]" preview-teleported />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称" min-width="200" />
        <el-table-column prop="category" label="分类" width="120" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination v-model:current-page="queryParams.page" v-model:page-size="queryParams.size"
          layout="total, sizes, prev, pager, next, jumper" :total="total" @size-change="getList"
          @current-change="getList" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" title="上新商品" width="800px" :close-on-click-modal="false">
      <el-steps :active="activeStep" finish-status="success" align-center class="mb-20">
        <el-step title="基本信息" />
        <el-step title="配置规格 SKU" />
      </el-steps>

      <el-form v-if="activeStep === 0" :model="productForm" label-width="100px">
        <el-form-item label="商品名称" required>
          <el-input v-model="productForm.product.name" placeholder="请输入商品全称" />
        </el-form-item>
        <el-form-item label="商品分类" required>
          <el-select v-model="productForm.product.category" placeholder="选择分类" style="width: 100%">
            <el-option label="电子产品" value="electronics" />
            <el-option label="日用品" value="daily" />
          </el-select>
        </el-form-item>
        <el-form-item label="商品主图">
          <el-input v-model="productForm.product.mainImage" placeholder="请输入图片 URL (或集成上传组件)" />
        </el-form-item>
        <el-form-item label="初始状态">
          <el-radio-group v-model="productForm.product.status">
            <el-radio :label="1">立即上架</el-radio>
            <el-radio :label="0">暂不上架</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <div v-if="activeStep === 1">
        <div class="mb-10">
          <el-button type="primary" size="small" @click="addSkuRow">添加规格行</el-button>
        </div>
        <el-table :data="productForm.skus" border size="small">
          <el-table-column label="规格(如: 颜色,容量)" width="150">
            <template #default="{ row }">
              <el-input v-model="row.specs" placeholder="例: 红色, 64G" />
            </template>
          </el-table-column>
          <el-table-column label="SKU 编码">
            <template #default="{ row }">
              <el-input v-model="row.skuCode" />
            </template>
          </el-table-column>
          <el-table-column label="成本/售价" width="200">
            <template #default="{ row }">
              <div class="flex-gap">
                <el-input-number v-model="row.costPrice" :precision="2" :controls="false" placeholder="成本" />
                <el-input-number v-model="row.originPrice" :precision="2" :controls="false" placeholder="售价" />
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="60" align="center">
            <template #default="{ $index }">
              <el-button link type="danger" @click="productForm.skus.splice($index, 1)">删</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button v-if="activeStep === 1" @click="activeStep = 0">上一步</el-button>
          <el-button v-if="activeStep === 0" type="primary" @click="activeStep = 1">下一步</el-button>
          <el-button v-if="activeStep === 1" type="success" @click="submitForm">提交入库</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getProductPage, createProduct, updateProduct, deleteProduct, getProductDetails } from '@/api/product'
import type { ProductVO, ProductQueryDTO, ProductCreateDTO } from '@/types/product'
import { useRouter } from 'vue-router'


// --- 数据定义 ---
const loading = ref(false)
const total = ref(0)
const productList = ref<ProductVO[]>([])
const queryParams = reactive<ProductQueryDTO>({
  page: 1,
  size: 10,
  keyword: '',
  category: '',
  status: undefined
})
const isEdit = ref(false);
const editId = ref<number | null>(null);
const router = useRouter()

// 弹窗与表单控制
const dialogVisible = ref(false)
const activeStep = ref(0)
const productForm = reactive<ProductCreateDTO>({
  product: { name: '', category: '', mainImage: '', status: 1 },
  skus: [
    { skuCode: '', specs: '', costPrice: 0, originPrice: 0, stockQuantity: 0, alertQuantity: 5 }
  ]
})

// --- 方法 ---

// 获取列表
const getList = async () => {
  loading.value = true
  try {
    const res = await getProductPage(queryParams)
    // 假设后端返回的数据在 data.list 
    // 注意：如果是你之前的 Result 封装，拦截器已经帮你处理好了
    productList.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

// 搜索/重置
const handleQuery = () => {
  queryParams.page = 1
  getList()
}
const resetQuery = () => {
  queryParams.keyword = ''
  queryParams.category = ''
  queryParams.status = undefined
  handleQuery()
}

// 弹窗操作
const openDialog = () => {
  isEdit.value = false;
  editId.value = null;
  activeStep.value = 0;

  // 重置为初始空数据
  productForm.product = { name: '', category: '', mainImage: '', status: 1 };
  productForm.skus = [
    { skuCode: '', specs: '', costPrice: 0, originPrice: 0, stockQuantity: 0, alertQuantity: 5 }
  ];
  dialogVisible.value = true;
};

const addSkuRow = () => {
  productForm.skus.push({
    skuCode: '', specs: '', costPrice: 0, originPrice: 0, stockQuantity: 0, alertQuantity: 5
  })
}

// 提交
const submitForm = async () => {
  if (productForm.skus.length === 0) {
    return ElMessage.warning('至少需要配置一个 SKU');
  }

  try {
    if (isEdit.value && editId.value) {
      // --- 修改逻辑 ---
      const updateData = {
        id: editId.value,
        ...productForm.product,
        skus: productForm.skus.map(s => {
          // 基础字段
          const item: any = {
            skuCode: s.skuCode,
            specs: s.specs,
            costPrice: s.costPrice,
            originPrice: s.originPrice,
            alertQuantity: s.alertQuantity
          };

          // 关键点：只有原本就存在的 SKU 才赋值 id
          // 如果 (s as any).id 存在，说明是旧数据，传给后端用于 update
          // 如果不存在，说明是页面上新点的“添加行”，不传 id，后端用于 insert
          if ((s as any).id) {
            item.id = (s as any).id;
          }

          return item;
        })
      };

      await updateProduct(updateData as any);
      ElMessage.success('商品修改成功');
    } else {
      // --- 新增逻辑 ---
      await createProduct(productForm);
      ElMessage.success('商品上新成功');
    }

    dialogVisible.value = false;
    getList();
  } catch (error) {
    // 拦截器已处理报错
  }
};

// 删除
const handleDelete = (row: ProductVO) => {
  ElMessageBox.confirm(`确定删除商品 "${row.name}" 吗？该操作不可恢复`, '警告', {
    type: 'warning'
  }).then(async () => {
    await deleteProduct(row.id)
    ElMessage.success('删除成功')
    getList()
  })
}

onMounted(() => {
  getList()
})

// 编辑商品
const handleEdit = async (row: ProductVO) => {
  isEdit.value = true;
  editId.value = row.id;
  activeStep.value = 0;
  dialogVisible.value = true;

  // 1. 设置 loading（可选，增强体验）
  loading.value = true;

  try {
    // 2. 调用新接口获取最全的数据（包含 SKU 数组）
    const detail = await getProductDetails(row.id);

    // 3. 回显商品基础信息
    productForm.product = {
      name: detail.name,
      category: detail.category,
      mainImage: detail.mainImage,
      status: detail.status
    };

    // 4. 回显 SKU 列表
    // 此时 detail.skus 已经包含了数据库里的所有 SKU 及其 id
    productForm.skus = detail.skus.map((s: any) => ({
      id: s.id,                // 必须带上 id，否则后端更新时找不到记录
      skuCode: s.skuCode,
      specs: s.specs,
      costPrice: s.costPrice,
      originPrice: s.originPrice,
      stockQuantity: s.stockQuantity,
      alertQuantity: s.alertQuantity
    }));

    ElMessage.success('详情加载成功');
  } catch (error) {
    dialogVisible.value = false;
    // 错误已被拦截器提示
  } finally {
    loading.value = false;
  }
};


// 展开即查询 SKU 详情（如果之前没有加载过）
const handleExpandChange = async (row: any, expandedRows: any[]) => {
  // 1. 判断当前操作是“展开”还是“折叠”
  // expandedRows 数组存储了当前所有处于展开状态的行对象
  const isExpanded = expandedRows.find(item => item.id === row.id)

  if (isExpanded) {
    // 2. 如果是展开，且还没有数据（或者数据为空），则发起请求
    if (!row.skus || row.skus.length === 0) {
      // 在该行对象上临时设一个加载状态（可选）
      row.skuLoading = true

      try {
        const detail = await getProductDetails(row.id)
        // 3. 将获取到的 SKU 列表直接赋值给当前行的 skus 属性
        // 由于 productList 是响应式的，Vue 会自动检测到 row.skus 的变化并渲染内层表格
        row.skus = detail.skus
      } catch (error) {
        console.error('加载 SKU 失败:', error)
        ElMessage.error('加载规格列表失败')
      } finally {
        row.skuLoading = false
      }
    }
  }
}

/**
 * 跳转到库存管理页
 * @param sku 选中的 SKU 对象
 */
const goToStock = (sku: any) => {
  router.push({
    name: 'Stocks', // 对应你 router/index.ts 中的 name
    query: {
      keyword: sku.skuCode // 将 SKU 编码作为查询参数传过去
    }
  })
}
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.search-wrapper {
  margin-bottom: 0;
}

.mt-20 {
  margin-top: 20px;
}

.mb-20 {
  margin-bottom: 20px;
}

.mb-10 {
  margin-bottom: 10px;
}

.product-img {
  width: 50px;
  height: 50px;
  border-radius: 4px;
}

.sku-table-wrapper {
  padding: 15px 50px;
  background-color: #fafafa;
}

.sku-table-wrapper h4 {
  margin-top: 0;
  margin-bottom: 10px;
  color: #606266;
}

.flex-gap {
  display: flex;
  gap: 5px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>