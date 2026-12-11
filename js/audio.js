class AudioController {
  constructor() {
    this.audioEl = null;
    this.isPlaying = false;
    this.mode = null; // 'mp3' | 'tts'
    this.rate = 1.0;
    this.koVoice = null;
    this.ttsRunId = 0;
    this.callbacks = {};

    this._initVoices();
  }

  _initVoices() {
    if (!('speechSynthesis' in window)) return;

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      // Prioriza voces nativas de Apple en coreano (ej. Yuna)
      this.koVoice =
        voices.find((v) => v.lang.toLowerCase() === 'ko-kr' && /yuna|sora/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'ko-kr') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ko')) ||
        null;
    };

    pickVoice();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    }
  }

  /**
   * Desbloquea speechSynthesis dentro del gesto táctil en iOS Safari
   * para que el fallback asíncrono tras un MP3 inexistente funcione siempre.
   */
  _unlockSpeechOnGesture() {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const primer = new SpeechSynthesisUtterance('');
      primer.lang = 'ko-KR';
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    } catch (_) {
      // Ignora si el navegador bloquea utterance vacío
    }
  }

  setRate(rate) {
    this.rate = Number(rate) || 1.0;
    if (this.audioEl && this.mode === 'mp3') {
      this.audioEl.playbackRate = this.rate;
    }
  }

  stop() {
    this.ttsRunId += 1;
    this.isPlaying = false;
    this.mode = null;

    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl = null;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    this.callbacks.onStateChange?.({
      isPlaying: false,
      audioMode: null,
      activeSpeaker: null,
      activeLineIndex: -1
    });
  }

  async play(conversation, rate = 1.0, callbacks = {}) {
    this.stop();
    this.rate = Number(rate) || 1.0;
    this.callbacks = callbacks;

    this._unlockSpeechOnGesture();

    const version = encodeURIComponent(window.__APP_VERSION__ || '1');
    const hasAudioUrl = Boolean(conversation?.audioUrl);

    if (hasAudioUrl) {
      const mp3Success = await this._tryPlayMp3(`./${conversation.audioUrl}?v=${version}`);
      if (mp3Success) return;
    }

    // Fallback automático a Web Speech API en coreano (ko-KR)
    this._playWithTTS(conversation.dialogue || []);
  }

  _tryPlayMp3(src) {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = src;
      audio.playbackRate = this.rate;
      audio.preservesPitch = true;

      let settled = false;

      const fail = () => {
        if (settled) return;
        settled = true;
        audio.oncanplay = null;
        audio.onerror = null;
        resolve(false);
      };

      audio.onerror = fail;

      audio.oncanplay = () => {
        if (settled) return;
        audio
          .play()
          .then(() => {
            if (settled) return;
            settled = true;
            this.audioEl = audio;
            this.isPlaying = true;
            this.mode = 'mp3';

            this.callbacks.onStateChange?.({
              isPlaying: true,
              audioMode: 'mp3',
              activeSpeaker: 'Audio nativo (MP3)',
              activeLineIndex: -1
            });

            audio.onended = () => {
              this.stop();
            };

            resolve(true);
          })
          .catch(fail);
      };

      // Timeout de seguridad para evitar esperas largas si el recurso no responde
      setTimeout(() => {
        if (!settled && audio.readyState < 2) fail();
      }, 2500);
    });
  }

  _playWithTTS(dialogue) {
    if (!('speechSynthesis' in window) || !dialogue.length) {
      this.stop();
      return;
    }

    const currentRun = ++this.ttsRunId;
    this.isPlaying = true;
    this.mode = 'tts';

    const speakLine = (index) => {
      if (currentRun !== this.ttsRunId) return;

      if (index >= dialogue.length) {
        this.stop();
        return;
      }

      const line = dialogue[index];
      const utterance = new SpeechSynthesisUtterance(line.text);
      utterance.lang = 'ko-KR';
      utterance.rate = this.rate;
      utterance.pitch = typeof line.pitch === 'number' ? line.pitch : 1.0;

      if (this.koVoice) {
        utterance.voice = this.koVoice;
      }

      this.callbacks.onStateChange?.({
        isPlaying: true,
        audioMode: 'tts',
        activeSpeaker: line.speaker || `Línea ${index + 1}`,
        activeLineIndex: index
      });

      utterance.onend = () => {
        if (currentRun !== this.ttsRunId) return;
        setTimeout(() => speakLine(index + 1), 320);
      };

      utterance.onerror = () => {
        if (currentRun !== this.ttsRunId) return;
        this.stop();
      };

      window.speechSynthesis.speak(utterance);
    };

    window.speechSynthesis.cancel();
    speakLine(0);
  }
}

export const audioEngine = new AudioController();