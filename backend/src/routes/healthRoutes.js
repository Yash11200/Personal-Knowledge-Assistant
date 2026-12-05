const express = require('express');
const router = express.Router();
const { checkOllama } = require('../services/ollamaService');
const mongoose = require('mongoose');

router.get('/', async (req, res) => {
  const ollama = await checkOllama();
  const mongoOk = mongoose.connection.readyState === 1;

  res.json({
    status: ollama.ok && mongoOk ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    services: {
      api: 'ok',
      mongodb: mongoOk ? 'ok' : 'disconnected',
      ollama: ollama.ok ? 'ok' : 'unreachable',
      models: ollama.models || []
    }
  });
});

module.exports = router;
