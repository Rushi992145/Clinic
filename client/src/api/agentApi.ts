import { baseApi } from './baseApi';

export interface AgentAction {
  id: string;
  label: string;
  value: string;
}

export interface AgentResponse {
  text: string;
  state: 'needs_input' | 'needs_confirmation' | 'completed' | 'failed';
  thread_id: string;
  actions: AgentAction[];
  correlation_id: string;
}

interface ApiEnvelope<T> {
  data: T;
}

export const agentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendAgentMessage: builder.mutation<AgentResponse, {
      text: string;
      conversationId: string;
      messageId?: string;
    }>({
      query: (body) => ({ url: '/chat/messages', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<AgentResponse>) => response.data,
    }),
    resumeAgent: builder.mutation<AgentResponse, { threadId: string; text: string }>({
      query: (body) => ({ url: '/chat/resume', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<AgentResponse>) => response.data,
    }),
  }),
});

export const { useSendAgentMessageMutation, useResumeAgentMutation } = agentApi;
