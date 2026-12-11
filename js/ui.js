import { state } from './state.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function renderCatalog() {
  const container = document.getElementById('catalog-container');
  const versionBadge = document.getElementById('app-version-badge');
  if (versionBadge) versionBadge.textContent = `v${state.appVersion}`;
  if (!container) return;

  const filtered = state.getFilteredConversations();

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-[16px] p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <p class="text-[15px] font-semibold text-[#1C1C1E]">Sin resultados</p>
        <p class="text-[13px] text-[#8E8E93] mt-1">Prueba con otro término o revisa tus archivos en /data.</p>
      </div>
    `;
    return;
  }

  // Agrupar conversaciones según el orden de categorías de manifest.json
  const sectionsHtml = state.categories
    .map((cat) => {
      const items = filtered.filter((c) => c.categoryId === cat.id);
      if (items.length === 0) return '';

      const rowsHtml = items
        .map((conv, idx) => {
          const isLast = idx === items.length - 1;
          const totalQ = conv.questions?.length || 0;
          const answeredCount = Object.keys(state.userAnswers[conv.id] || {}).length;
          const isDone = totalQ > 0 && answeredCount === totalQ;

          return `
            <button
              type="button"
              data-conv-id="${escapeHtml(conv.id)}"
              class="conv-row w-full text-left px-4 py-3.5 flex items-center gap-3.5 active:bg-[#E5E5EA]/70 active:scale-[0.99] transition"
            >
              <div
                class="w-9 h-9 rounded-[10px] flex items-center justify-center text-white shrink-0 pointer-events-none"
                style="background-color: ${escapeHtml(cat.color || '#007AFF')}"
              >
                <i data-lucide="${escapeHtml(cat.icon || 'headphones')}" class="w-[18px] h-[18px]"></i>
              </div>

              <div class="flex-1 min-w-0 ${isLast ? '' : 'border-b border-black/[0.06] -my-3.5 py-3.5'} flex items-center justify-between gap-2 pointer-events-none">
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-[16px] font-semibold text-[#1C1C1E] truncate">
                      ${escapeHtml(conv.title)}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 mt-0.5">
                    <span class="text-[11px] font-semibold px-1.5 py-0.5 rounded-[6px] bg-[#007AFF]/10 text-[#007AFF]">
                      ${escapeHtml(conv.difficulty || 'TOPIK 1')}
                    </span>
                    <span class="text-[13px] text-[#8E8E93] truncate">
                      ${escapeHtml(conv.subcategory || cat.name)}
                    </span>
                  </div>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  ${
                    isDone
                      ? `<i data-lucide="check-circle-2" class="w-4 h-4 text-[#34C759]"></i>`
                      : ''
                  }
                  <i data-lucide="chevron-right" class="w-4 h-4 text-[#C7C7CC]"></i>
                </div>
              </div>
            </button>
          `;
        })
        .join('');

      return `
        <section class="space-y-2">
          <div class="px-4 flex items-baseline justify-between">
            <h2 class="text-[13px] font-semibold uppercase tracking-wide text-[#636366]">
              ${escapeHtml(cat.name)}
            </h2>
            <span class="text-[12px] text-[#8E8E93]">${items.length}</span>
          </div>
          <div class="bg-white rounded-[16px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            ${rowsHtml}
          </div>
        </section>
      `;
    })
    .join('');

  container.innerHTML = sectionsHtml;
  window.lucide?.createIcons();
}

export function renderPlayer() {
  const conv = state.currentConversation;
  const container = document.getElementById('player-container');
  const navTitle = document.getElementById('nav-bar-title');

  if (!conv || !container) return;
  if (navTitle) navTitle.textContent = conv.category || 'Reproductor';

  const speeds = [0.75, 1.0, 1.25];

  container.innerHTML = `
    <!-- Tarjeta principal del Reproductor -->
    <div class="bg-white rounded-[24px] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.05)] space-y-5">
      <div class="space-y-1.5">
        <div class="flex items-center gap-2">
          <span class="text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[#007AFF]/10 text-[#007AFF]">
            ${escapeHtml(conv.difficulty || 'TOPIK 1')}
          </span>
          <span class="text-[13px] font-medium text-[#8E8E93]">
            ${escapeHtml(conv.subcategory || conv.category)}
          </span>
        </div>
        <h2 class="text-[22px] font-bold tracking-tight text-[#1C1C1E] leading-snug">
          ${escapeHtml(conv.title)}
        </h2>
      </div>

      <!-- Panel de estado e interlocutor activo -->
      <div class="rounded-[16px] bg-[#F2F2F7] px-4 py-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <span id="status-dot" class="w-2.5 h-2.5 rounded-full bg-[#8E8E93] shrink-0 transition-colors"></span>
          <span id="audio-status-text" class="text-[14px] font-medium text-[#3A3A3C] truncate">
            Listo para escuchar
          </span>
        </div>
        <span id="active-speaker-badge" class="hidden text-[12px] font-semibold px-2.5 py-1 rounded-full bg-[#007AFF] text-white shrink-0"></span>
      </div>

      <!-- Segmented Control iOS para velocidad -->
      <div class="space-y-1.5">
        <span class="text-[12px] font-medium text-[#8E8E93] pl-1">Velocidad de audio</span>
        <div class="grid grid-cols-3 p-1 rounded-[12px] bg-[#E5E5EA]/80">
          ${speeds
            .map((sp) => {
              const active = state.playbackRate === sp;
              return `
                <button
                  type="button"
                  data-speed="${sp}"
                  class="speed-btn py-1.5 rounded-[9px] text-[13px] font-semibold transition active:opacity-70 ${
                    active
                      ? 'bg-white text-[#1C1C1E] shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
                      : 'text-[#636366]'
                  }"
                >
                  ${sp === 1 ? '1.0x' : `${sp}x`}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <!-- Botones principales Escuchar / Stop -->
      <div class="grid grid-cols-3 gap-2.5">
        <button
          id="btn-play"
          type="button"
          class="col-span-2 py-3.5 px-4 rounded-[14px] bg-[#007AFF] text-white font-semibold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] active:opacity-80 transition"
        >
          <i data-lucide="play" class="w-5 h-5 fill-current pointer-events-none"></i>
          <span>Escuchar</span>
        </button>

        <button
          id="btn-stop"
          type="button"
          class="col-span-1 py-3.5 px-4 rounded-[14px] bg-[#E5E5EA] text-[#1C1C1E] font-semibold text-[16px] flex items-center justify-center gap-1.5 active:scale-[0.98] active:opacity-70 transition"
        >
          <i data-lucide="square" class="w-4 h-4 fill-current pointer-events-none"></i>
          <span>Stop</span>
        </button>
      </div>
    </div>

    <!-- Transcripción desplegable -->
    <div class="bg-white rounded-[20px] overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
      <button
        id="btn-toggle-transcript"
        type="button"
        class="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#F2F2F7]/70 transition"
      >
        <div class="flex items-center gap-2.5 pointer-events-none">
          <i data-lucide="file-text" class="w-5 h-5 text-[#007AFF]"></i>
          <span class="text-[16px] font-semibold text-[#1C1C1E]">Transcripción del diálogo</span>
        </div>
        <i
          id="transcript-chevron"
          data-lucide="chevron-down"
          class="w-5 h-5 text-[#8E8E93] transition-transform duration-200 ${state.isTranscriptOpen ? 'rotate-180' : ''}"
        ></i>
      </button>

      <div id="transcript-panel" class="${state.isTranscriptOpen ? '' : 'hidden'} border-t border-black/[0.06]">
        <!-- Interruptores independientes -->
        <div class="px-5 py-3.5 bg-[#F9F9FB] border-b border-black/[0.06] space-y-3">
          <label class="flex items-center justify-between gap-3 cursor-pointer">
            <span class="text-[14px] font-medium text-[#1C1C1E]">Mostrar Romanización</span>
            <input id="switch-romanization" type="checkbox" class="ios-switch" ${state.showRomanization ? 'checked' : ''} />
          </label>
          <label class="flex items-center justify-between gap-3 cursor-pointer">
            <span class="text-[14px] font-medium text-[#1C1C1E]">Mostrar Traducción al Español</span>
            <input id="switch-translation" type="checkbox" class="ios-switch" ${state.showTranslation ? 'checked' : ''} />
          </label>
        </div>

        <!-- Líneas del diálogo -->
        <div
          id="dialogue-lines"
          class="p-4 space-y-3 ${state.showRomanization ? '' : 'hide-romanization'} ${state.showTranslation ? '' : 'hide-translation'}"
        >
          ${(conv.dialogue || [])
            .map(
              (line, idx) => `
              <div
                data-line-index="${idx}"
                class="dialogue-line rounded-[14px] p-3.5 bg-[#F2F2F7]/70 border border-transparent transition-colors"
              >
                <div class="text-[11px] font-bold uppercase tracking-wider text-[#007AFF] mb-1">
                  ${escapeHtml(line.speaker)}
                </div>
                <div class="text-[18px] leading-[2.1] font-medium text-[#1C1C1E]">
                  ${line.html || escapeHtml(line.text)}
                </div>
                <div class="dialogue-translation text-[14px] text-[#636366] mt-1.5 pt-1.5 border-t border-black/[0.06]">
                  ${escapeHtml(line.translation)}
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    </div>

    <!-- Sección de Preguntas de Comprensión -->
    <div class="space-y-3">
      <h3 class="px-2 text-[13px] font-semibold uppercase tracking-wide text-[#636366]">
        Comprensión Auditiva (${conv.questions?.length || 0})
      </h3>
      <div id="questions-container" class="space-y-3.5">
        ${renderQuestionsHtml(conv)}
      </div>
    </div>
  `;

  window.lucide?.createIcons();
}

function renderQuestionsHtml(conv) {
  return (conv.questions || [])
    .map((q, qIdx) => {
      const savedIdx = state.getAnswer(conv.id, q.id);
      const isAnswered = savedIdx !== undefined;

      const optionsHtml = (q.options || [])
        .map((opt, optIdx) => {
          let btnStyle = 'bg-[#F2F2F7] text-[#1C1C1E] border-transparent active:scale-[0.98] active:opacity-70';
          let iconHtml = '';

          if (isAnswered) {
            if (optIdx === q.correctIndex) {
              btnStyle = 'bg-[#34C759]/15 text-[#1C1C1E] border-[#34C759] font-semibold';
              iconHtml = `<i data-lucide="check-circle-2" class="w-5 h-5 text-[#34C759] shrink-0"></i>`;
            } else if (optIdx === savedIdx) {
              btnStyle = 'bg-[#FF3B30]/15 text-[#1C1C1E] border-[#FF3B30] font-semibold';
              iconHtml = `<i data-lucide="x-circle" class="w-5 h-5 text-[#FF3B30] shrink-0"></i>`;
            } else {
              btnStyle = 'bg-[#F2F2F7]/60 text-[#8E8E93] border-transparent';
            }
          }

          return `
            <button
              type="button"
              data-question-id="${escapeHtml(q.id)}"
              data-option-index="${optIdx}"
              ${isAnswered ? 'disabled' : ''}
              class="option-btn w-full text-left px-4 py-3.5 rounded-[14px] border-2 text-[15px] flex items-center justify-between gap-3 transition ${btnStyle}"
            >
              <span class="pointer-events-none">${escapeHtml(opt)}</span>
              ${iconHtml}
            </button>
          `;
        })
        .join('');

      const explanationHtml = isAnswered
        ? `
          <div class="mt-3 p-3.5 rounded-[14px] ${
            savedIdx === q.correctIndex
              ? 'bg-[#34C759]/10 border border-[#34C759]/30'
              : 'bg-[#FF3B30]/10 border border-[#FF3B30]/30'
          }">
            <p class="text-[13px] font-bold ${
              savedIdx === q.correctIndex ? 'text-[#248A3D]' : 'text-[#D70015]'
            } mb-1">
              ${savedIdx === q.correctIndex ? '¡Correcto!' : 'Respuesta incorrecta'}
            </p>
            <p class="text-[14px] text-[#1C1C1E] leading-relaxed">
              ${escapeHtml(q.explanation)}
            </p>
          </div>
        `
        : '';

      return `
        <article class="bg-white rounded-[20px] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-3">
          <div class="flex items-start gap-2.5">
            <span class="w-6 h-6 rounded-full bg-[#007AFF]/10 text-[#007AFF] text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              ${qIdx + 1}
            </span>
            <h4 class="text-[16px] font-semibold text-[#1C1C1E] leading-snug">
              ${escapeHtml(q.question)}
            </h4>
          </div>
          <div class="space-y-2 pt-1">
            ${optionsHtml}
          </div>
          ${explanationHtml}
        </article>
      `;
    })
    .join('');
}

export function refreshQuestions() {
  const conv = state.currentConversation;
  const qContainer = document.getElementById('questions-container');
  if (!conv || !qContainer) return;
  qContainer.innerHTML = renderQuestionsHtml(conv);
  window.lucide?.createIcons();
}

export function updatePlaybackUI({ isPlaying, audioMode, activeSpeaker, activeLineIndex }) {
  const dot = document.getElementById('status-dot');
  const statusText = document.getElementById('audio-status-text');
  const speakerBadge = document.getElementById('active-speaker-badge');
  const playBtn = document.getElementById('btn-play');

  if (dot && statusText) {
    if (isPlaying) {
      dot.className = 'w-2.5 h-2.5 rounded-full bg-[#34C759] animate-pulse shrink-0';
      statusText.textContent = audioMode === 'mp3' ? 'Reproduciendo audio...' : 'Reproduciendo voz (ko-KR)...';
    } else {
      dot.className = 'w-2.5 h-2.5 rounded-full bg-[#8E8E93] shrink-0';
      statusText.textContent = 'Listo para escuchar';
    }
  }

  if (speakerBadge) {
    if (isPlaying && activeSpeaker) {
      speakerBadge.textContent = activeSpeaker;
      speakerBadge.classList.remove('hidden');
    } else {
      speakerBadge.classList.add('hidden');
      speakerBadge.textContent = '';
    }
  }

  if (playBtn) {
    playBtn.innerHTML = isPlaying
      ? `<i data-lucide="rotate-ccw" class="w-5 h-5 pointer-events-none"></i><span>Reiniciar</span>`
      : `<i data-lucide="play" class="w-5 h-5 fill-current pointer-events-none"></i><span>Escuchar</span>`;
    window.lucide?.createIcons();
  }

  // Resaltar la línea activa durante reproducción TTS
  document.querySelectorAll('.dialogue-line').forEach((el) => {
    const idx = Number(el.dataset.lineIndex);
    if (isPlaying && idx === activeLineIndex) {
      el.classList.add('bg-[#007AFF]/10', 'border-[#007AFF]/40');
      el.classList.remove('bg-[#F2F2F7]/70', 'border-transparent');
    } else {
      el.classList.remove('bg-[#007AFF]/10', 'border-[#007AFF]/40');
      el.classList.add('bg-[#F2F2F7]/70', 'border-transparent');
    }
  });
}

export function updateSpeedButtonsUI() {
  document.querySelectorAll('.speed-btn').forEach((btn) => {
    const sp = Number(btn.dataset.speed);
    if (sp === state.playbackRate) {
      btn.className =
        'speed-btn py-1.5 rounded-[9px] text-[13px] font-semibold transition active:opacity-70 bg-white text-[#1C1C1E] shadow-[0_1px_3px_rgba(0,0,0,0.12)]';
    } else {
      btn.className =
        'speed-btn py-1.5 rounded-[9px] text-[13px] font-semibold transition active:opacity-70 text-[#636366]';
    }
  });
}