/**
 * Optional seed script – creates a sample document
 * Usage: node src/utils/seed.js
 */
require('dotenv').config();
const connectDB = require('./db');
const documentService = require('../services/documentService');

const sampleText = `
# Personal Knowledge Assistant – Sample Notes

## Introduction
This is a sample document to demonstrate the Lightweight RAG / Agent System.

## Key Features
- Document upload and automatic chunking
- Local embeddings via Ollama (nomic-embed-text)
- Retrieval-Augmented Generation with Llama 3.2
- Simple tool-using agent
- Beautiful dark-themed React frontend

## How RAG Works
1. Documents are split into overlapping chunks
2. Each chunk is converted into a vector embedding
3. When you ask a question, the query is also embedded
4. Cosine similarity finds the most relevant chunks
5. Those chunks are passed as context to the LLM

## Tips
- Keep documents focused for better retrieval
- Use clear titles and tags
- Reprocess documents if you change the embedding model
`;

async function seed() {
  await connectDB();
  console.log('Seeding sample document...');
  const doc = await documentService.createFromText(
    'Sample Knowledge Base Notes',
    sampleText,
    ['sample', 'demo']
  );
  console.log('Created document:', doc._id);
  console.log('Processing in background – check status via API or UI.');
  // Give it a moment then exit
  setTimeout(() => process.exit(0), 2000);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
