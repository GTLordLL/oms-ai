<template>
  <div class="ai-report-container">

    <!-- 生成报告按钮 -->
    <div class="action-bar" style="margin-bottom: 20px; text-align: right;">
      <el-button type="primary" :loading="reportStatus === 'processing'" @click="handleGenerate">
        <el-icon>
          <MagicStick />
        </el-icon>
        {{ reportStatus === 'processing' ? '正在生成中...' : '生成最新经营报告' }}
      </el-button>
    </div>
    <!---->
    <el-card v-loading="latestLoading" class="latest-report-card">
      <template #header>
        <div class="card-header">
          <span class="title">
            <el-icon>
              <MagicStick />
            </el-icon> 最新经营分析报告
          </span>
          <el-tag v-if="reportStatus === 'processing'" type="warning" class="status-tag">
            AI 正在生成中...
          </el-tag>
          <el-tag v-else-if="latestReport" type="success" effect="plain">
            {{ latestReport.modelName }} | {{ latestReport.reportDate }}
          </el-tag>
        </div>
      </template>

      <div v-if="reportStatus === 'processing'" class="processing-container">
        <el-result icon="info" title="报告生成中" :sub-title="statusMessage">
          <template #extra>
            <el-skeleton :rows="5" animated />
          </template>
        </el-result>
      </div>

      <div v-else-if="latestReport" class="report-content">
        <MdPreview :modelValue="latestReport.content" editorId="latest-md" preview-theme="github" />

        <el-collapse v-if="latestReport.reasoning" class="reasoning-box" style="margin-top: 20px;">
          <el-collapse-item title="查看 AI 推理过程 (Reasoning)" name="1">
            <div class="markdown-wrapper">
              <MdPreview :modelValue="latestReport.reasoning" editorId="reasoning-md" />
            </div>
          </el-collapse-item>
        </el-collapse>

        <div class="report-footer"
          style="margin-top: 20px; font-size: 12px; color: #909399; display: flex; justify-content: space-between;">
          <span>消耗 Token: {{ latestReport.tokensUsed }}</span>
          <span>生成于: {{ latestReport.createTime }}</span>
        </div>
      </div>

      <el-empty v-else :description="reportStatus === 'error' ? '生成失败，请重试' : '暂无最新报告'" />
    </el-card>

    <el-card class="history-list-card">
      <template #header>
        <span class="title">历史记录</span>
      </template>

      <el-table :data="reportList" v-loading="listLoading" stripe style="width: 100%">
        <el-table-column prop="reportDate" label="报告日期" width="120" />
        <el-table-column prop="reportTypeName" label="类型" width="100" />
        <el-table-column prop="modelName" label="模型" width="150" />
        <el-table-column prop="tokensUsed" label="Token" width="100" />
        <el-table-column prop="createTime" label="生成时间" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="viewReportDetail(row)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination v-model:current-page="queryParams.current" v-model:page-size="queryParams.size" :total="total"
          layout="total, prev, pager, next" @current-change="handlePageChange" />
      </div>
    </el-card>

    <el-dialog v-model="detailVisible" title="报告详情" width="70%" destroy-on-close>
      <div v-if="currentDetail" class="markdown-wrapper">
        <MdPreview :modelValue="currentDetail.content" editorId="detail-md" preview-theme="github" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, onUnmounted } from 'vue';
import { MdPreview } from 'md-editor-v3';
import 'md-editor-v3/lib/preview.css';
import { MagicStick } from '@element-plus/icons-vue';
import { generateReport, checkReportStatus, getLatestReport, getReportPage, getReportById } from '@/api/report';
import type { ReportVO, ReportQueryDTO } from '@/types/report';
import { ElMessage } from 'element-plus';

// 状态定义
const latestLoading = ref(false);
const listLoading = ref(false);
const latestReport = ref<ReportVO | null>(null);
const reportList = ref<ReportVO[]>([]);
const total = ref(0);
const reportStatus = ref<'none' | 'processing' | 'success' | 'error'>('none');
const statusMessage = ref('');
let timer: number | null = null; // 轮询定时器

const queryParams = reactive<ReportQueryDTO>({
  current: 1,
  size: 10
});

// 详情弹窗
const detailVisible = ref(false);
const currentDetail = ref<ReportVO | null>(null);

/** 1. 获取最新报告（进入页面调用） */
const fetchLatest = async () => {
  latestLoading.value = true;
  try {
    const res = await getLatestReport();
    latestReport.value = res;
  } catch (error) {
    console.error("获取最新报告失败", error);
  } finally {
    latestLoading.value = false;
  }
};

/** 2. 获取分页列表 */
const fetchList = async () => {
  listLoading.value = true;
  try {
    const res = await getReportPage(queryParams);
    reportList.value = res.list;
    total.value = res.total;
  } catch (error) {
    console.error("加载历史报告失败", error);
  } finally {
    listLoading.value = false;
  }
};


