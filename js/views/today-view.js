/**
 * today-view.js — Ecrã principal "Hoje":
 * - Hidratação: 3 recipientes editáveis + 4.º botão "+ Outro" (mL livre c/ foco síncrono iOS)
 * - Mobilidade Matinal contextual ("Acordar o Corpo" · ~4 min · rotação diária suave)
 * - Movimento: Treino Inteligente + Corrida Strava clean + Alongamento Pós-Corrida dinâmico
 * - Leitura: resumo rápido (mantendo reading-view.js 100% intacto)
 */

import { icon } from "../icons-svg.js";
import { formatDuration, formatPace } from "../core/schema.js";
import {
  computeDailyWaterTarget,
  getBookProjection,
  getDailyReadingSummary,
  getDailyWaterTotal,
  getMorningMobilityState,
  getPostRunMobilityState,
  getRunsOnDate,
  getWeeklyMoveProgress,
  getWorkoutsOnDate,
  isHardDay
} from "../core/synergies.js";
import { generateMorningMobility } from "../core/workout-calculator.js";
import { startClipboardImageRead } from "../services/strava-ocr.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderTodayView(container, ctx) {
  const { state, today, actions } = ctx;
  const hardDay = isHardDay(today, state);

  // 1. Hidratação (3 recipientes fixos + 4.º "+ Outro mL")
  const waterInfo = computeDailyWaterTarget(today, state);
  const waterTotal = getDailyWaterTotal(today, state);
  const waterPct = Math.min(100, Math.round((waterTotal / Math.max(1, waterInfo.targetMl)) * 100));
  const waterComplete = waterTotal >= (hardDay ? waterInfo.creditFloorMl : waterInfo.targetMl);
  const waterLogsToday = (state.waterLogs || []).filter((w) => w.date === today);
  const containers = (state.settings?.water_containers || []).slice(0, 3);

  // 2. Mobilidade Matinal ("Acordar o Corpo")
  const morningState = getMorningMobilityState(today, state);
  const morningPlan = !morningState.completedToday ? generateMorningMobility(state, today) : null;
  const morningMin = morningPlan ? Math.max(3, Math.round(morningPlan.total_sec / 60)) : 4;

  // 3. Movimento (Calistenia + Corrida + Pós-Corrida)
  const runsToday = getRunsOnDate(today, state);
  const workoutsToday = getWorkoutsOnDate(today, state);
  const mobilityState = getPostRunMobilityState(today, state);
  const weekMove = getWeeklyMoveProgress(today, state);
  const moveComplete = runsToday.length > 0 || workoutsToday.length > 0 || (hardDay && (mobilityState.completedToday || morningState.completedToday));
  const moveCardClass = runsToday.length > 0 && workoutsToday.length === 0 ? "card-run" : "card-workout";

  // 4. Leitura
  const activeBook = (state.books || []).find((b) => b.status === "reading") || null;
  const readToday = getDailyReadingSummary(today, state);
  const readGoal = hardDay
    ? (Number(state.settings?.hard_day_reading_pages) || 5)
    : (Number(state.settings?.daily_reading_pages_target) || 15);
  const readComplete = readToday.pages >= readGoal || readToday.minutes >= (hardDay ? 5 : 15);
  const proj = activeBook ? getBookProjection(activeBook, state.readingLogs) : null;

  container.innerHTML = `
    ${hardDay ? `
      <section class="card card-hardday is-complete" aria-label="Modo Dia Difícil ativo">
        <div class="card-head">
          <div class="card-label">
            <span class="card-icon-badge">${icon("shield", 16)}</span>
            Modo Dia Difícil Ativo
          </div>
          <button class="btn btn-sm btn-accent" data-action="toggle-hardday">Desativar</button>
        </div>
        <div class="sub-banner-meta">
          Metas reduzidas ao mínimo de 2 minutos: <strong>${waterInfo.creditFloorMl} mL</strong> água · <strong>${readGoal} pág.</strong> leitura · <strong>mobilidade curta</strong> ou 1 série rápida.
        </div>
      </section>
    ` : ""}

    <!-- MOBILIDADE MATINAL CONTEXTUAL ("ACORDAR O CORPO" · VIOLETA #A78BFA) -->
    ${!morningState.completedToday ? `
      <section class="card card-mobility" style="padding:13px 15px;" aria-label="Mobilidade Matinal">
        <div class="header-top">
          <div class="sub-banner-info">
            <div class="card-label" style="font-size:12px;">
              <span class="card-icon-badge" style="width:24px;height:24px;">${icon("sun", 14)}</span>
              Acordar o Corpo · ~${morningMin} min
            </div>
            <div class="sub-banner-meta" style="margin-top:3px;">
              ${morningPlan.exercises.length} movimentos suaves de hoje (coluna, anca e articulações)
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="icon-btn" style="width:44px;height:44px;" data-action="open-mobility-db" aria-label="Base de dados de mobilidade" title="Base de Dados">
              ${icon("search", 16)}
            </button>
            <button class="btn btn-sm btn-solid" style="--accent:var(--c-mobility);flex-shrink:0;" data-action="start-morning-mobility">
              ${icon("play", 13)} Iniciar
            </button>
          </div>
        </div>
      </section>
    ` : `
      <div class="header-top">
        <div class="synergy-badge" style="--accent:var(--c-mobility);--accent-tint:var(--c-mobility-tint);">
          ${icon("sun", 14)} Mobilidade matinal concluída hoje
        </div>
        <button class="btn btn-sm" style="flex-shrink:0;" data-action="open-mobility-db">
          ${icon("search", 14)} Base Mobilidade
        </button>
      </div>
    `}

    <!-- PILAR 1: HIDRATAÇÃO (AZUL CIANO #38BDF8) -->
    <section class="card card-water ${waterComplete ? "is-complete" : ""}" aria-label="Hidratação">
      <div class="card-head">
        <div class="card-label">
          <span class="card-icon-badge">${icon("drop", 16)}</span>
          Hidratação
        </div>
        <div class="card-metric tabular">
          ${waterTotal.toLocaleString("pt-PT")} <span>/ ${waterInfo.targetMl.toLocaleString("pt-PT")} mL (${waterPct}%)</span>
        </div>
      </div>

      <div class="progress-track" role="progressbar" aria-valuenow="${waterPct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${waterPct}%"></div>
      </div>

      ${waterInfo.totalBonusMl > 0 ? `
        <div class="synergy-badge">
          ${icon("sparkles", 14)}
          <span>Meta ajustada: ${esc(waterInfo.reasons.join(" · "))}</span>
        </div>
      ` : ""}

      <div class="quick-row">
        ${containers.map((c) => `
          <button class="quick-btn tabular" data-action="add-water" data-ml="${Number(c.ml)}" data-label="${esc(c.label)}">
            <span>+${Number(c.ml)}</span>
            <small>${esc(c.label)}</small>
          </button>
        `).join("")}
        <button class="quick-btn" data-action="toggle-custom-water" aria-label="Registar quantidade personalizada em mL">
          <span>+ Outro</span>
          <small>mL livre</small>
        </button>
      </div>

      <div id="custom-water-box" class="custom-water-bar" style="display:none;">
        <input id="custom-water-input" type="number" inputmode="numeric" min="10" max="3000" placeholder="Quantos mL? (ex.: 330)" aria-label="Quantidade de água em mL" />
        <button class="btn btn-sm btn-solid" style="--accent:var(--c-water);min-height:46px;" data-action="confirm-custom-water">Registar</button>
        <button class="icon-btn" style="width:46px;height:46px;border-radius:12px;" data-action="close-custom-water" aria-label="Cancelar">${icon("close", 16)}</button>
      </div>

      ${waterLogsToday.length > 0 ? `
        <div class="header-top" style="margin-top:-2px">
          <span class="sub-banner-meta tabular">${waterLogsToday.length} ${waterLogsToday.length === 1 ? "registo hoje" : "registos hoje"}</span>
          <button class="btn btn-sm" data-action="undo-water">
            ${icon("undo", 15)} Anular último
          </button>
        </div>
      ` : ""}
    </section>

    <!-- PILAR 2 & 3: MOVIMENTO (CALISTENIA #32D74B · CORRIDA #FF6B2C · PÓS-CORRIDA #A78BFA) -->
    <section class="card ${moveCardClass} ${moveComplete ? "is-complete" : ""}" aria-label="Movimento de hoje">
      <div class="card-head">
        <div class="card-label">
          <span class="card-icon-badge">${icon(runsToday.length > 0 && workoutsToday.length === 0 ? "run" : "dumbbell", 16)}</span>
          Movimento
        </div>
        <div class="card-metric tabular">
          ${weekMove.sessions} <span>/ ${weekMove.target} esta semana</span>
        </div>
      </div>

      ${runsToday.map((r) => `
        <div class="sub-banner card-run" style="--accent:var(--c-run);--accent-tint:var(--c-run-tint);--accent-border:var(--c-run-border);">
          <div class="sub-banner-info">
            <div class="sub-banner-title">${esc(r.title || "Corrida")}</div>
            <div class="sub-banner-meta tabular">${Number(r.distance_km).toFixed(2).replace(".", ",")} km · ${formatPace(r.pace_sec_per_km)} /km · ${formatDuration(r.duration_sec)}${r.elevation_m ? ` · +${r.elevation_m}m` : ""}</div>
          </div>
          <span class="card-icon-badge">${icon("check", 16)}</span>
        </div>
      `).join("")}

      ${workoutsToday.map((w) => `
        <div class="sub-banner card-workout" style="--accent:var(--c-workout);--accent-tint:var(--c-workout-tint);--accent-border:var(--c-workout-border);">
          <div class="sub-banner-info">
            <div class="sub-banner-title">${esc(w.title || "Treino em Casa")}</div>
            <div class="sub-banner-meta tabular">${formatDuration(w.duration_sec)} · ${(w.exercises || []).length} exercícios concluídos</div>
          </div>
          <span class="card-icon-badge">${icon("check", 16)}</span>
        </div>
      `).join("")}

      ${mobilityState.showSuggestion ? `
        <div class="sub-banner card-mobility" style="--accent:var(--c-mobility);--accent-tint:var(--c-mobility-tint);--accent-border:var(--c-mobility-border);">
          <div class="sub-banner-info">
            <div class="sub-banner-title">Alongamento Pós-Corrida (~4 min)</div>
            <div class="sub-banner-meta">Sequência calculada para gémeos, anca e isquiotibiais</div>
          </div>
          <button class="btn btn-sm btn-solid" style="--accent:var(--c-mobility)" data-action="start-post-run-mobility">
            ${icon("play", 14)} Iniciar
          </button>
        </div>
      ` : ""}

      <div class="btn-row">
        <button class="btn btn-accent" style="--accent:var(--c-workout);--accent-tint:var(--c-workout-tint);--accent-border:var(--c-workout-border);" data-action="open-smart-workout">
          ${icon("dumbbell", 16)} Treino Inteligente
        </button>
        <button class="btn btn-accent" style="--accent:var(--c-run);--accent-tint:var(--c-run-tint);--accent-border:var(--c-run-border);" data-action="paste-or-open-strava">
          ${icon("run", 16)} Corrida Strava
        </button>
      </div>
    </section>

    <!-- PILAR 4: LEITURA (ÂMBAR QUENTE #FBBF24) -->
    <section class="card card-reading ${readComplete ? "is-complete" : ""}" aria-label="Leitura atual">
      <div class="card-head">
        <div class="card-label">
          <span class="card-icon-badge">${icon("book", 16)}</span>
          Leitura
        </div>
        <div class="card-metric tabular">
          +${readToday.pages} <span>/ ${readGoal} pág. hoje${readToday.minutes ? ` · ${readToday.minutes}m` : ""}</span>
        </div>
      </div>

      ${activeBook ? `
        <div class="book-row">
          ${activeBook.cover_url
            ? `<img class="book-cover" src="${esc(activeBook.cover_url)}" alt="Capa de ${esc(activeBook.title)}" loading="lazy" />`
            : `<div class="book-cover">${icon("book", 22)}</div>`
          }
          <div class="book-meta">
            <div class="book-title">${esc(activeBook.title)}</div>
            <div class="book-author">${esc(activeBook.author || "Autor desconhecido")}</div>
            <div class="book-stats tabular">
              Pág. ${Number(activeBook.current_page || 0)} de ${Number(activeBook.total_pages || 0)} (${proj.percent}%)${proj.daysLeft ? ` · ~${proj.daysLeft} dias` : ""}
            </div>
            <div class="progress-track" style="height:7px;margin-top:4px;">
              <div class="progress-fill" style="width:${proj.percent}%"></div>
            </div>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-accent" data-action="update-book-page" data-book-id="${esc(activeBook.id)}">
            ${icon("book", 15)} Atualizar Pág.
          </button>
          <button class="btn" data-action="open-reading-timer" data-book-id="${esc(activeBook.id)}">
            ${icon("timer", 15)} Sessão
          </button>
          <button class="btn" style="flex:0 0 auto;min-width:46px;" data-action="open-book-notes" data-book-id="${esc(activeBook.id)}" aria-label="Notas do livro">
            ${icon("note", 16)}
          </button>
        </div>
      ` : `
        <div class="empty-state">
          Nenhum livro em leitura ativa.<br />
          <button class="btn btn-accent btn-sm" style="margin-top:10px;" data-action="open-add-book">
            ${icon("plus", 15)} Adicionar Livro
          </button>
        </div>
      `}
    </section>
  `;

  const customBox = container.querySelector("#custom-water-box");
  const customInp = container.querySelector("#custom-water-input");

  function submitCustomWater() {
    const ml = Math.round(Number(customInp.value) || 0);
    if (ml >= 10 && ml <= 5000) {
      actions.addWater(ml, "Personalizado");
    }
  }

  if (customInp) {
    customInp.onkeydown = (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        submitCustomWater();
      }
    };
  }

  container.onclick = (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "add-water") {
      actions.addWater(Number(btn.dataset.ml), btn.dataset.label);
    } else if (act === "toggle-custom-water") {
      // Foco síncrono dentro do evento click para abrir logo o teclado numérico no iPhone
      customBox.style.display = "grid";
      customInp.value = "";
      customInp.focus();
    } else if (act === "confirm-custom-water") {
      submitCustomWater();
    } else if (act === "close-custom-water") {
      customBox.style.display = "none";
    } else if (act === "undo-water") {
      actions.undoLastWater();
    } else if (act === "toggle-hardday") {
      actions.toggleHardDay();
    } else if (act === "start-morning-mobility") {
      actions.openMorningMobilitySheet();
    } else if (act === "open-mobility-db") {
      actions.openFavoritesManagerSheet("mobility");
    } else if (act === "start-post-run-mobility") {
      actions.openPostRunMobilitySheet(mobilityState.latestRun);
    } else if (act === "open-smart-workout") {
      actions.goToMoveGenerator();
    } else if (act === "paste-or-open-strava") {
      actions.openRunImportSheet({ startManual: false });
    } else if (act === "update-book-page") {
      actions.openUpdatePageSheet(btn.dataset.bookId);
    } else if (act === "open-reading-timer") {
      actions.openReadingTimerSheet(btn.dataset.bookId);
    } else if (act === "open-book-notes") {
      actions.openBookNotesSheet(btn.dataset.bookId);
    } else if (act === "open-add-book") {
      actions.openAddBookSheet();
    }
  };
}
