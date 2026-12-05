const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: { type: String, required: true },
  sources: [{
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
    title: String,
    chunkText: String,
    score: Number
  }],
  timestamp: { type: Date, default: Date.now }
});

const ConversationSchema = new mongoose.Schema({
  title: { type: String, default: 'New Conversation' },
  messages: [MessageSchema],
  mode: {
    type: String,
    enum: ['rag', 'agent', 'chat'],
    default: 'rag'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Conversation', ConversationSchema);
