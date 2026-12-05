import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Send,
  Loader2,
  Bot,
  User,
  Sparkles,
  FileSearch,
  AlertCircle
} from 'lucide-react';
import {
  getConversation,
  createConversation,
  sendMessage,
  agentQuery
} from '../services/api';

export default function ChatPanel({ conversationId, setConversationId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('rag'); // 'rag' | 'agent'
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    } else {
      setMessages([]);
    }
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const loadConversation = async (id) => {
    try {
      const { data } = await getConversation(id);
      setMessages(data.data.messages || []);
      setMode(data.data.mode || 'rag');
    } catch (e) {
      console.error(e);
    }
  };

  const ensureConversation = async () => {
    if (conversationId) return conversationId;
    const { data } = await createConversation({ title: 'New Conversation', mode });
    const id = data.data._id;
    setConversationId(id);
    return id;
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setError(null);
    setLoading(true);

    // Optimistic UI
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);

    try {
      const id = await ensureConversation();

      if (mode === 'agent') {
        const { data } = await agentQuery(userMsg, id);
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: data.data.answer,
            toolCalls: data.data.toolCalls
          }
        ]);
      } else {
        const { data } = await sendMessage(id, userMsg);
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: data.data.answer,
            sources: data.data.sources
          }
        ]);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Something went wrong');
      setMessages(prev => prev.slice(0, -1)); // remove optimistic user msg
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Mode toggle */}
      <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-2 bg-slate-900/30">
        <button
          onClick={() => setMode('rag')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
            mode === 'rag'
              ? 'bg-brand-600/20 text-brand-300 border border-brand-500/30'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <FileSearch className="w-3.5 h-3.5" />
          RAG Mode
        </button>
        <button
          onClick={() => setMode('agent')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
            mode === 'agent'
              ? 'bg-violet-600/20 text-violet-300 border border-violet-500/30'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Agent Mode
        </button>
        <span className="text-[11px] text-slate-600 ml-2">
          {mode === 'rag'
            ? 'Answers grounded in your documents'
            : 'Can use tools to search & reason'}
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.length === 0 && !loading && (
          <div className="h-full flex flex-col items-center justify-center text-center px-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600/20 to-violet-600/20 border border-slate-700 flex items-center justify-center mb-4">
              <Bot className="w-8 h-8 text-brand-400" />
            </div>
            <h2 className="text-xl font-semibold text-slate-200 mb-2">
              Your Personal Knowledge Assistant
            </h2>
            <p className="text-slate-500 max-w-md text-sm leading-relaxed">
              Upload documents, then ask questions. In RAG mode answers are grounded in your files.
              Switch to Agent mode for multi-step reasoning with tools.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-lg w-full">
              {[
                'What are the key points in my notes?',
                'Summarize the uploaded research paper',
                'List all documents I have uploaded',
                'Find information about X in my knowledge base'
              ].map((q, i) => (
                <button
                  key={i}
                  onClick={() => setInput(q)}
                  className="text-xs text-slate-400 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 rounded-xl px-3 py-2.5 text-left transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-lg bg-brand-600/20 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4 text-brand-400" />
              </div>
            )}
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-brand-600 text-white rounded-br-md'
                  : 'bg-slate-800/80 text-slate-200 border border-slate-700/50 rounded-bl-md'
              }`}
            >
              {msg.role === 'assistant' ? (
                <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}

              {/* Sources */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-700/50">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">
                    Sources ({msg.sources.length})
                  </p>
                  <div className="space-y-1.5">
                    {msg.sources.map((s, i) => (
                      <div
                        key={i}
                        className="text-xs bg-slate-900/60 rounded-lg px-2.5 py-1.5 border border-slate-700/40"
                      >
                        <span className="font-medium text-brand-400">{s.title}</span>
                        <span className="text-slate-500 ml-2">
                          {(s.score * 100).toFixed(0)}% match
                        </span>
                        <p className="text-slate-500 mt-0.5 line-clamp-2">{s.chunkText}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tool calls (agent) */}
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-700/50">
                  <p className="text-[10px] uppercase tracking-wider text-violet-400 mb-1.5">
                    Agent used {msg.toolCalls.length} tool(s)
                  </p>
                  {msg.toolCalls.map((t, i) => (
                    <div key={i} className="text-xs text-slate-500">
                      → {t.tool}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-4 h-4 text-slate-300" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-brand-400" />
            </div>
            <div className="bg-slate-800/80 border border-slate-700/50 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              {mode === 'agent' ? 'Agent is thinking…' : 'Searching knowledge base…'}
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-950/30 border border-red-900/40 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/40">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={
              mode === 'agent'
                ? 'Ask the agent anything about your knowledge base…'
                : 'Ask a question about your documents…'
            }
            rows={1}
            className="input resize-none min-h-[44px] max-h-32 py-3"
            style={{ height: 'auto' }}
            onInput={e => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
            }}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="btn-primary px-4 shrink-0"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
