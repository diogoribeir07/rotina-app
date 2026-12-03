/**
 * app.js — Bootstrap da PWA Rotina Ativa, gestão de estado, rotas, Sync GitHub e Service Worker v2.
 */

import { icon } from "./icons-svg.js";
import { newId, nowTimeHM, todayIso } from "./core/schema.js";
import {
  loadAppState,
  loadCloudConfig,
  loadSyncMeta,
  requestPersistentStorage,
  saveAppState,
  saveSyncMeta
} from "./core/db.js";
import { GitHubStore, forcePushToGitHub, markAllSeen, normalizeMeta, stampLocalChanges, syncWithGitHub } from "./core/github-sync.js";
import { computeConsistencyScore } from "./core/ewma.js";
import { isHardDay } from "./core/synergies.js";
import { renderTodayView } from "./views/today-view.js";
import {
  renderMoveView,
  showCreateTemplateSheet,
  showExerciseGuideModal,
  showFavoritesManagerSheet,
  showMorningMobilitySheet,
  showPostRunMobilitySheet,
  showRunImportSheet,
  showSmartPreviewSheet,
  showWorkoutSheet
} from "./views/move-view.js";
import { resolveCanonicalExercise } from "./core/workout-calculator.js";
import {
  renderReadingView,
  showAddBookSheet,
  showBookNotesSheet,
  showEditBookSheet,
  showReadingTimerSheet,
  showUpdatePageSheet
} from "./views/reading-view.js";
import { renderEvolutionView } from "./views/evolution-view.js";
import { showSettingsSheet } from "./views/settings-sheet.js";

const headerEl = document.getElementById("app-header");
const mainEl = document.getElementById("app-main");
const tabBarEl = document.getElementById("tab-bar");
const sheetRootEl = document.getElementById("sheet-root");
const guideRootEl = document.getElementById("guide-root");
const toastRootEl = document.getElementById("toast-root");

let appState = null;
let syncMeta = null;
let syncTimer = null;
let syncInFlight = false;
let syncStatus = "idle"; // idle | syncing | ok | err
let activeSheetCleanup = null;

const uiState = {
  activeTab: "today",
  moveSubTab: "workout",
  readingSubTab: "reading",
  workoutSelector: {
    focus: "auto",
    durationMin: 25,
    energy: "normal"
  }
};

function greetingByHour() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 20) return "Boa tarde";
  return "Boa noite";
}

function formattedPtDate() {
  try {
    return new Intl.DateTimeFormat("pt-PT", { weekday: "short", day: "numeric", month: "short" })
      .format(new Date())
      .replace(/\./g, "");
  } catch (_) {
    return todayIso();
  }
}

let toastTimeout = null;
function showToast(msg) {
  if (!msg) return;
  clearTimeout(toastTimeout);
  toastRootEl.innerHTML = `<div class="toast">${msg}</div>`;
  toastTimeout = setTimeout(() => {
    toastRootEl.innerHTML = "";
  }, 2400);
}

function closeSheet() {
  if (typeof activeSheetCleanup === "function") {
    try { activeSheetCleanup(); } catch (_) {}
    activeSheetCleanup = null;
  }
  sheetRootEl.classList.remove("open");
  sheetRootEl.setAttribute("aria-hidden", "true");
  setTimeout(() => {
    if (!sheetRootEl.classList.contains("open")) sheetRootEl.innerHTML = "";
  }, 220);
}

function openSheet(renderFn, onCloseCleanup = null) {
  if (typeof activeSheetCleanup === "function") {
    try { activeSheetCleanup(); } catch (_) {}
  }
  activeSheetCleanup = onCloseCleanup;
  sheetRootEl.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet-panel" role="dialog" aria-modal="true"></div>`;
  const backdrop = sheetRootEl.querySelector(".sheet-backdrop");
  const panel = sheetRootEl.querySelector(".sheet-panel");
  backdrop.onclick = closeSheet;
  renderFn(panel);
  requestAnimationFrame(() => {
    sheetRootEl.classList.add("open");
    sheetRootEl.setAttribute("aria-hidden", "false");
  });
}

function closeGuideModal() {
  if (!guideRootEl) return;
  guideRootEl.classList.remove("open");
  guideRootEl.setAttribute("aria-hidden", "true");
  setTimeout(() => {
    if (!guideRootEl.classList.contains("open")) guideRootEl.innerHTML = "";
  }, 220);
}

