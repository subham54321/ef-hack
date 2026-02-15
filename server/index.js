require('dotenv').config();
const http = require('http');
const express = require('express');
const path = require('path');
const cors = require('cors');
const { conversationRouter } = require('./conversation');
const { leadsRouter } = require('./leads');
const { twilioVoiceRouter } = require('./twilio');
const { attachVoiceStream } = require('./voiceStream');
const configRouter = require('./config');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/conversation', conversationRouter);
app.use('/api/leads', leadsRouter);
app.use(configRouter);
app.use(twilioVoiceRouter());

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const server = http.createServer(app);
attachVoiceStream(server, '/voice-stream');

server.listen(PORT, () => {
  console.log(`Dealership Voice Agent running at http://localhost:${PORT}`);
  if (process.env.BASE_URL) console.log(`Twilio voice: set your number's Voice URL to ${process.env.BASE_URL}/voice/incoming`);
});
