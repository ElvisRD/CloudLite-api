const express = require('express');
const app = express();

app.get('/', (req, res) => {
  res.send('¡Hola Mundo!');
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    env: process.env.STAGE || process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

module.exports = app;