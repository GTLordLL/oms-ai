import request from "@/utils/request"; // 假设你的 axios 实例配置了 baseURL 和拦截器
import type {
  AgentChatDTO,
  ChatMessageVO,
  ConversationItem,
} from "@/types/agent";

/**
 * 1. 同步对话接口 (核心：一次性获取结果)
 * 注意：由于 Agent 思考慢，建议给此接口单独设置一个较长的 timeout
 */
export function chatSyncApi(data: AgentChatDTO) {
  return request.post<ChatMessageVO>("/agent/chat", data, {
    timeout: 60000, // 增加到 60 秒，防止 AI 思考时前端断开
  });
}

/**
 * 2. 获取会话历史列表 (分页展示在左侧)
 */
export function getConversations() {
  return request.get<ConversationItem[]>("/agent/conversations");
}

/**
 * 3. 获取具体会话的消息记录 (点击历史会话时调用)
 */
export function getConversationMessages(conversationId: string) {
  return request.get<ChatMessageVO[]>(`/agent/messages/${conversationId}`);
}
