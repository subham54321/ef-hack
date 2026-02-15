const { saveLead } = require('./store');

const STATES = {
  GREETING: 'greeting',
  INTENT: 'intent',
  VEHICLE_INTEREST: 'vehicle_interest',
  BUDGET: 'budget',
  TIMELINE: 'timeline',
  NAME: 'name',
  PHONE: 'phone',
  EMAIL: 'email',
  CALLBACK_TIME: 'callback_time',
  CONFIRM: 'confirm',
  END: 'end'
};

const INTENTS = {
  NEW_CAR: 'new_car',
  USED_CAR: 'used_car',
  SERVICE: 'service',
  TEST_DRIVE: 'test_drive',
  PARTS: 'parts',
  GENERAL: 'general'
};

const PROMPTS = {
  greeting: "Hi, thanks for calling. I'm your virtual assistant. Are you looking for a new car, a used car, service and repairs, or something else?",
  intent_new: "Great, we have a wide range of new vehicles. Which brand or model are you interested in?",
  intent_used: "We have quality pre-owned vehicles. What type of vehicle or budget do you have in mind?",
  intent_service: "I can help with service and repairs. Is it a general service, or do you have a specific issue?",
  intent_test_drive: "I'd be happy to schedule a test drive. Which model are you interested in?",
  intent_parts: "I can help with parts and accessories. What do you need?",
  intent_general: "How can I help you today?",
  vehicle_interest_done: "Got it. What's your approximate budget for this purchase?",
  budget_done: "Understood. When are you looking to buy or visit, in the next few days or few weeks?",
  timeline_done: "Perfect. May I have your name so we can follow up?",
  name_done: "Thanks. What's the best phone number to reach you?",
  phone_done: "And your email address for confirmation?",
  email_done: "When would be the best time for us to call you back?",
  callback_done: "I've noted everything. A team member will call you soon. Is there anything else?",
  confirm_yes: "Thank you. You're all set. Have a great day!",
  confirm_no: "Is there anything else I can help with?",
  fallback: "I didn't quite get that. Could you repeat or say it in another way?",
  invalid_phone: "Please share a valid 10-digit phone number.",
  invalid_email: "Please share a valid email address."
};

function normalizeIntent(text) {
  const t = text.toLowerCase().trim();
  if (/\bnew\b|\bbuy\b.*\bcar\b|\bvehicle\b|\bmodel\b/.test(t) && !/\bused\b|\bsecond\b|\bpre.?owned\b/.test(t)) return INTENTS.NEW_CAR;
  if (/\bused\b|\bsecond\s*hand\b|pre.?owned|pre.?owned|\bold\s*car\b/.test(t)) return INTENTS.USED_CAR;
  if (/\bservice\b|\brepair\b|\bmaintenance\b|\bfix\b/.test(t)) return INTENTS.SERVICE;
  if (/\btest\s*drive\b|\bdrive\s*test\b|\btd\b/.test(t)) return INTENTS.TEST_DRIVE;
  if (/\bparts\b|\baccessor/.test(t)) return INTENTS.PARTS;
  return INTENTS.GENERAL;
}

