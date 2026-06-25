<template>
  <el-container class="app-wrapper">
    <Agent />
    <el-aside :class="['sidebar-container', isCollapse ? 'is-collapse' : '']"
      :style="{ width: isCollapse ? '64px' : '210px' }">
      <Sidebar :is-collapse="isCollapse" />
    </el-aside>

    <el-container class="main-container">
      <el-header class="fixed-header">
        <Header :is-collapse="isCollapse" @toggle-sidebar="toggleSidebar" />
      </el-header>

      <el-main class="app-main">
        <router-view v-slot="{ Component, route }">
          <transition name="fade-transform" mode="out-in">
            <keep-alive :include="cachedViews">
              <component :is="Component" :key="route.path" />
            </keep-alive>
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import Header from './Header.vue'
import Sidebar from './Sidebar.vue'
import Agent from './Agent.vue'
// 建议引入 useAppStore 处理全局状态
// import { useAppStore } from '@/store/modules/app'

const isCollapse = ref(false)
const toggleSidebar = () => {
  isCollapse.value = !isCollapse.value
}

// 需要缓存的组件名列表，通常从 Pinia 获取
const cachedViews = ref(['InventoryList', 'PurchaseOrder']) 
</script>

<style lang="scss" scoped>
/* 使用 SCSS 变量更易维护 */
$header-height: 50px;
$sidebar-bg: #304156;

.app-wrapper {
  display: flex;
  width: 100%;
  height: 100vh;
  overflow: hidden; // 防止出现双滚动条
}

.sidebar-container {
  height: 100%;
  background-color: $sidebar-bg;
  transition: width 0.3s cubic-bezier(0.2, 0, 0, 1); // 贝塞尔曲线让动画更丝滑
  overflow: hidden;
  z-index: 1001;
}

.main-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0; // 修复 flex 布局下子元素溢出问题
}

.fixed-header {
  height: $header-height;
  padding: 0 15px;
  background: #fff;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  position: relative;
}

.app-main {
  flex: 1;
  background-color: #f0f2f5;
  padding: 16px; // 稍微缩小 padding，增大进销存表格的展示面积
  overflow-y: auto;
  position: relative;

  /* 优化滚动条样式 */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background: #ccc;
    border-radius: 3px;
  }
}

/* 页面切换动画：淡入并向左轻微偏移 */
.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>