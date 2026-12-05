const Document = require('../models/Document');
const { generateEmbedding, chat } = require('./ollamaService');
const { topKSimilar } = require('../utils/vector');

const TOP_K = parseInt(process.env.TOP_K) || 5;

const SYSTEM_PROMPT = `You are a helpful Personal Knowledge Assistant. You answer questions based ONLY on the provided context from the user's documents.

Rules:
- Use the context to answer accurately and cite which document the information comes from when possible.
- If the context does not contain enough information to answer, say so clearly and do not invent facts.
- Be concise but complete.
- Format answers with markdown when helpful (lists, bold, code blocks).
- Never claim knowledge outside the given context.`;

async function retrieveRelevantChunks(query, topK = TOP_K) {
  const queryEmbedding = await generateEmbedding(query);

  // Fetch all ready documents with embeddings
  const docs = await Document.find({ status: 'ready' }).lean();

  const allChunks = [];
  for (const doc of docs) {
    for (const chunk of doc.chunks || []) {
      if (chunk.embedding && chunk.embedding.length > 0) {
        allChunks.push({
          documentId: doc._id,
          title: doc.title,
          text: chunk.text,
          embedding: chunk.embedding,
          chunkIndex: chunk.chunkIndex
        });
      }
    }
  }

  if (allChunks.length === 0) {
    return [];
  }

  const scored = topKSimilar(queryEmbedding, allChunks, topK);
  return scored.filter(c => c.score > 0.25); // similarity threshold
}

async function answerWithRAG(query, conversationHistory = []) {
  const relevant = await retrieveRelevantChunks(query);

  let contextBlock = '';
  const sources = [];

  if (relevant.length > 0) {
    contextBlock = relevant
      .map((c, i) => `[Source ${i + 1}: "${c.title}" (score: ${c.score.toFixed(3)})]\n${c.text}`)
      .join('\n\n---\n\n');

    relevant.forEach(c => {
      sources.push({
        documentId: c.documentId,
        title: c.title,
        chunkText: c.text.slice(0, 300) + (c.text.length > 300 ? '...' : ''),
        score: c.score
      });
    });
  } else {
    contextBlock = 'No relevant documents found in the knowledge base.';
  }

  const messages = [
    ...conversationHistory.slice(-6).map(m => ({
      role: m.role,
      content: m.content
    })),
    {
      role: 'user',
      content: `Context from knowledge base:\n\n${contextBlock}\n\n---\n\nUser question: ${query}`
    }
  ];

  const answer = await chat(messages, {
    system: SYSTEM_PROMPT,
    temperature: 0.2
  });

  return {
    answer,
    sources,
    retrievedCount: relevant.length
  };
}

module.exports = {
  retrieveRelevantChunks,
  answerWithRAG
};
