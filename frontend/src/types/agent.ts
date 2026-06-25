/**
 * AI 智能体对话请求参数 (精简版)
 */
export interface AgentChatDTO {
  query: string; // 用户的提问
  conversationId?: string; // 会话ID，首次传空
  inputs?: Record<string, any>; // 业务变量，例如 { "warehouse": "A1" }
}

/**
 * AI 消息响应模型 (适配同步返回)
 */
export interface ChatMessageVO {
  messageId?: string;
  conversationId: string;
  content: string; // 包含 AI 回答的核心文本
  createdAt: string;
}

/**
 * 会话列表项 (用于左侧历史列表)
 */
export interface ConversationItem {
  id: string;
  name: string;
  updatedAt: string;
  lastMessage?: string;
}