function extractPhone(text) {
  const digits = (text || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return null;
}

function extractEmail(text) {
  const match = (text || '').match(/[\w.+%-]+@[\w.-]+\.[A-Za-z]{2,}/);
  return match ? match[0] : null;
}

function extractName(text) {
  const t = (text || '').trim();
  if (t.length >= 2 && t.length <= 60) return t;
  return null;
}

function getNextState(state, intent, userMessage) {
  const s = state || { step: STATES.GREETING, intent: null, slots: {} };

  if (s.step === STATES.GREETING) {
    if (!userMessage || !userMessage.trim()) return s;
    const intentDetected = normalizeIntent(userMessage);
    return {
      step: STATES.INTENT,
      intent: intentDetected,
      slots: { ...s.slots, rawInterest: userMessage }
    };
  }

  if (s.step === STATES.INTENT) {
    return { step: STATES.VEHICLE_INTEREST, intent: s.intent, slots: { ...s.slots, vehicleInterest: userMessage } };
  }

  if (s.step === STATES.VEHICLE_INTEREST) {
    return { step: STATES.BUDGET, intent: s.intent, slots: { ...s.slots, budget: userMessage } };
  }

  if (s.step === STATES.BUDGET) {
    return { step: STATES.TIMELINE, intent: s.intent, slots: { ...s.slots, timeline: userMessage } };
  }

  if (s.step === STATES.TIMELINE) {
    return { step: STATES.NAME, intent: s.intent, slots: { ...s.slots } };
  }

  if (s.step === STATES.NAME) {
    const name = extractName(userMessage) || userMessage;
    return { step: STATES.PHONE, intent: s.intent, slots: { ...s.slots, name } };
  }

  if (s.step === STATES.PHONE) {
    const phone = extractPhone(userMessage);
    if (!phone) return { ...s, invalidPhone: true };
    return { step: STATES.EMAIL, intent: s.intent, slots: { ...s.slots, phone }, invalidPhone: false };
  }

  if (s.step === STATES.EMAIL) {
    const email = extractEmail(userMessage) || userMessage;
    return { step: STATES.CALLBACK_TIME, intent: s.intent, slots: { ...s.slots, email } };
  }

  if (s.step === STATES.CALLBACK_TIME) {
    return { step: STATES.CONFIRM, intent: s.intent, slots: { ...s.slots, callbackTime: userMessage } };
  }

  if (s.step === STATES.CONFIRM) {
    const done = /yes|ok|sure|no\s*(more|thanks)|nothing\s*else|that'?s\s*all/i.test(userMessage || '');
    return { step: done ? STATES.END : STATES.GREETING, intent: s.intent, slots: s.slots };
  }

  return s;
}

function getReply(state, userMessage, previousState) {
  const s = state || {};
  const prev = previousState || {};

  if (s.invalidPhone) return PROMPTS.invalid_phone;
  if (s.step === STATES.GREETING && (!userMessage || !userMessage.trim())) return PROMPTS.greeting;

  if (prev.step === STATES.GREETING) {
    const intent = s.intent;
    if (intent === INTENTS.NEW_CAR) return PROMPTS.intent_new;
    if (intent === INTENTS.USED_CAR) return PROMPTS.intent_used;
    if (intent === INTENTS.SERVICE) return PROMPTS.intent_service;
    if (intent === INTENTS.TEST_DRIVE) return PROMPTS.intent_test_drive;
    if (intent === INTENTS.PARTS) return PROMPTS.intent_parts;
    return PROMPTS.intent_general;
  }

  if (prev.step === STATES.INTENT) return PROMPTS.vehicle_interest_done;
  if (prev.step === STATES.VEHICLE_INTEREST) return PROMPTS.budget_done;
  if (prev.step === STATES.BUDGET) return PROMPTS.timeline_done;
  if (prev.step === STATES.TIMELINE) return PROMPTS.name_done;
  if (prev.step === STATES.NAME) return PROMPTS.phone_done;
  if (prev.step === STATES.PHONE) return PROMPTS.email_done;
  if (prev.step === STATES.EMAIL) return PROMPTS.callback_done;
  if (prev.step === STATES.CALLBACK_TIME) return PROMPTS.confirm_yes;
  if (prev.step === STATES.CONFIRM && s.step === STATES.END) return PROMPTS.confirm_yes;
  if (prev.step === STATES.CONFIRM) return PROMPTS.confirm_no;

  return PROMPTS.fallback;
}

function handleTurn(sessionId, userMessage, state) {
  const previousState = state || null;
  const newState = getNextState(previousState, null, userMessage);
  const reply = getReply(newState, userMessage, previousState);

  if (newState.step === STATES.CONFIRM && newState.slots?.phone) {
    saveLead({
      intent: newState.intent,
      ...newState.slots,
      sessionId: sessionId || undefined
    }).catch(() => {});
  }

  return {
    reply,
    state: newState,
    done: newState.step === STATES.END,
    leadCaptured: newState.step === STATES.CONFIRM || newState.step === STATES.END
  };
}

module.exports = { handleTurn, STATES, INTENTS, PROMPTS };
