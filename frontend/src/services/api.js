import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000 // Ollama can be slow
});

// Health
export const getHealth = () => api.get('/health');

// Documents
export const getDocuments = () => api.get('/documents');
export const getDocument = (id) => api.get(`/documents/${id}`);
export const uploadDocument = (formData) =>
  api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
export const addTextDocument = (data) => api.post('/documents/text', data);
export const reprocessDocument = (id) => api.post(`/documents/${id}/reprocess`);
export const deleteDocument = (id) => api.delete(`/documents/${id}`);

// Chat
export const getConversations = () => api.get('/chat/conversations');
export const getConversation = (id) => api.get(`/chat/conversations/${id}`);
export const createConversation = (data) => api.post('/chat/conversations', data);
export const sendMessage = (id, message) =>
  api.post(`/chat/conversations/${id}/message`, { message });
export const quickQuery = (query) => api.post('/chat/query', { query });
export const deleteConversation = (id) => api.delete(`/chat/conversations/${id}`);

// Agent
export const agentQuery = (query, conversationId) =>
  api.post('/agent/query', { query, conversationId });

export default api;
