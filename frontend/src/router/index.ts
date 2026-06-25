import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
} from "vue-router";

/**
 * 1. 扩展路由类型定义
 * 通过交叉类型继承 RouteRecordRaw，确保 meta 字段有严格的类型提示
 */
export type AppRoute = RouteRecordRaw & {
  meta: {
    title: string;
    icon?: string;
    hidden?: boolean;
  };
  children?: AppRoute[];
};

/**
 * 2. 路由配置列表
 */
const routes: AppRoute[] = [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/Login.vue"),
    meta: { title: "登录", hidden: true },
  },
  {
    name: "Layout",
    path: "/",
    redirect: "/dashboard",
    component: () => import("@/components/Layout.vue"),
    meta: { title: "根布局" },
    children: [
      {
        name: "Dashboard",
        path: "dashboard",
        component: () => import("@/views/Dashboard.vue"),
        meta: { title: "仪表盘" },
      },
      {
        name: "AiReport",
        path: "ai-report",
        component: () => import("@/views/AiReportList.vue"),
        meta: { title: "AI 分析报告", icon: "MagicStick" },
      },
      {
        name: "Forecast",
        path: "forecast",
        component: () => import("@/views/forecast/ForecastList.vue"),
        meta: { title: "Prophet 销量预测" },
      },
      {
        name: "Association",
        path: "association",
        component: () => import("@/views/AssociationList.vue"),
        meta: { title: "FP-growth 商品关联分析" },
      },
      {
        name: "Rfm",
        path: "rfm",
        component: () => import("@/views/RfmList.vue"),
        meta: { title: "K-Means 用户价值分层" },
      },
      {
        name: "Products",
        path: "products",
        component: () => import("@/views/ProductList.vue"),
        meta: { title: "商品管理" },
      },
      {
        name: "Orders",
        path: "orders",
        component: () => import("@/views/OrderList.vue"),
        meta: { title: "订单管理" },
      },
      {
        name: "Stocks",
        path: "stocks",
        component: () => import("@/views/SkuList.vue"),
        meta: { title: "库存管理" },
      },
      {
        name: "StockLogs",
        path: "stockLogs",
        component: () => import("@/views/StockLogList.vue"),
        meta: { title: "库存流水日志" },
      },
      {
        name: "Settings",
        path: "settings",
        component: () => import("@/views/Settings.vue"),
        meta: { title: "系统设置" },
      },
    ],
  },
];

/**
 * 3. 创建路由实例
 */
const router = createRouter({
  history: createWebHistory(),
  routes: routes as RouteRecordRaw[], // 强制断言以匹配官方接口类型
});

/**
 * 4. 路由守卫
 */
router.beforeEach((to, _from, next) => {
  const token = localStorage.getItem("token");

  // 1. 未登录且访问非登录页 -> 去登录
  if (!token && to.path !== "/login") {
    next("/login");
  }
  // 2. 已登录且访问登录页 -> 直接去首页
  else if (token && to.path === "/login") {
    next("/");
  }
  // 3. 其他情况正常放行
  else {
    next();
  }
});

export default router;
