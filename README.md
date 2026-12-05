# 🧠 Personal Knowledge Assistant

**Lightweight RAG / Agent System** built with the **MERN stack** and **Ollama** as the local AI backbone.

A fully local, privacy-first personal knowledge assistant that lets you upload documents, automatically embed them, and chat with your own knowledge base using Retrieval-Augmented Generation (RAG) or a simple tool-using agent.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![Ollama](https://img.shields.io/badge/Ollama-local%20LLM-purple)
![Stack](https://img.shields.io/badge/stack-MERN-orange)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Document Ingestion** | Upload PDF, TXT, Markdown, or DOCX files |
| **Smart Chunking** | Recursive character splitter with overlap |
| **Local Embeddings** | `nomic-embed-text` via Ollama (no cloud API keys) |
| **RAG Chat** | Answers grounded in your documents with source citations |
| **Agent Mode** | Lightweight agent that can search, list docs, and reason |
| **Conversation History** | Persistent chat threads stored in MongoDB |
| **Modern UI** | Dark-themed React + Tailwind frontend |
| **Health Dashboard** | Live status of MongoDB + Ollama + available models |
| **Zero Cloud Dependency** | Everything runs on your machine |

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│  React Frontend │────▶│  Express API Server  │────▶│    MongoDB      │
│  (Vite + TW)    │     │  • Document service  │     │  Documents      │
│                 │     │  • RAG service       │     │  Chunks + Embs  │
│                 │     │  • Agent service     │     │  Conversations  │
└─────────────────┘     └──────────┬───────────┘     └─────────────────┘
                                   │
                                   ▼
                        ┌──────────────────────┐
                        │       Ollama         │
                        │  • nomic-embed-text  │
                        │  • llama3.2 (or any) │
                        └──────────────────────┘
```

**RAG Pipeline**
1. Upload → extract text → chunk → embed → store in MongoDB
2. Query → embed query → cosine similarity top-k → build context → LLM generate

**Agent Tools**
- `search_knowledge_base(query)`
- `list_documents()`
- `get_document_info(id)`

---

## 📋 Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (local or Docker)
- **Ollama** installed and running ([ollama.com](https://ollama.com))

### Pull required models

```bash
ollama pull nomic-embed-text
ollama pull llama3.2
# or any other chat model you prefer (mistral, phi3, gemma2, etc.)
```

---

## 🚀 Quick Start

### 1. Clone & install

```bash
git clone <your-repo-url>
cd personal-knowledge-assistant

# Backend
cd backend
cp .env.example .env
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Start MongoDB (Docker example)

```bash
# From project root
docker compose up -d mongodb
```

Or use a local MongoDB instance.

### 3. Start Ollama

```bash
ollama serve
# In another terminal make sure models are available:
ollama list
```

### 4. Run the app

```bash
# Terminal 1 – Backend
cd backend
npm run dev
# → http://localhost:5000

# Terminal 2 – Frontend
cd frontend
npm run dev
# → http://localhost:3000
```

Open **http://localhost:3000** and start uploading documents!

### 5. (Optional) Seed sample data

```bash
cd backend
npm run seed
```

---

## ⚙️ Configuration

Edit `backend/.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://localhost:27017/personal-knowledge-assistant` | Mongo connection |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama endpoint |
| `EMBEDDING_MODEL` | `nomic-embed-text` | Embedding model name |
| `CHAT_MODEL` | `llama3.2` | Chat / generation model |
| `CHUNK_SIZE` | `800` | Characters per chunk |
| `CHUNK_OVERLAP` | `150` | Overlap between chunks |
| `TOP_K` | `5` | Number of chunks retrieved |
| `MAX_FILE_SIZE_MB` | `10` | Upload size limit |

---

## 📡 API Overview

### Health
```
GET /api/health
```

### Documents
```
GET    /api/documents
POST   /api/documents/upload      (multipart: file, title?, tags?)
POST   /api/documents/text        { title, content, tags? }
GET    /api/documents/:id
POST   /api/documents/:id/reprocess
DELETE /api/documents/:id
```

### Chat (RAG)
```
GET    /api/chat/conversations
POST   /api/chat/conversations
GET    /api/chat/conversations/:id
POST   /api/chat/conversations/:id/message   { message }
POST   /api/chat/query                       { query }   # one-shot
DELETE /api/chat/conversations/:id
```

### Agent
```
POST   /api/agent/query   { query, conversationId? }
```

---

## 🖼️ Screenshots (conceptual)

- **Chat / RAG Mode** – Ask questions, see source citations with similarity scores
- **Agent Mode** – Multi-step tool use (search → list → answer)
- **Documents Panel** – Upload, monitor processing status, reprocess or delete

---

## 🛠️ Project Structure

```
personal-knowledge-assistant/
├── backend/
│   ├── src/
│   │   ├── models/          # Document, Conversation
│   │   ├── routes/          # health, documents, chat, agent
│   │   ├── services/        # ollama, document, rag, agent
│   │   ├── utils/           # db, chunker, vector, seed
│   │   └── server.js
│   ├── uploads/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Header, Sidebar, ChatPanel, DocumentsPanel
│   │   ├── services/api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 🔧 Development Tips

- **Change chat model**: set `CHAT_MODEL=mistral` (or any model you have pulled) and restart the backend.
- **Larger context**: increase `num_ctx` in `ollamaService.js` if your model supports it.
- **Better retrieval**: experiment with `CHUNK_SIZE` / `CHUNK_OVERLAP` and the similarity threshold in `ragService.js`.
- **Production**: put Nginx/Caddy in front, enable HTTPS, and consider a proper vector database (Qdrant, Chroma, pgvector) for larger collections.

---

## 🗺️ Roadmap / Ideas

- [ ] Streaming responses from Ollama
- [ ] Hybrid search (keyword + vector)
- [ ] User authentication
- [ ] Folder / collection support
- [ ] Export chat as Markdown
- [ ] Integration with Qdrant or Chroma for larger scale
- [ ] Multi-modal (image) support via LLaVA

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing`)
3. Commit (`git commit -m 'Add amazing feature'`)
4. Push and open a PR

---

## 📄 License

MIT © 2024–2025

---

## 🙏 Acknowledgments

- [Ollama](https://ollama.com) – local LLM runtime
- [nomic-embed-text](https://ollama.com/library/nomic-embed-text) – excellent open embedding model
- Meta Llama, Mistral, and the open-source community

---

**Built with ❤️ for private, local AI.**

> *Your documents never leave your machine.*
