const express = require('express');
const { runAgent } = require('../services/agentService');
const Conversation = require('../models/Conversation');

const router = express.Router();

// Run agent query
router.post('/query', async (req, res) => {
  try {
    const { query, conversationId } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'query is required' });
    }

    const result = await runAgent(query);

    // Optionally save to conversation
    if (conversationId) {
      const convo = await Conversation.findById(conversationId);
      if (convo) {
        convo.messages.push({ role: 'user', content: query });
        convo.messages.push({
          role: 'assistant',
          content: result.answer
        });
        convo.mode = 'agent';
        await convo.save();
      }
    }

    res.json({
      success: true,
      data: {
        answer: result.answer,
        toolCalls: result.toolCalls,
        steps: result.steps
      }
    });
  } catch (err) {
    console.error('Agent error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
