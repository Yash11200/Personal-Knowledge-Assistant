import React from 'react';
import { Brain, Circle } from 'lucide-react';

export default function Header({ health }) {
  const statusColor =
    health?.status === 'healthy'
      ? 'text-emerald-400'
      : health?.status === 'degraded'
      ? 'text-amber-400'
      : 'text-red-400';

  return (
    <header className="h-14 border-b border-slate-800 bg-slate-900/60 backdrop-blur flex items-center justify-between px-5 shrink-0">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-900/40">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-semibold text-slate-100 leading-tight">Personal Knowledge Assistant</h1>
          <p className="text-xs text-slate-500">Lightweight RAG + Agent · Powered by Ollama</p>
        </div>
      </div>

      <div className="flex items-center gap-4 text-sm">
        <div className={`flex items-center gap-1.5 ${statusColor}`}>
          <Circle className="w-2.5 h-2.5 fill-current" />
          <span className="capitalize">{health?.status || 'checking...'}</span>
        </div>
        {health?.services?.models?.length > 0 && (
          <span className="text-slate-500 hidden sm:inline">
            Models: {health.services.models.slice(0, 3).join(', ')}
            {health.services.models.length > 3 ? '…' : ''}
          </span>
        )}
      </div>
    </header>
  );
}
