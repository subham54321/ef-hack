(function (global) {
  const SpeechRecognition = global.SpeechRecognition || global.webkitSpeechRecognition;
  const speechSynthesis = global.speechSynthesis;

  function isSupported() {
    return !!(SpeechRecognition && speechSynthesis);
  }

  function createRecognizer(onResult, onEnd) {
    if (!SpeechRecognition) return null;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = function (event) {
      let final = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += transcript;
        else interim += transcript;
      }
      if (final) onResult(final.trim());
      else if (interim) onResult(interim.trim(), true);
    };

    recognition.onend = function () {
      if (onEnd) onEnd();
    };

    recognition.onerror = function () {
      if (onEnd) onEnd();
    };

    return recognition;
  }

  function speak(text, onEnd) {
    if (!speechSynthesis || !text) {
      if (onEnd) onEnd();
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 1;
    u.lang = 'en-IN';
    u.onend = function () {
      if (onEnd) onEnd();
    };
    u.onerror = function () {
      if (onEnd) onEnd();
    };
    speechSynthesis.speak(u);
  }

  function stopSpeaking() {
    if (speechSynthesis) speechSynthesis.cancel();
  }

  global.VoiceAgent = {
    isSupported: isSupported,
    createRecognizer: createRecognizer,
    speak: speak,
    stopSpeaking: stopSpeaking
  };
})(typeof window !== 'undefined' ? window : this);