/** Abre modal empilhado (#guide-root · z-index 60) sem tocar em #sheet-root nem interromper timers */
function openGuideModal(renderFn) {
  if (!guideRootEl) return;
  guideRootEl.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Guia visual do exercício"></div>`;
  const backdrop = guideRootEl.querySelector(".sheet-backdrop");
  const panel = guideRootEl.querySelector(".sheet-panel");
  backdrop.onclick = closeGuideModal;
  renderFn(panel);
  requestAnimationFrame(() => {
    guideRootEl.classList.add("open");
    guideRootEl.setAttribute("aria-hidden", "false");
  });
}

function assignAppStateInPlace(nextState) {
  if (appState && nextState && typeof nextState === "object") {
    for (const k of Object.keys(appState)) {
      if (!(k in nextState)) delete appState[k];
    }
    Object.assign(appState, nextState);
  } else {
    appState = nextState;
  }
  return appState;
}

async function persistAndScheduleSync(toastMessage) {
  const saved = await saveAppState(appState);
  assignAppStateInPlace(saved);
  renderAll();
  if (toastMessage) showToast(toastMessage);
  scheduleSync();
}

function scheduleSync() {
  const cfg = loadCloudConfig();
  const store = new GitHubStore(cfg);
  if (!store.isConfigured() || !navigator.onLine) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    triggerSync(false);
  }, 1500);
}

async function triggerSync(showResultToast = false) {
  const cfg = loadCloudConfig();
  const store = new GitHubStore(cfg);
  if (!store.isConfigured()) {
    if (showResultToast) showToast("Configura o GitHub em Definições primeiro");
    return false;
  }
  if (syncInFlight) return false;
  syncInFlight = true;
  syncStatus = "syncing";
  renderHeader();

  try {
    const res = await syncWithGitHub({
      store,
      state: appState,
      meta: syncMeta,
      deviceName: cfg.device_name || "iPhone"
    });
    const saved = await saveAppState(res.state);
    assignAppStateInPlace(saved);
    syncMeta = res.meta;
    await saveSyncMeta(syncMeta);
    syncStatus = "ok";
    renderAll();
    if (showResultToast) {
      showToast(res.pushed || res.pulled ? "Sincronizado com o GitHub" : "Tudo atualizado");
    }
    return true;
  } catch (err) {
    syncStatus = "err";
    renderHeader();
    if (showResultToast) showToast(err.message || "Erro ao sincronizar");
    return false;
  } finally {
    syncInFlight = false;
  }
}

