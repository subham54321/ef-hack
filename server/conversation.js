const express = require('express');
const { handleTurn } = require('./engine');

const router = express.Router();

router.post('/turn', (req, res) => {
  const { sessionId, userMessage, state } = req.body;
  if (!userMessage) {
    return res.status(400).json({ error: 'userMessage required' });
  }
  const result = handleTurn(sessionId || null, userMessage.trim(), state || null);
  res.json(result);
});

router.post('/start', (req, res) => {
  const result = handleTurn(null, null, null);
  res.json(result);
});

module.exports = { conversationRouter: router };
