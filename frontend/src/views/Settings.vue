<script lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'

interface User {
  id: number
  name: string
  status: string
}

export default {
  name: 'ElementDemo',
  setup() {
    /* 表单 */
    const form = reactive({
      name: '',
      status: ''
    })

    /* 表格 */
    const tableData = ref<User[]>([
      { id: 1, name: '张三', status: '启用' },
      { id: 2, name: '李四', status: '禁用' }
    ])

    /* 弹窗 */
    const dialogVisible = ref(false)

    const handleSubmit = () => {
      ElMessage.success('提交成功')
    }

    return {
      form,
      tableData,
      dialogVisible,
      handleSubmit
    }
  }
}
</script>

<template>
  <div style="padding: 16px">

    <!-- 卡片 -->
    <el-card>
      <template #header>
        <span>查询条件</span>
      </template>

      <!-- 表单 -->
      <el-form :model="form" inline>
        <el-form-item label="姓名">
          <el-input v-model="form.name" />
        </el-form-item>

        <el-form-item label="状态">
          <el-select v-model="form.status" placeholder="请选择">
            <el-option label="启用" value="启用" />
            <el-option label="禁用" value="禁用" />
          </el-select>
        </el-form-item>

        <el-button type="primary" @click="handleSubmit">
          查询
        </el-button>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-card style="margin-top: 16px">
      <el-table :data="tableData" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="姓名" />
        <el-table-column label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === '启用' ? 'success' : 'danger'">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作">
          <template #default>
            <el-button size="small" @click="dialogVisible = true">
              编辑
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination style="margin-top: 16px" layout="prev, pager, next" :total="50" />
    </el-card>

    <!-- 弹窗 -->
    <el-dialog v-model="dialogVisible" title="编辑用户">
      <span>这里是弹窗内容</span>
    </el-dialog>

  </div>
</template>