/** 3. 触发生成 */
const handleGenerate = async () => {
  try {
    reportStatus.value = 'processing';
    statusMessage.value = 'AI 正在分析数据并生成报告，请稍候...';

    // 调用生成接口
    await generateReport();
    // 开始轮询
    startPolling();
  } catch (error) {
    reportStatus.value = 'error';
    ElMessage.error('触发生成失败');
  }
};

/** 4. 轮询状态逻辑 (核心修改点) */
const startPolling = () => {
  stopPolling(); // 开启前先确保清除旧的

  timer = window.setInterval(async () => {
    try {
      // res 结构：{ status: string, data: { reportId: number } }
      const res = await checkReportStatus();

      if (res.status === 'success') {
        stopPolling();
        reportStatus.value = 'success';
        ElMessage.success('报告生成成功！');

        // 如果后端返回了 reportId，精准获取该报告，否则刷新整体
        if (res.data?.reportId) {
          fetchReportById(res.data.reportId);
        } else {
          loadData();
        }
        // 同时刷新列表
        fetchList();

      } else if (res.status === 'failed' || res.status === 'error') {
        stopPolling();
        reportStatus.value = 'error';
        ElMessage.error('生成报告失败');
      } else {
        // processing 状态，继续等待
        reportStatus.value = 'processing';
      }
    } catch (e) {
      stopPolling();
      reportStatus.value = 'error';
    }
  }, 3000);
};

/** 5. 根据 ID 获取并更新当前显示的“最新”报告 */
const fetchReportById = async (id: string | number) => {
  latestLoading.value = true;
  try {
    const res = await getReportById(id);
    latestReport.value = res;
  } catch (error) {
    ElMessage.error('获取新生成的报告详情失败');
  } finally {
    latestLoading.value = false;
  }
};

const stopPolling = () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
};

const handlePageChange = () => {
  fetchList();
};

const viewReportDetail = (row: ReportVO) => {
  currentDetail.value = row;
  detailVisible.value = true;
};

// 刷新数据逻辑
const loadData = () => {
  fetchLatest();
  fetchList();
};

// 组件卸载时清除定时器，防止内存泄漏
onUnmounted(() => stopPolling());

onMounted(() => {
  fetchLatest();
  fetchList();
});
</script>

<style scoped>
/* 1. 基础容器设置 */
.ai-report-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 100px);
  text-align: left;
  /* 基础对齐 */
}

.latest-report-card {
  margin-bottom: 20px;
  border-top: 4px solid #409eff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 18px;
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 8px;
}

.reasoning-box {
  margin-top: 20px;
  background-color: #fcfcfc;
  border: 1px dashed #dcdfe6;
}

.reasoning-text {
  padding: 10px;
  color: #666;
  font-size: 13px;
  white-space: pre-wrap;
  line-height: 1.6;
}

.report-footer {
  margin-top: 15px;
  padding-top: 10px;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: space-between;
  color: #909399;
  font-size: 12px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

/* 2. 核心：强制所有 Markdown 内容左对齐 */
/* 使用 :deep 穿透组件，确保 dialog 和 collapse 内部的预览器都受影响 */
:deep(.md-editor-preview-wrapper) {
  text-align: left !important;
  padding: 0 10px;
}

/* markdown文本左对齐 */
.report-content {
  /* 确保父级容器不强制居中 */
  text-align: left;
  padding: 0 10px;
}

/* 针对 md-editor-v3 预览器的深度选择器优化 */
:deep(.md-editor-preview-wrapper) {
  padding: 0;
  /* 强制内部所有元素左对齐 */
  text-align: left !important;
}

/* 如果你希望报告在页面中间显示，但文本内容左对齐 */
.latest-report-card {
  max-width: 1000px;
  /* 限制最大宽度，避免超大屏下行太长难阅读 */
  margin: 0 auto 20px auto;
  /* 水平居中卡片本身 */
  text-align: left;
}

/* 优化列表间距，防止 Markdown 列表挤在一起 */
:deep(.md-editor-preview) ul,
:deep(.md-editor-preview) ol {
  padding-left: 2em;
  margin: 1em 0;
}

:deep(.md-editor-preview) h3 {
  margin-top: 1.5em;
  border-bottom: 1px solid #eee;
  padding-bottom: 0.5em;
}

:deep(.md-editor-preview) {
  text-align: left !important;
}

/* 3. 针对 Reasoning 的样式微调 */
.markdown-wrapper {
  background-color: #f8f9fa;
  border-radius: 4px;

  /* 解决内部预览器背景冲突 */
  :deep(.md-editor-preview) {
    background-color: transparent !important;
  }
}
</style>