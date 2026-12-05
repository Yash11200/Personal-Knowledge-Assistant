const express = require('express');
const Conversation = require('../models/Conversation');
const { answerWithRAG } = require('../services/ragService');

const router = express.Router();

// List conversations
router.get('/conversations', async (req, res) => {
  try {
    const convos = await Conversation.find()
      .select('title mode createdAt updatedAt messages')
      .sort({ updatedAt: -1 })
      .lean();

    const summary = convos.map(c => ({
      id: c._id,
      title: c.title,
      mode: c.mode,
      messageCount: c.messages?.length || 0,
      lastMessage: c.messages?.slice(-1)[0]?.content?.slice(0, 100) || '',
      updatedAt: c.updatedAt
    }));

    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single conversation
router.get('/conversations/:id', async (req, res) => {
  try {
    const convo = await Conversation.findById(req.params.id);
    if (!convo) return res.status(404).json({ success: false, error: 'Conversation not found' });
    res.json({ success: true, data: convo });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create new conversation
router.post('/conversations', async (req, res) => {
  try {
    const { title, mode } = req.body;
    const convo = new Conversation({
      title: title || 'New Conversation',
      mode: mode || 'rag'
    });
    await convo.save();
    res.status(201).json({ success: true, data: convo });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Send message (RAG mode)
router.post('/conversations/:id/message', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    let convo = await Conversation.findById(req.params.id);
    if (!convo) {
      // Auto-create if not found
      convo = new Conversation({ title: message.slice(0, 50), mode: 'rag' });
    }

    // Add user message
    convo.messages.push({ role: 'user', content: message });

    // Get RAG answer
    const history = convo.messages.slice(0, -1).map(m => ({
      role: m.role,
      content: m.content
    }));

    const { answer, sources, retrievedCount } = await answerWithRAG(message, history);

    // Add assistant message
    convo.messages.push({
      role: 'assistant',
      content: answer,
      sources
    });

    // Auto-title if first exchange
    if (convo.messages.length <= 2 && convo.title === 'New Conversation') {
      convo.title = message.slice(0, 60) + (message.length > 60 ? '...' : '');
    }

    await convo.save();

    res.json({
      success: true,
      data: {
        conversationId: convo._id,
        answer,
        sources,
        retrievedCount,
        message: convo.messages[convo.messages.length - 1]
      }
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Quick RAG query without saving conversation
router.post('/query', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'query is required' });
    }

    const result = await answerWithRAG(query);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete conversation
router.delete('/conversations/:id', async (req, res) => {
  try {
    await Conversation.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Conversation deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
