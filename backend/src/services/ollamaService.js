const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'nomic-embed-text';
const CHAT_MODEL = process.env.CHAT_MODEL || 'llama3.2';

async function checkOllama() {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`);
    if (!res.ok) throw new Error('Ollama not reachable');
    const data = await res.json();
    return {
      ok: true,
      models: data.models?.map(m => m.name) || []
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function generateEmbedding(text) {
  const res = await fetch(`${OLLAMA_BASE}/api/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      prompt: text
    })
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Embedding failed: ${err}`);
  }

  const data = await res.json();
  return data.embedding;
}

async function generateEmbeddings(texts) {
  const results = [];
  for (const text of texts) {
    const emb = await generateEmbedding(text);
    results.push(emb);
  }
  return results;
}

async function chat(messages, options = {}) {
  const {
    model = CHAT_MODEL,
    stream = false,
    temperature = 0.3,
    system
  } = options;

  const payload = {
    model,
    messages: system
      ? [{ role: 'system', content: system }, ...messages]
      : messages,
    stream,
    options: {
      temperature,
      num_ctx: 4096
    }
  };

  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Chat failed: ${err}`);
  }

  if (stream) {
    return res; // caller handles stream
  }

  const data = await res.json();
  return data.message?.content || '';
}

async function generate(prompt, options = {}) {
  const {
    model = CHAT_MODEL,
    temperature = 0.3
  } = options;

  const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      options: { temperature }
    })
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Generate failed: ${err}`);
  }

  const data = await res.json();
  return data.response || '';
}

module.exports = {
  checkOllama,
  generateEmbedding,
  generateEmbeddings,
  chat,
  generate,
  EMBEDDING_MODEL,
  CHAT_MODEL,
  OLLAMA_BASE
};
