class AppState {
  constructor() {
    this.appVersion = window.__APP_VERSION__ || '1.0.0';
    this.categories = [];
    this.conversations = [];
    this.searchQuery = '';

    this.currentConversation = null;
    this.playbackRate = 1.0;
    this.isPlaying = false;
    this.audioMode = null; // 'mp3' | 'tts' | null
    this.activeSpeaker = null;
    this.activeLineIndex = -1;

    this.isTranscriptOpen = false;
    this.showRomanization = true;
    this.showTranslation = false;

    // { [conversationId]: { [questionId]: selectedOptionIndex } }
    this.userAnswers = {};
  }

  setCatalog(manifest, conversations) {
    this.appVersion = manifest.appVersion || this.appVersion;
    this.categories = manifest.categories || [];
    this.conversations = conversations || [];
  }

  selectConversation(convId) {
    const found = this.conversations.find((c) => c.id === convId) || null;
    this.currentConversation = found;
    this.isPlaying = false;
    this.audioMode = null;
    this.activeSpeaker = null;
    this.activeLineIndex = -1;
    this.isTranscriptOpen = false;
    return found;
  }

  setPlaybackRate(rate) {
    this.playbackRate = Number(rate) || 1.0;
  }

  setPlaybackState({ isPlaying, audioMode = this.audioMode, activeSpeaker = null, activeLineIndex = -1 }) {
    this.isPlaying = isPlaying;
    this.audioMode = audioMode;
    this.activeSpeaker = activeSpeaker;
    this.activeLineIndex = activeLineIndex;
  }

  recordAnswer(convId, questionId, optionIndex) {
    if (!this.userAnswers[convId]) {
      this.userAnswers[convId] = {};
    }
    if (this.userAnswers[convId][questionId] !== undefined) {
      return false; // Ya respondida (bloqueada)
    }
    this.userAnswers[convId][questionId] = optionIndex;
    return true;
  }

  getAnswer(convId, questionId) {
    return this.userAnswers[convId]?.[questionId];
  }

  getFilteredConversations() {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.conversations;

    return this.conversations.filter((conv) => {
      const haystack = [
        conv.title,
        conv.category,
        conv.subcategory,
        conv.difficulty
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }
}

export const state = new AppState();