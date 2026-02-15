(function () {
  const messagesEl = document.getElementById('messages');
  const chatPanel = document.getElementById('chatPanel');
  const textInput = document.getElementById('textInput');
  const voiceBtn = document.getElementById('voiceBtn');
  const sendBtn = document.getElementById('sendBtn');
  const startBtn = document.getElementById('startBtn');
  const hint = document.getElementById('hint');
  const avatar = document.getElementById('avatar');
  const pulse = document.getElementById('pulse');

  let conversationState = null;
  let sessionId = 'session-' + Date.now();
  let recognizer = null;
  let isListening = false;

  const API_BASE = '';

  function addMessage(text, isUser) {
    const div = document.createElement('div');
    div.className = 'msg ' + (isUser ? 'user' : 'agent');
    div.textContent = text;
    const time = document.createElement('div');
    time.className = 'time';
    time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    div.appendChild(time);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function setAvatarSpeaking(speaking) {
    avatar.classList.toggle('speaking', speaking);
    pulse.style.opacity = speaking ? 1 : 0;
  }

  function setAvatarListening(listening) {
    avatar.classList.toggle('listening', listening);
  }

  function speakReply(reply, then) {
    if (typeof VoiceAgent !== 'undefined' && VoiceAgent.speak) {
      setAvatarSpeaking(true);
      VoiceAgent.speak(reply, function () {
        setAvatarSpeaking(false);
        if (then) then();
      });
    } else if (then) then();
  }

  function sendToBackend(userMessage, isStart) {
    const url = API_BASE + '/api/conversation/' + (isStart ? 'start' : 'turn');
    const body = isStart ? {} : { sessionId, userMessage, state: conversationState };

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        conversationState = data.state;
        if (data.reply) {
          addMessage(data.reply, false);
          speakReply(data.reply);
        }
        return data;
      });
  }

  function startConversation() {
    startBtn.style.display = 'none';
    hint.style.display = 'none';
    chatPanel.classList.add('visible');
    textInput.focus();
    sendToBackend(null, true);
  }

  function submitUserMessage(msg) {
    const text = (msg || textInput.value || '').trim();
    if (!text) return;
    textInput.value = '';
    addMessage(text, true);
    sendToBackend(text, false);
  }

  function setupVoice() {
    if (typeof VoiceAgent === 'undefined' || !VoiceAgent.createRecognizer) return;

    voiceBtn.addEventListener('mousedown', function () {
      if (!chatPanel.classList.contains('visible')) startConversation();
      if (isListening) return;
      recognizer = VoiceAgent.createRecognizer(
        function (transcript, interim) {
          if (!interim) {
            textInput.value = '';
            submitUserMessage(transcript);
          }
        },
        function () {
          isListening = false;
          setAvatarListening(false);
          voiceBtn.classList.remove('recording');
          voiceBtn.querySelector('.btn-voice-inner').textContent = 'Hold to talk';
        }
      );
      if (recognizer) {
        recognizer.start();
        isListening = true;
        setAvatarListening(true);
        voiceBtn.classList.add('recording');
        voiceBtn.querySelector('.btn-voice-inner').textContent = 'Listening...';
      }
    });

    voiceBtn.addEventListener('mouseup', function () {
      if (recognizer && isListening) recognizer.stop();
    });
    voiceBtn.addEventListener('mouseleave', function () {
      if (recognizer && isListening) recognizer.stop();
    });
  }

  sendBtn.addEventListener('click', function () {
    if (!chatPanel.classList.contains('visible')) startConversation();
    submitUserMessage();
  });

  textInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!chatPanel.classList.contains('visible')) startConversation();
      submitUserMessage();
    }
  });

  startBtn.addEventListener('click', startConversation);

  setupVoice();
})();
