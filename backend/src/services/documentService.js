const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const Document = require('../models/Document');
const { chunkText } = require('../utils/chunker');
const { generateEmbedding, generateEmbeddings } = require('./ollamaService');

const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE) || 800;
const CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP) || 150;

async function extractText(filePath, mimeType, originalName) {
  const ext = path.extname(originalName || filePath).toLowerCase();

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    const buffer = await fs.readFile(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  }

  if (ext === '.docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  // txt, md, etc.
  return await fs.readFile(filePath, 'utf-8');
}

async function processDocument(docId) {
  const doc = await Document.findById(docId);
  if (!doc) throw new Error('Document not found');

  try {
    doc.status = 'processing';
    await doc.save();

    let text = doc.content;
    if (!text && doc.filename) {
      const filePath = path.join(process.env.UPLOAD_DIR || './uploads', doc.filename);
      text = await extractText(filePath, doc.mimeType, doc.originalName);
      doc.content = text.slice(0, 50000); // store preview
    }

    if (!text || text.trim().length < 10) {
      throw new Error('No extractable text found in document');
    }

    const chunks = chunkText(text, CHUNK_SIZE, CHUNK_OVERLAP);
    console.log(`📄 Document "${doc.title}": ${chunks.length} chunks`);

    // Generate embeddings in batches to avoid overload
    const batchSize = 5;
    const embeddedChunks = [];

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const embeddings = await generateEmbeddings(batch);

      for (let j = 0; j < batch.length; j++) {
        embeddedChunks.push({
          text: batch[j],
          embedding: embeddings[j],
          chunkIndex: i + j
        });
      }
      console.log(`  ✓ Embedded chunks ${i + 1}-${Math.min(i + batchSize, chunks.length)}`);
    }

    doc.chunks = embeddedChunks;
    doc.status = 'ready';
    doc.errorMessage = undefined;
    await doc.save();

    return doc;
  } catch (err) {
    doc.status = 'error';
    doc.errorMessage = err.message;
    await doc.save();
    throw err;
  }
}

async function createFromUpload(file, title, tags = []) {
  const doc = new Document({
    title: title || file.originalname,
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    sourceType: getSourceType(file.originalname, file.mimetype),
    tags,
    status: 'pending'
  });

  await doc.save();

  // Process async (don't block response)
  processDocument(doc._id).catch(err => {
    console.error(`Failed to process document ${doc._id}:`, err.message);
  });

  return doc;
}

async function createFromText(title, content, tags = []) {
  const doc = new Document({
    title,
    filename: `manual-${Date.now()}.txt`,
    originalName: `${title}.txt`,
    mimeType: 'text/plain',
    size: Buffer.byteLength(content, 'utf8'),
    sourceType: 'manual',
    content,
    tags,
    status: 'pending'
  });

  await doc.save();
  processDocument(doc._id).catch(err => {
    console.error(`Failed to process document ${doc._id}:`, err.message);
  });

  return doc;
}

function getSourceType(name, mime) {
  const ext = path.extname(name || '').toLowerCase();
  if (ext === '.pdf' || mime === 'application/pdf') return 'pdf';
  if (ext === '.docx') return 'docx';
  if (ext === '.md') return 'md';
  return 'txt';
}

async function getAllReadyDocuments() {
  return Document.find({ status: 'ready' }).select('-chunks.embedding');
}

async function getDocumentWithEmbeddings(id) {
  return Document.findById(id);
}

module.exports = {
  processDocument,
  createFromUpload,
  createFromText,
  getAllReadyDocuments,
  getDocumentWithEmbeddings,
  extractText
};
