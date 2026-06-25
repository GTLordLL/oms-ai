<template>
  <div class="agent-fab" @click="visible = true" v-show="!visible">
    <el-icon :size="24">
      <ChatDotRound />
    </el-icon>
    <span>AI 助手</span>
  </div>

  <el-drawer v-model="visible" title="我的智能助手" direction="rtl" size="580px" :modal="false" :append-to-body="true"
    :close-on-click-modal="false" class="floating-agent-drawer" :with-header="true">
    <div class="chat-container">
      <div class="message-list" ref="messageListRef">
        <div v-for="(msg, index) in messages" :key="index" :class="['message-item', msg.role]">
          <div class="avatar">
            <el-avatar :size="32" :src="msg.role === 'user' ? userAvatar : aiAvatar" />
          </div>
          <div class="content-box">
            <div class="markdown-body" v-html="renderMarkdown(msg.content)"></div>
          </div>
        </div>

        <div v-if="loading" class="message-item assistant">
          <div class="avatar">
            <el-avatar :size="32" :src="aiAvatar" />
          </div>
          <div class="content-box loading-box">
            <el-skeleton :rows="2" animated />
            <p class="loading-text">AI 正在思考并分析数据，请稍候...</p>
          </div>
        </div>
      </div>

      <div class="input-area">
        <el-input v-model="inputQuery" type="textarea" :rows="3" placeholder="请输入指令，如：分析 A1 仓库库存风险" :disabled="loading"
          @keyup.enter.native="handleSend" />
        <div class="actions">
          <el-button type="primary" :loading="loading" @click="handleSend">
            发送指令
          </el-button>
          <el-button @click="clearHistory" :disabled="loading">清空对话</el-button>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script lang="ts" setup>
import { ref, nextTick } from 'vue'
import { ChatDotRound } from '@element-plus/icons-vue'
import MarkdownIt from 'markdown-it'
import { chatSyncApi } from '@/api/agent' // 引入修改后的同步接口

const md = new MarkdownIt()
const visible = ref(false)
const loading = ref(false)
const inputQuery = ref('')
const conversationId = ref('')
const messageListRef = ref<HTMLElement | null>(null)

// 模拟头像
const userAvatar = 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'
const aiAvatar = 'https://api.dicebear.com/7.x/bottts/svg?seed=ai'

// 初始欢迎语
const messages = ref<any[]>([
  {
    role: 'assistant',
    content: '你好！我是你的 ERP 数据专家，请问有什么可以帮您？'
  }
])

// 渲染 Markdown，并增加对 <think> 标签的简单过滤（可选）
const renderMarkdown = (content: string) => {
  if (!content) return ''
  // 如果不想给用户看 AI 的思考过程，开启下面这行正则过滤
  const cleanContent = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  return md.render(cleanContent || 'AI 正在组织语言...')
}

const scrollToBottom = async () => {
  await nextTick()
  if (messageListRef.value) {
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight
  }
}

const handleSend = async () => {
  const query = inputQuery.value.trim()
  if (!query || loading.value) return

  // 1. 推入用户消息
  messages.value.push({
    role: 'user',
    content: query
  })

  inputQuery.value = ''
  loading.value = true
  scrollToBottom()

  try {
    // 2. 直接接收返回结果，不要再用 { data } 解构了！
    // 这里的 chatRes 实际上就是后端返回的 ChatMessageVO
    const chatRes = await chatSyncApi({
      query: query,
      conversationId: conversationId.value,
      inputs: { warehouse: 'A1' }
    })

    // 3. 处理响应
    if (chatRes) {
      // 更新会话ID
      if (chatRes.conversationId) {
        conversationId.value = chatRes.conversationId
      }

      // 推入 AI 回答
      messages.value.push({
        role: 'assistant',
        content: chatRes.content,
        createdAt: chatRes.createdAt
      })
    }
  } catch (error: any) {
    // 这里的 error 是拦截器 Promise.reject 出来的内容
    console.error('AI 对话失败:', error)
    // 拦截器已经弹出过 ElMessage.error 了，这里只需处理页面逻辑
    messages.value.push({
      role: 'assistant',
      content: '⚠️ 抱歉，处理您的请求时出错了，请检查网络或稍后重试。'
    })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

const clearHistory = () => {
  messages.value = [
    {
      role: 'assistant',
      content: '你好！我是你的 ERP 数据专家，请问有什么可以帮您？'
    }
  ]
  conversationId.value = ""
}
</script>

<style scoped lang="scss">
/* 1. 聊天容器基础布局 (因为是在组件内部，保留 scoped) */
.chat-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  background-color: #fff;
}

/* 消息列表：决定了聊天内容的滚动和内边距 */
.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 20px 15px 160px 15px;
  /* 底部预留足够空间给输入框 */
  background-color: #f9f9f9;
  scroll-behavior: smooth;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #ddd;
    border-radius: 10px;
  }
}

/* 2. 消息气泡布局 */
.message-item {
  display: flex;
  margin-bottom: 20px;
  align-items: flex-start;

  &.user {
    flex-direction: row-reverse;
  }
}

.avatar {
  flex-shrink: 0;
}

/* 气泡内容框 */
.content-box {
  margin: 0 12px;
  padding: 10px 14px;
  border-radius: 12px;
  max-width: 80%;
  font-size: 14px;
  line-height: 1.6;
  word-wrap: break-word;
}

/* 3. 输入区域固定在 Drawer 底部 */
.input-area {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  padding: 15px;
  background: #fff;
  border-top: 1px solid #eee;
  box-sizing: border-box;
  z-index: 10;
}

.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
  gap: 10px;
}

/* 4. 悬浮球 (Fab) - 必须保留 fixed 定位 */
.agent-fab {
  position: fixed;
  right: 30px;
  bottom: 50px;
  z-index: 2001;
  /* 确保高于页面其他内容 */
  background: #409eff;
  color: white;
  padding: 10px 20px;
  border-radius: 50px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
  transition: all 0.3s;

  &:hover {
    transform: scale(1.05);
    background: #66b1ff;
  }
}

/* 5. Loading 状态样式 */
.loading-box {
  width: 100%;

  .loading-text {
    font-size: 12px;
    color: #909399;
    margin-top: 10px;
    text-align: center;
  }
}
</style>