const actions = {
  rerender: () => renderAll(),
  commitState: (msg) => persistAndScheduleSync(msg),
  addWater(ml, label) {
    const amount = Math.max(10, Number(ml) || 250);
    appState.waterLogs.push({
      id: newId("w"),
      date: todayIso(),
      time: nowTimeHM(),
      amount_ml: amount,
      label: label || `${amount} mL`,
      updated_at: Date.now()
    });
    persistAndScheduleSync(`+${amount} mL registados`);
  },
  undoLastWater() {
    const today = todayIso();
    for (let i = appState.waterLogs.length - 1; i >= 0; i--) {
      if (appState.waterLogs[i].date === today) {
        const removed = appState.waterLogs.splice(i, 1)[0];
        persistAndScheduleSync(`-${removed.amount_ml} mL anulado`);
        return;
      }
    }
  },
  toggleHardDay() {
    const today = todayIso();
    let flag = appState.dailyFlags.find((f) => f.date === today || f.id === today);
    if (!flag) {
      flag = { id: today, date: today, hard_day_mode: true, updated_at: Date.now() };
      appState.dailyFlags.push(flag);
    } else {
      flag.hard_day_mode = !flag.hard_day_mode;
      flag.updated_at = Date.now();
    }
    persistAndScheduleSync(flag.hard_day_mode ? "Modo Dia Difícil ativado" : "Modo normal reposto");
  },
  deleteItem(collection, id, msg) {
    appState[collection] = (appState[collection] || []).filter((item) => item.id !== id);
    persistAndScheduleSync(msg || "Registo removido");
  },
  goToMoveGenerator() {
    uiState.activeTab = "move";
    uiState.moveSubTab = "workout";
    window.scrollTo({ top: 0, behavior: "instant" });
    renderAll();
  },
  openSmartPreviewSheet: (plan) => showSmartPreviewSheet(plan, buildViewContext()),
  openFavoritesManagerSheet: (initialTab = "workout") => showFavoritesManagerSheet(buildViewContext(), initialTab),
  openExerciseGuide: (itemOrId, accentType) => showExerciseGuideModal(itemOrId, accentType, buildViewContext()),
  setExerciseRating(exerciseId, rating) {
    const canon = resolveCanonicalExercise(exerciseId)?.id || exerciseId;
    const val = Math.round(Number(rating));
    if (!canon || val < 1 || val > 5) return;
    const nextRatings = Object.assign({}, appState.settings?.exercise_ratings || {});
    if (val === 3) {
      delete nextRatings[canon];
    } else {
      nextRatings[canon] = val;
    }
    const nextFavs = Object.entries(nextRatings)
      .filter(([, r]) => r === 5)
      .map(([id]) => id)
      .sort();
    appState.settings = Object.assign({}, appState.settings, {
      exercise_ratings: nextRatings,
      favorite_exercise_ids: nextFavs
    });
    const labels = {
      1: "Bloqueado (1/5 · Evitar)",
      2: "Afinidade 2/5 (Pouco frequente)",
      3: "Afinidade 3/5 (Neutro)",
      4: "Afinidade 4/5 (Gosto)",
      5: "Favorito de topo (5/5)"
    };
    persistAndScheduleSync(labels[val] || "Afinidade guardada");
  },
  toggleFavoriteExercise(exerciseId) {
    const canon = resolveCanonicalExercise(exerciseId)?.id || exerciseId;
    if (!canon) return;
    const cur = appState.settings?.exercise_ratings?.[canon] || 3;
    actions.setExerciseRating(canon, cur === 5 ? 3 : 5);
  },
  setMobilityPref(mobId, pref) {
    const id = String(mobId || "").trim();
    if (!id) return;
    const nextPrefs = Object.assign({}, appState.settings?.mobility_prefs || {});
    const cur = nextPrefs[id] || null;
    const target = pref === cur ? null : (pref === "like" || pref === "dislike" ? pref : null);
    if (!target) {
      delete nextPrefs[id];
    } else {
      nextPrefs[id] = target;
    }
    appState.settings = Object.assign({}, appState.settings, { mobility_prefs: nextPrefs });
    const msg = target === "like"
      ? "Gosto guardado (prioridade c/ rotação)"
      : target === "dislike"
        ? "Marcado Não gosto · substituído por variante"
        : "Preferência reposta para neutro";
    persistAndScheduleSync(msg);
    return target;
  },
  openWorkoutSheet: (templateOrId) => showWorkoutSheet(templateOrId, buildViewContext()),
  openCreateTemplateSheet: () => showCreateTemplateSheet(buildViewContext()),
  openRunImportSheet: (opts = {}) => showRunImportSheet(opts, buildViewContext()),
  openMorningMobilitySheet: () => showMorningMobilitySheet(buildViewContext()),
  openPostRunMobilitySheet: (runObj) => showPostRunMobilitySheet(runObj, buildViewContext()),
  openAddBookSheet: () => showAddBookSheet(buildViewContext()),
  openUpdatePageSheet: (bookId) => showUpdatePageSheet(bookId, buildViewContext()),
  openReadingTimerSheet: (bookId) => showReadingTimerSheet(bookId, buildViewContext()),
  openBookNotesSheet: (bookId) => showBookNotesSheet(bookId, buildViewContext()),
  openEditBookSheet: (bookId) => showEditBookSheet(bookId, buildViewContext()),
  openSettings: () => showSettingsSheet(buildViewContext())
};

