const mongoose = require('mongoose');

const ChunkSchema = new mongoose.Schema({
  text: { type: String, required: true },
  embedding: { type: [Number], default: [] },
  chunkIndex: { type: Number, default: 0 },
  metadata: {
    page: Number,
    startChar: Number,
    endChar: Number
  }
}, { _id: true });

const DocumentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  filename: { type: String, required: true },
  originalName: { type: String },
  mimeType: { type: String },
  size: { type: Number },
  sourceType: {
    type: String,
    enum: ['pdf', 'txt', 'md', 'docx', 'manual'],
    default: 'txt'
  },
  content: { type: String }, // full text (optional for large files)
  chunks: [ChunkSchema],
  status: {
    type: String,
    enum: ['pending', 'processing', 'ready', 'error'],
    default: 'pending'
  },
  errorMessage: String,
  tags: [String],
  metadata: {
    type: Map,
    of: String
  }
}, {
  timestamps: true
});

// Index for faster queries
DocumentSchema.index({ status: 1 });
DocumentSchema.index({ title: 'text', 'chunks.text': 'text' });

module.exports = mongoose.model('Document', DocumentSchema);
