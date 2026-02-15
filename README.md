# Dealership Voice Agent

AI voice conversational agent for automotive dealerships. Targets the 40–50L monthly sales loss from missed calls and after-hours leads by answering 24/7, qualifying intent, and capturing contact details for follow-up.

## What it does

- **Inbound conversation**: Greets the caller and identifies intent (new car, used car, service, test drive, parts).
- **Lead qualification**: Asks for vehicle interest, budget, and timeline.
- **Contact capture**: Collects name, phone, and email.
- **Callback preference**: Notes when the customer wants to be called back.
- **Lead storage**: Saves every qualified lead to `data/leads.json` and exposes them via API and a simple leads page.

## Quick start

```bash
cd "EF Hack"
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

1. Click **Start conversation**.
2. Reply by voice (Hold to talk in Chrome) or type (e.g. "I'm looking for a new car").
3. Follow the prompts; at the end the lead is saved.
4. View captured leads at [http://localhost:3000/leads.html](http://localhost:3000/leads.html).

## Voice: phone calls (Twilio + Sarvam)

When a **dealer or customer calls your Twilio number**, the call is answered by the same conversation agent using **Sarvam AI** for low-latency, human-like 2-way voice in **native language** (Hindi, English, or other Indian languages).

**Where Sarvam is used**

- **Phone pipeline** (real calls): `server/sarvam.js` and `server/voiceStream.js`
  - **Speech-to-Text (Saaras v3)**: Caller’s speech is transcribed in the same language.
  - **Text-to-Speech (Bulbul v3)**: Agent replies are spoken in a natural voice (e.g. Hindi or English).

**Setup**

1. Copy `.env.example` to `.env` and set:
   - `SARVAM_API_KEY` – from [Sarvam dashboard](https://dashboard.sarvam.ai/)
   - `BASE_URL` – public URL of this app (e.g. from `ngrok http 3000`: `https://xxxx.ngrok.io`)
   - `TWILIO_PHONE_NUMBER` – your Twilio number (e.g. `+1234567890`)

2. In [Twilio Console](https://console.twilio.com/) → Phone Numbers → your number → Voice:
   - **A call comes in**: Webhook, `https://your-BASE_URL/voice/incoming`, HTTP POST (or GET).

3. Dealer page: open [http://localhost:3000/dealer.html](http://localhost:3000/dealer.html) to see the number to call and a short note on where Sarvam is used.

**Flow**

Call → Twilio hits `/voice/incoming` → TwiML connects the call to our WebSocket `/voice-stream` → we buffer audio → Sarvam STT → conversation engine → Sarvam TTS → audio sent back to the call.

## Voice (browser)

- **Speech-to-text**: Uses Web Speech API (Chrome/Edge; allow microphone when prompted).
- **Text-to-speech**: Agent replies are spoken via the same API.
- For real phone calls, use the Twilio + Sarvam pipeline above.

## API

- `POST /api/conversation/start` – Start a session; returns greeting and initial state.
- `POST /api/conversation/turn` – Send user message and optional state; returns reply, updated state, and `leadCaptured` when applicable.
- `GET /api/leads` – List captured leads.
- `POST /api/leads` – Create a lead (used internally when the conversation confirms details).

## Project layout

```
EF Hack/
├── server/
│   ├── index.js        # Express + HTTP server, WebSocket attach
│   ├── conversation.js # /api/conversation (web chat)
│   ├── leads.js        # /api/leads
│   ├── engine.js       # Dialog state machine, intents, slot filling
│   ├── store.js        # Save leads to data/leads.json
│   ├── twilio.js       # Twilio voice webhook → TwiML (Connect/Stream)
│   ├── voiceStream.js  # WebSocket: Twilio media ↔ Sarvam STT/TTS
│   ├── sarvam.js       # Sarvam AI: STT (Saaras v3), TTS (Bulbul v3)
│   ├── audioUtils.js   # Mulaw → WAV for Sarvam STT
│   ├── config.js       # GET /api/config (phone number for dealer UI)
│   └── ...
├── public/
│   ├── index.html      # Web voice/chat UI
│   ├── dealer.html     # Dealer: call number + where Sarvam is used
│   ├── leads.html      # View captured leads
│   ├── styles.css, app.js, voice.js
├── voice-agent/        # Optional: LiveKit + Sarvam (browser/room voice)
├── .env                # SARVAM_API_KEY, BASE_URL, TWILIO_PHONE_NUMBER
├── package.json
└── README.md
```

## Next steps for production

- Add your Twilio number and set the Voice webhook to this app’s `/voice/incoming` (see Setup above).
- Add CRM/webhook in `server/store.js` to push leads to your dealer management system.
- Optionally use an LLM for more flexible replies while keeping the same intents and slot structure.