function buildViewContext() {
  return {
    get state() {
      return appState;
    },
    today: todayIso(),
    uiState,
    actions,
    openSheet,
    closeSheet,
    openGuideModal,
    closeGuideModal,
    commitState: (msg) => persistAndScheduleSync(msg),
    triggerSync,
    showToast,
    replaceFullState: async (nextState) => {
      assignAppStateInPlace(await saveAppState(nextState));
      renderAll();
      scheduleSync();
    },
    wipeCollections: async (cols, toastMsg) => {
      const cfg = loadCloudConfig();
      const store = new GitHubStore(cfg);
      const meta = normalizeMeta(syncMeta, store.isConfigured() ? store.repoKey() : "");
      markAllSeen(appState, meta);
      (cols || []).forEach((col) => {
        if (Array.isArray(appState[col])) appState[col] = [];
      });
      stampLocalChanges(appState, meta, Date.now());
      syncMeta = meta;
      assignAppStateInPlace(await saveAppState(appState));
      await saveSyncMeta(syncMeta);
      renderAll();
      if (store.isConfigured() && navigator.onLine) {
        try {
          const res = await forcePushToGitHub({ store, state: appState, meta: syncMeta, deviceName: cfg.device_name || "iPhone" });
          syncMeta = res.meta;
          await saveSyncMeta(syncMeta);
          syncStatus = "ok";
          renderHeader();
          showToast(`${toastMsg || "Limpo"} (cloud atualizada)`);
        } catch (err) {
          syncStatus = "err";
          renderHeader();
          showToast(`${toastMsg || "Limpo localmente"} · erro cloud: ${err.message}`);
        }
      } else if (toastMsg) {
        showToast(toastMsg);
      }
    },
    setTodayReadingPages: async (targetPages) => {
      const today = todayIso();
      const pages = Math.max(0, Math.round(Number(targetPages) || 0));
      const cfg = loadCloudConfig();
      const store = new GitHubStore(cfg);
      const meta = normalizeMeta(syncMeta, store.isConfigured() ? store.repoKey() : "");
      markAllSeen(appState, meta);
      appState.readingLogs = (appState.readingLogs || []).filter((l) => !l || l.date !== today);
      if (pages > 0) {
        appState.readingLogs.push({
          id: newId("rl"),
          date: today,
          time: nowTimeHM(),
          book_id: null,
          pages_read: pages,
          start_page: 0,
          end_page: pages,
          duration_sec: 0,
          mode: "manual_fix",
          updated_at: Date.now()
        });
      }
      stampLocalChanges(appState, meta, Date.now());
      syncMeta = meta;
      assignAppStateInPlace(await saveAppState(appState));
      await saveSyncMeta(syncMeta);
      renderAll();
      if (store.isConfigured() && navigator.onLine) {
        try {
          const res = await forcePushToGitHub({ store, state: appState, meta: syncMeta, deviceName: cfg.device_name || "iPhone" });
          syncMeta = res.meta;
          await saveSyncMeta(syncMeta);
          syncStatus = "ok";
          renderHeader();
          showToast(`Páginas de hoje definidas para ${pages} (cloud atualizada)`);
        } catch (err) {
          showToast(`Definido localmente (${pages} pág.) · erro cloud: ${err.message}`);
        }
      } else {
        showToast(`Páginas de hoje definidas para ${pages}`);
      }
    },
    forcePushCloud: async () => {
      const cfg = loadCloudConfig();
      const store = new GitHubStore(cfg);
      if (!store.isConfigured()) {
        showToast("Configura o GitHub acima primeiro");
        return false;
      }
      try {
        const res = await forcePushToGitHub({ store, state: appState, meta: syncMeta, deviceName: cfg.device_name || "iPhone" });
        syncMeta = res.meta;
        await saveSyncMeta(syncMeta);
        syncStatus = "ok";
        renderHeader();
        showToast("Cloud sobrescrita com este dispositivo!");
        return true;
      } catch (err) {
        syncStatus = "err";
        renderHeader();
        showToast(err.message || "Erro ao enviar para a cloud");
        return false;
      }
    }
  };
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHeader() {
  const today = todayIso();
  const ewma = computeConsistencyScore(appState, today);
  const hardDay = isHardDay(today, appState);
  const t = ewma.today || {};
  const userName = escHtml(appState.settings?.user_name || "Diogo");
  const cfg = loadCloudConfig();
  const hasCloud = !!(cfg.github_owner && cfg.github_repo && cfg.github_token);
  const syncCls = syncStatus === "syncing" ? "syncing" : syncStatus === "ok" ? "sync-ok" : syncStatus === "err" ? "sync-err" : "";

  headerEl.innerHTML = `
    <div class="header-top">
      <div class="header-greeting">
        <h1 class="header-title">${greetingByHour()}, ${userName}</h1>
        <div class="header-sub">
          <span>${formattedPtDate()}</span>
        </div>
      </div>
      <div class="header-actions">
        <div class="score-pill" title="Consistência EWMA">
          <div class="score-dots" aria-hidden="true">
            <span class="score-dot ${t.waterRatio >= 1 ? "done" : ""}" style="background:var(--c-water)"></span>
            <span class="score-dot ${t.hasWorkout ? "done" : ""}" style="background:var(--c-workout)"></span>
            <span class="score-dot ${t.hasRun ? "done" : ""}" style="background:var(--c-run)"></span>
            <span class="score-dot ${t.readingRatio >= 1 ? "done" : ""}" style="background:var(--c-reading)"></span>
          </div>
          <span class="score-val tabular">${ewma.score}%</span>
        </div>
        ${hasCloud ? `
          <button class="icon-btn ${syncCls}" id="hdr-sync-btn" aria-label="Sincronizar com GitHub">
            ${icon("refresh", 18)}
          </button>
        ` : ""}
        <button class="icon-btn" id="hdr-settings-btn" aria-label="Definições e Cloud">
          ${icon("settings", 18)}
        </button>
      </div>
    </div>

    ${uiState.activeTab === "today" ? `
      <div class="header-bar-row">
        <button class="hardday-toggle ${hardDay ? "active" : ""}" id="hdr-hardday-btn">
          ${icon("shield", 14)}
          <span>${hardDay ? "Dia Difícil Ativo" : "Modo Dia Difícil"}</span>
        </button>
        <span class="week-chip">${hasCloud ? "Cloud GitHub" : "Modo Local Offline"}</span>
      </div>
    ` : ""}
  `;

  const syncBtn = headerEl.querySelector("#hdr-sync-btn");
  if (syncBtn) syncBtn.onclick = () => triggerSync(true);
  headerEl.querySelector("#hdr-settings-btn").onclick = () => actions.openSettings();
  const hdBtn = headerEl.querySelector("#hdr-hardday-btn");
  if (hdBtn) hdBtn.onclick = () => actions.toggleHardDay();
}

function renderTabBar() {
  const tabs = [
    { id: "today", label: "Hoje", ic: "home" },
    { id: "move", label: "Mover", ic: "dumbbell" },
    { id: "reading", label: "Leitura", ic: "book" },
    { id: "evolution", label: "Evolução", ic: "chart" }
  ];

  tabBarEl.innerHTML = tabs.map((t) => `
    <button class="tab-item ${uiState.activeTab === t.id ? "active" : ""}" data-tab="${t.id}" aria-current="${uiState.activeTab === t.id ? "page" : "false"}">
      ${icon(t.ic, 20)}
      <span>${t.label}</span>
    </button>
  `).join("");

  tabBarEl.onclick = (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    uiState.activeTab = btn.dataset.tab;
    window.scrollTo({ top: 0, behavior: "instant" });
    renderAll();
  };
}

function renderMain() {
  const ctx = buildViewContext();
  if (uiState.activeTab === "today") renderTodayView(mainEl, ctx);
  else if (uiState.activeTab === "move") renderMoveView(mainEl, ctx);
  else if (uiState.activeTab === "reading") renderReadingView(mainEl, ctx);
  else renderEvolutionView(mainEl, ctx);
}

function renderAll() {
  renderHeader();
  renderMain();
  renderTabBar();
}

/** Suporte opcional a Atalho iOS via URL (?quickWater=250) sem servidor */
function handleQuickUrlParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const qw = Number(params.get("quickWater"));
    if (qw >= 50 && qw <= 2000) {
      actions.addWater(qw, "Atalho");
      window.history.replaceState({}, "", window.location.pathname);
    }
  } catch (_) {
    // Ignora
  }
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js?v=14").catch(() => {});
  }
}

async function boot() {
  requestPersistentStorage();
  appState = await loadAppState();
  syncMeta = await loadSyncMeta();
  renderAll();
  handleQuickUrlParams();
  registerServiceWorker();

  if (navigator.onLine) {
    triggerSync(false);
  }
  window.addEventListener("online", () => triggerSync(false));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && navigator.onLine) {
      triggerSync(false);
    }
  });
}

boot();
