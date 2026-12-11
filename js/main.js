import { state } from './state.js';
import { loadAllData } from './api.js';
import { audioEngine } from './audio.js';
import {
  renderCatalog,
  renderPlayer,
  refreshQuestions,
  updatePlaybackUI,
  updateSpeedButtonsUI
} from './ui.js';

const homeView = document.getElementById('home-view');
const playerView = document.getElementById('player-view');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const backBtn = document.getElementById('back-btn');
const catalogContainer = document.getElementById('catalog-container');
const playerContainer = document.getElementById('player-container');

function openPlayer(convId) {
  const conv = state.selectConversation(convId);
  if (!conv) return;

  audioEngine.stop();
  renderPlayer();

  playerView.scrollTop = 0;
  playerView.classList.add('is-active');
  playerView.setAttribute('aria-hidden', 'false');
  homeView.classList.add('is-behind');
}

function closePlayer() {
  audioEngine.stop();
  playerView.classList.remove('is-active');
  playerView.setAttribute('aria-hidden', 'true');
  homeView.classList.remove('is-behind');
  renderCatalog(); // Actualiza checks verdes de completado
}

function bindEvents() {
  // Buscador en tiempo real
  searchInput?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    if (clearSearchBtn) {
      clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
      clearSearchBtn.classList.toggle('flex', Boolean(state.searchQuery));
    }
    renderCatalog();
  });

  clearSearchBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    state.searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    clearSearchBtn.classList.remove('flex');
    renderCatalog();
  });

  // Abrir diálogo desde el catálogo (delegación)
  catalogContainer?.addEventListener('click', (e) => {
    const row = e.target.closest('.conv-row');
    if (!row) return;
    openPlayer(row.dataset.convId);
  });

  // Botón "< Inicio" en la barra de navegación
  backBtn?.addEventListener('click', closePlayer);

  // Eventos dentro del reproductor (delegación)
  playerContainer?.addEventListener('click', (e) => {
    // 1. Segmented Control de velocidad
    const speedBtn = e.target.closest('.speed-btn');
    if (speedBtn) {
      const rate = Number(speedBtn.dataset.speed);
      state.setPlaybackRate(rate);
      audioEngine.setRate(rate);
      updateSpeedButtonsUI();
      return;
    }

    // 2. Botón Escuchar
    if (e.target.closest('#btn-play')) {
      const conv = state.currentConversation;
      if (!conv) return;
      audioEngine.play(conv, state.playbackRate, {
        onStateChange: (playbackState) => {
          state.setPlaybackState(playbackState);
          updatePlaybackUI(playbackState);
        }
      });
      return;
    }

    // 3. Botón Stop
    if (e.target.closest('#btn-stop')) {
      audioEngine.stop();
      return;
    }

    // 4. Desplegar/Ocultar transcripción
    if (e.target.closest('#btn-toggle-transcript')) {
      state.isTranscriptOpen = !state.isTranscriptOpen;
      const panel = document.getElementById('transcript-panel');
      const chevron = document.getElementById('transcript-chevron');
      panel?.classList.toggle('hidden', !state.isTranscriptOpen);
      chevron?.classList.toggle('rotate-180', state.isTranscriptOpen);
      return;
    }

    // 5. Respuesta en tarjeta de pregunta
    const optBtn = e.target.closest('.option-btn');
    if (optBtn && !optBtn.disabled) {
      const conv = state.currentConversation;
      if (!conv) return;
      const qId = optBtn.dataset.questionId;
      const optIndex = Number(optBtn.dataset.optionIndex);

      if (state.recordAnswer(conv.id, qId, optIndex)) {
        refreshQuestions();
      }
    }
  });

  // Interruptores independientes de transcripción
  playerContainer?.addEventListener('change', (e) => {
    const linesEl = document.getElementById('dialogue-lines');
    if (!linesEl) return;

    if (e.target.id === 'switch-romanization') {
      state.showRomanization = e.target.checked;
      linesEl.classList.toggle('hide-romanization', !state.showRomanization);
    } else if (e.target.id === 'switch-translation') {
      state.showTranslation = e.target.checked;
      linesEl.classList.toggle('hide-translation', !state.showTranslation);
    }
  });
}

async function init() {
  bindEvents();

  try {
    const { manifest, conversations } = await loadAllData();
    state.setCatalog(manifest, conversations);
    renderCatalog();
  } catch (error) {
    if (catalogContainer) {
      catalogContainer.innerHTML = `
        <div class="bg-white rounded-[16px] p-6 text-center space-y-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <p class="text-[15px] font-semibold text-[#FF3B30]">Error al cargar el catálogo</p>
          <p class="text-[13px] text-[#8E8E93]">${error.message}</p>
        </div>
      `;
    }
  }
}

init();