<template>
  <div class="sidebar-wrapper">
    <div class="logo-section" @click="$router.push('/')">
      <img src="@/assets/vue.svg" class="logo-img" />
      <span v-if="!isCollapse" class="logo-title">AI分析与决策系统</span>
    </div>

    <el-scrollbar>
      <el-menu router :default-active="activeMenu" :collapse="isCollapse" :collapse-transition="false"
        background-color="#304156" text-color="#bfcbd9" active-text-color="#409EFF" class="sidebar-menu">
        <template v-for="item in menuList" :key="item.path">
          <el-sub-menu v-if="item.children" :index="item.path">
            <template #title>
              <el-icon>
                <component :is="item.icon" />
              </el-icon>
              <span>{{ item.title }}</span>
            </template>
            <el-menu-item v-for="sub in item.children" :key="sub.path" :index="sub.path">
              {{ sub.title }}
            </el-menu-item>
          </el-sub-menu>

          <el-menu-item v-else :index="item.path">
            <el-icon>
              <component :is="item.icon" />
            </el-icon>
            <span>{{ item.title }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
// 修复点：按需导入你用到的所有图标
import { DataBoard, Goods, List, Box, Setting, MagicStick, PieChart } from '@element-plus/icons-vue'

defineProps({ isCollapse: Boolean })

const route = useRoute()
const activeMenu = computed(() => route.path)

// 修复点：这里的 icon 属性直接对应上面 import 的组件名
const menuList = [
  { title: '控制台', path: '/dashboard', icon: DataBoard },
  { title: '智能分析', path: '/ai-report', icon: MagicStick },
  {
    title: '数据分析',
    path: '/analysis',
    icon: PieChart,
    children: [
      { title: '销量预测', path: '/forecast' },
      { title: '关联分析', path: '/association' },
      { title: '用户分层', path: '/rfm' }
    ]
  },
  {
    title: '货品管理',
    path: '/product-manage',
    icon: Goods,
    children: [
      { title: '商品列表', path: '/products' },
      { title: '分类设置', path: '/category' }
    ]
  },
  {
    title: '库存中心',
    path: '/stock-manage',
    icon: Box,
    children: [
      { title: '当前库存', path: '/stocks' },
      { title: '库存流水', path: '/stockLogs' }
    ]
  },
  { title: '订单中心', path: '/orders', icon: List },
  { title: '系统设置', path: '/settings', icon: Setting }
]
</script>

<style lang="scss" scoped>
.sidebar-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #304156;

  .logo-section {
    height: 50px;
    display: flex;
    align-items: center;
    padding: 0 16px;
    background-color: #2b2f3a;
    cursor: pointer;
    transition: all 0.3s;
    flex-shrink: 0;

    &:hover {
      opacity: 0.8;
    }
  }

  .logo-img {
    width: 24px;
    height: 24px;
  }

  .logo-title {
    margin-left: 10px;
    color: #fff;
    font-weight: 600;
    font-size: 14px;
    white-space: nowrap;
  }

  /* 解决折叠时的样式残留 */
  .sidebar-menu {
    border: none;
    width: 100% !important;
  }

  /* 文字淡入淡出动画 */
  .fade-enter-active {
    transition: opacity 0.5s;
  }

  .fade-enter-from {
    opacity: 0;
  }
}

/* 覆盖 ElementPlus 默认激活样式，增强进销存系统的专业感 */
:deep(.el-menu-item.is-active) {
  background-color: #263445 !important;
  border-left: 3px solid #409EFF;
}
</style>