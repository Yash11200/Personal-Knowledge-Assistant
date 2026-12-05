import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
  X
} from 'lucide-react';
import {
  getDocuments,
  uploadDocument,
  addTextDocument,
  deleteDocument,
  reprocessDocument
} from '../services/api';

export default function DocumentsPanel({ onUpload, refreshKey }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showTextModal, setShowTextModal] = useState(false);
  const [textTitle, setTextTitle] = useState('');
  const [textContent, setTextContent] = useState('');
  const [error, setError] = useState(null);
  const fileRef = useRef(null);

  const load = async () => {
    try {
      const { data } = await getDocuments();
      setDocs(data.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000); // poll for processing status
    return () => clearInterval(interval);
  }, [refreshKey]);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('title', file.name);
      await uploadDocument(form);
      await load();
      onUpload?.();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddText = async () => {
    if (!textTitle.trim() || !textContent.trim()) return;
    setUploading(true);
    setError(null);
    try {
      await addTextDocument({ title: textTitle, content: textContent });
      setShowTextModal(false);
      setTextTitle('');
      setTextContent('');
      await load();
      onUpload?.();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this document and its embeddings?')) return;
    try {
      await deleteDocument(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReprocess = async (id) => {
    try {
      await reprocessDocument(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const statusIcon = (status) => {
    switch (status) {
      case 'ready':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'processing':
      case 'pending':
        return <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/30">
        <div>
          <h2 className="font-semibold text-slate-100">Knowledge Base</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload PDFs, TXT, MD or DOCX files. They will be chunked and embedded automatically.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTextModal(true)}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Text
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="btn-primary text-sm flex items-center gap-1.5"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Upload File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.md,.docx,.markdown"
            className="hidden"
            onChange={handleFile}
          />
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 flex items-center gap-2 text-red-400 text-sm bg-red-950/30 border border-red-900/40 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Loading documents…
          </div>
        ) : docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <FileText className="w-12 h-12 text-slate-700 mb-3" />
            <p className="text-slate-400 font-medium">No documents yet</p>
            <p className="text-slate-600 text-sm mt-1">
              Upload a file or paste text to start building your knowledge base
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {docs.map(doc => (
              <div
                key={doc._id}
                className="card p-4 flex items-start gap-4 hover:border-slate-700 transition"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-brand-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-slate-200 truncate">{doc.title}</h3>
                    {statusIcon(doc.status)}
                    <span className="text-xs text-slate-500 capitalize">{doc.status}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                    <span>{doc.sourceType?.toUpperCase()}</span>
                    <span>{formatSize(doc.size)}</span>
                    <span>{doc.chunks?.length || 0} chunks</span>
                    <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                  </div>
                  {doc.errorMessage && (
                    <p className="text-xs text-red-400 mt-1">{doc.errorMessage}</p>
                  )}
                  {doc.tags?.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {doc.tags.map(t => (
                        <span
                          key={t}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  {(doc.status === 'error' || doc.status === 'ready') && (
                    <button
                      onClick={() => handleReprocess(doc._id)}
                      className="p-2 text-slate-500 hover:text-brand-400 hover:bg-slate-800 rounded-lg transition"
                      title="Reprocess"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(doc._id)}
                    className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Text Modal */}
      {showTextModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">Add Text Document</h3>
              <button onClick={() => setShowTextModal(false)} className="text-slate-500 hover:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              className="input"
              placeholder="Document title"
              value={textTitle}
              onChange={e => setTextTitle(e.target.value)}
            />
            <textarea
              className="input min-h-[200px] resize-y"
              placeholder="Paste your text content here…"
              value={textContent}
              onChange={e => setTextContent(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowTextModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={handleAddText}
                disabled={uploading || !textTitle.trim() || !textContent.trim()}
                className="btn-primary"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add & Process'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
