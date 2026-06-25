<template>
  <div class="login-container">
    <el-card class="login-card shadow-lg">
      <template #header>
        <div class="login-header">
          <h2 class="title">电商数据分析与AI决策系统</h2>
          <p class="subtitle">Data Science & AI Driven Management</p>
        </div>
      </template>

      <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" label-position="top" size="large"
        @keyup.enter="handleLogin">
        <el-form-item label="账号" prop="username">
          <el-input v-model="loginForm.username" placeholder="请输入用户名" :prefix-icon="User" />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input v-model="loginForm.password" type="password" placeholder="请输入密码" show-password
            :prefix-icon="Lock" />
        </el-form-item>

        <el-button type="primary" class="login-button" :loading="loading" @click="handleLogin">
          立即登录
        </el-button>
      </el-form>

      <div class="login-footer">
        <span>gtlord my_erp_oms v1.0</span>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import type { LoginDTO } from '@/types/login'
import type { FormInstance, FormRules } from 'element-plus'
import { useUserStore } from '@/store/user'

const router = useRouter()
const loading = ref(false)
const loginFormRef = ref<FormInstance>()
const userStore = useUserStore()

// 表单数据
const loginForm = reactive<LoginDTO>({
  username: '',
  password: ''
})

// 校验规则
const loginRules = reactive<FormRules>({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }, { min: 6, message: '密码不少于6位', trigger: 'blur' }]
})

// 登录逻辑
const handleLogin = async () => {
  if (!loginFormRef.value) return

  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        // 使用 store 的 login 方法，它内部已经处理了 localStorage
        await userStore.login(loginForm)

        ElMessage.success({
          message: `欢迎回来，${userStore.nickname}`,
          type: 'success'
        })
        router.push('/')
      } catch (error: any) {
        // 错误已被拦截器处理
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-card {
  width: 400px;
  border-radius: 12px;
}

.login-header {
  text-align: center;
  padding: 10px 0;
}

.title {
  margin: 0;
  font-size: 24px;
  color: #303133;
}

.subtitle {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
}

.login-button {
  width: 100%;
  margin-top: 20px;
  letter-spacing: 2px;
  font-weight: bold;
}

.login-footer {
  text-align: center;
  margin-top: 20px;
  font-size: 12px;
  color: #c0c4cc;
}

:deep(.el-card__header) {
  border-bottom: none;
}
</style>