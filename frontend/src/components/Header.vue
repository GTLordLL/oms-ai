<template>
  <div class="header-content">
    <div class="left-panel">
      <div class="collapse-icon-wrapper" @click="$emit('toggle-sidebar')">
        <el-icon :size="20">
          <Expand v-if="isCollapse" />
          <Fold v-else />
        </el-icon>
      </div>

      <el-breadcrumb separator="/" class="breadcrumb-container">
        <transition-group name="breadcrumb">
          <el-breadcrumb-item :to="{ path: '/' }" key="home">首页</el-breadcrumb-item>
          <el-breadcrumb-item v-if="route.path !== '/'" :key="route.path">
            {{ currentRouteName }}
          </el-breadcrumb-item>
        </transition-group>
      </el-breadcrumb>
    </div>

    <div class="right-panel">
      <div class="action-items">
        <el-tooltip content="搜索单据/商品" placement="bottom">
          <el-icon class="hover-effect">
            <Search />
          </el-icon>
        </el-tooltip>

        <el-tooltip content="消息通知" placement="bottom">
          <el-badge :value="5" :max="99" is-dot class="notice-badge">
            <el-icon class="hover-effect">
              <Bell />
            </el-icon>
          </el-badge>
        </el-tooltip>

        <el-tooltip content="全屏切换" placement="bottom">
          <el-icon class="hover-effect" @click="toggleScreen">
            <FullScreen />
          </el-icon>
        </el-tooltip>
      </div>

      <el-dropdown trigger="click" class="user-container">
        <div class="user-info hover-effect">
          <el-avatar :size="28" src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" />
          <span class="username">{{ nickname }}</span>
          <el-icon class="el-icon--right">
            <CaretBottom />
          </el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>
              <el-icon>
                <User />
              </el-icon>个人设置
            </el-dropdown-item>
            <el-dropdown-item>
              <el-icon>
                <SwitchButton />
              </el-icon>切换账户
            </el-dropdown-item>
            <el-dropdown-item divided @click="handleLogout">
              <el-icon>
                <Unlock />
              </el-icon>退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus' // 引入弹窗组件
import { useUserStore } from '@/store/user' // 引入你的用户 Store
import {
  Expand, Fold, Search, Bell, FullScreen,
  CaretBottom, User, SwitchButton, Unlock
} from '@element-plus/icons-vue'

defineProps<{ isCollapse: boolean }>()
defineEmits(['toggle-sidebar'])

const route = useRoute()
const userStore = useUserStore() // 实例化 Store

// 计算当前页面标题
const currentRouteName = computed(() => route.meta.title || '当前页')

// 从 Store 动态获取用户昵称
const nickname = computed(() => userStore.nickname || '未登录')

// 全屏切换逻辑
const toggleScreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    if (document.exitFullscreen) document.exitFullscreen()
  }
}

// 退出登录逻辑
const handleLogout = () => {
  ElMessageBox.confirm(
    '确认退出电商进销存系统吗？',
    '提示',
    {
      confirmButtonText: '确定退出',
      cancelButtonText: '点错了',
      type: 'warning',
    }
  ).then(() => {
    // 1. 调用 Pinia 的 logout (它会清理 Token 和跳转路由)
    userStore.logout()
    // 2. 提示
    ElMessage.success('已安全退出')
  }).catch(() => {
    // 取消退出，无需操作
  })
}
</script>

<style scoped>
.header-content {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.left-panel,
.right-panel {
  display: flex;
  align-items: center;
}

/* 统一的悬浮效果 */
.hover-effect {
  cursor: pointer;
  padding: 0 12px;
  height: 50px;
  display: flex;
  align-items: center;
  transition: background 0.3s;
}

.hover-effect:hover {
  background: rgba(0, 0, 0, 0.025);
}

.collapse-btn {
  font-size: 18px;
}

.breadcrumb-container {
  margin-left: 8px;
}

.action-items {
  display: flex;
  align-items: center;
  margin-right: 15px;
  color: #606266;
  font-size: 18px;
}

.notice-badge {
  line-height: 1;
  display: flex;
  align-items: center;
}

.user-container {
  margin-right: 10px;
}

.username {
  margin: 0 8px;
  font-size: 14px;
  color: #666;
}

/* 面包屑动画 */
.breadcrumb-enter-active,
.breadcrumb-leave-active {
  transition: all 0.3s;
}

.breadcrumb-enter-from,
.breadcrumb-leave-active {
  opacity: 0;
  transform: translateX(20px);
}

.breadcrumb-move {
  transition: all 0.3s;
}

.breadcrumb-leave-active {
  position: absolute;
}

.collapse-icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 15px;
  cursor: pointer;
  height: 50px;
  transition: background 0.3s;
}

.collapse-icon-wrapper:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

/* 修复：强制设置折叠图标颜色为深灰色，确保在白色背景下清晰可见 */
.collapse-icon-wrapper .el-icon {
  color: #303133;
  /* Element Plus 主要文字颜色 */
}

/* 调整右侧动作图标的默认颜色，防止被误认为禁用状态 */
.action-items .el-icon {
  color: #606266;
}

/* 鼠标悬停时图标变蓝色，增加交互感 */
.collapse-icon-wrapper:hover .el-icon,
.hover-effect:hover .el-icon {
  color: #409EFF;
}
</style>