import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  FileText,
  Plus,
  Trash2,
  Bot,
  BookOpen
} from 'lucide-react';
import {
  getConversations,
  createConversation,
  deleteConversation
} from '../services/api';

export default function Sidebar({ activeTab, setActiveTab, conversationId, setConversationId }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const { data } = await getConversations();
      setConversations(data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
  }, [conversationId]);

  const handleNew = async () => {
    setLoading(true);
    try {
      const { data } = await createConversation({ title: 'New Conversation', mode: 'rag' });
      setConversationId(data.data._id);
      setActiveTab('chat');
      await load();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this conversation?')) return;
    try {
      await deleteConversation(id);
      if (conversationId === id) setConversationId(null);
      await load();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-900/40 flex flex-col shrink-0">
      <div className="p-3 space-y-1">
        <button
          onClick={() => setActiveTab('chat')}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
            activeTab === 'chat'
              ? 'bg-brand-600/20 text-brand-300 border border-brand-600/30'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Chat / RAG
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
            activeTab === 'documents'
              ? 'bg-brand-600/20 text-brand-300 border border-brand-600/30'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          Documents
        </button>
      </div>

      <div className="px-3 py-2 border-t border-slate-800">
        <button
          onClick={handleNew}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 btn-primary text-sm py-2"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        <p className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
          Conversations
        </p>
        {conversations.length === 0 && (
          <p className="px-2 text-xs text-slate-600 py-4 text-center">No conversations yet</p>
        )}
        {conversations.map(c => (
          <div
            key={c.id}
            onClick={() => {
              setConversationId(c.id);
              setActiveTab('chat');
            }}
            className={`group flex items-start gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition ${
              conversationId === c.id
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-60" />
            <div className="flex-1 min-w-0">
              <p className="text-sm truncate leading-tight">{c.title}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {c.messageCount} msgs · {c.mode}
              </p>
            </div>
            <button
              onClick={e => handleDelete(c.id, e)}
              className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-slate-800 text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5">
          <Bot className="w-3 h-3" />
          Local AI via Ollama
        </div>
      </div>
    </aside>
  );
}
