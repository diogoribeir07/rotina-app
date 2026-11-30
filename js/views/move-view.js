/**
 * move-view.js — Aba "Mover" (Apenas 2 Sub-abas: Calistenia & Corrida):
 * 1. Seletor Rápido Pré-Treino + Calculadora Inteligente + Pré-visualização c/ "Trocar exercício"
 * 2. Corrida Strava Clean (`Colar Print` c/ Clipboard síncrono iOS + `Fototeca` + modo manual discreto)
 * 3. Transição automática pós-treino e pós-corrida para Retorno à Calma Inteligente (3–5 min)
 */

import { icon } from "../icons-svg.js";
import {
  formatClockMMSS,
  formatDuration,
  formatPace,
  newId,
  nowTimeHM,
  parseDurationInput,
  todayIso
} from "../core/schema.js";
import {
  getLastExercisePerformance,
  getWeeklyMoveProgress,
  shouldSuggestProgression
} from "../core/synergies.js";
import {
  FOCUS_PRESETS,
  generateMorningMobility,
  generatePostRunMobility,
  generatePostWorkoutMobility,
  generateSmartWorkout,
  resolveCanonicalExercise,
  swapWorkoutExercise
} from "../core/workout-calculator.js";
import { EXERCISES_BY_ID, EXERCISES_DB } from "../core/exercises-db.js";
import { MOBILITY_BY_ID } from "../core/mobility-db.js";
import { getExerciseGuide } from "../core/exercise-guides.js";
import { renderExerciseDiagramSvg } from "../components/exercise-diagrams.js";
import {
  extractImageFromPasteEvent,
  extractRunFromScreenshot,
  startClipboardImageRead
} from "../services/strava-ocr.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function playSoftBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    setTimeout(() => ctx.close(), 300);
  } catch (_) {
    // Sem áudio disponível
  }
}

const EQUIP_OPTIONS = [
  { id: "chair_or_bed", label: "Cadeira/Cama" },
  { id: "table", label: "Mesa" },
  { id: "door_towel", label: "Toalha na Porta" }
];

const EQUIP_LABELS = {
  none: "Chão",
  wall: "Parede",
  chair_or_bed: "Cadeira/Cama",
  table: "Mesa",
  door_towel: "Toalha na Porta"
};

function isFavExercise(exerciseId, state) {
  const canon = resolveCanonicalExercise(exerciseId)?.id || exerciseId;
  return (state.settings?.favorite_exercise_ids || []).includes(canon);
}

export function renderMoveView(container, ctx) {
  const { state, today, uiState, actions } = ctx;
  const sub = uiState.moveSubTab === "run" ? "run" : "workout";
  const weekMove = getWeeklyMoveProgress(today, state);

  const sel = uiState.workoutSelector || {
    focus: "auto",
    durationMin: 25,
    energy: "normal"
  };
  uiState.workoutSelector = sel;

  const availEquip = new Set(state.settings?.available_equipment || ["none", "wall", "chair_or_bed", "door_towel", "table"]);
  const favExercises = (state.settings?.favorite_exercise_ids || [])
    .map((id) => EXERCISES_BY_ID[id])
    .filter(Boolean);
  const templates = (state.workoutTemplates || []).slice().sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
  const workouts = (state.workouts || []).slice().sort((a, b) => `${b.date} ${b.start_time || ""}`.localeCompare(`${a.date} ${a.start_time || ""}`));
  const runs = (state.runs || []).slice().sort((a, b) => `${b.date} ${b.time || ""}`.localeCompare(`${a.date} ${a.time || ""}`));
  const totalRunKm = runs.reduce((s, r) => s + (Number(r.distance_km) || 0), 0);

  let bodyHtml = "";

  if (sub === "workout") {
    bodyHtml = `
      <!-- CALCULADORA INTELIGENTE PRÉ-TREINO -->
      <section class="card card-workout" aria-label="Calculadora inteligente de calistenia">
        <div class="card-head">
          <div class="card-label">
            <span class="card-icon-badge">${icon("sparkles", 16)}</span>
            Treino Inteligente do Dia
          </div>
          <span class="card-metric tabular">${weekMove.sessions} <span>/ ${weekMove.target} sem.</span></span>
        </div>

        <div class="selector-block">
          <span class="selector-label">Foco Muscular</span>
          <div class="chip-row">
            ${Object.values(FOCUS_PRESETS).map((f) => `
              <button class="chip-btn ${sel.focus === f.id ? "active" : ""}" data-sel-focus="${f.id}">${esc(f.label)}</button>
            `).join("")}
          </div>
        </div>

        <div class="field-grid-2">
          <div class="selector-block">
            <span class="selector-label">Duração</span>
            <div class="chip-row">
              ${[15, 25, 40].map((m) => `
                <button class="chip-btn tabular ${sel.durationMin === m ? "active" : ""}" style="flex:1;padding:8px 6px;" data-sel-dur="${m}">${m}m</button>
              `).join("")}
            </div>
          </div>

          <div class="selector-block">
            <span class="selector-label">Energia Hoje</span>
            <div class="chip-row">
              ${[
                { id: "light", label: "Leve" },
                { id: "normal", label: "Normal" },
                { id: "hard", label: "Puxado" }
              ].map((en) => `
                <button class="chip-btn ${sel.energy === en.id ? "active" : ""}" style="flex:1;padding:8px 6px;" data-sel-energy="${en.id}">${en.label}</button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="selector-block">
          <span class="selector-label">Equipamento em Casa (Chão e Parede sempre incluídos)</span>
          <div class="chip-row">
            ${EQUIP_OPTIONS.map((eq) => `
              <button class="chip-btn ${availEquip.has(eq.id) ? "active" : ""}" data-toggle-equip="${eq.id}">
                ${availEquip.has(eq.id) ? icon("check", 14) : ""} ${esc(eq.label)}
              </button>
            `).join("")}
          </div>
        </div>

        <button class="btn btn-solid" style="--accent:var(--c-workout)" data-action="generate-smart-workout">
          ${icon("play", 15)} Calcular Treino (${sel.durationMin} min)
        </button>
      </section>

      <!-- EXERCÍCIOS FAVORITOS (PRIORIZADOS NA CALCULADORA) -->
      <section class="card card-reading" aria-label="Exercícios favoritos">
        <div class="card-head">
          <div class="card-label">
            <span class="card-icon-badge">${icon("starFilled", 15)}</span>
            Exercícios Favoritos
          </div>
          <button class="btn btn-sm btn-accent" data-action="open-favorites-manager">
            ${icon("search", 14)} Gerir (${EXERCISES_DB.length})
          </button>
        </div>
        ${favExercises.length > 0 ? `
          <div class="list-stack">
            ${favExercises.map((ex) => `
              <div class="log-item">
                <div class="sub-banner-info">
                  <div class="sub-banner-title">${esc(ex.name)}</div>
                  <div class="sub-banner-meta tabular">Nível ${ex.tier} · ${esc(EQUIP_LABELS[ex.equipment] || ex.equipment)} · Prioridade na calculadora</div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                  <button class="help-btn" data-action="open-guide" data-ex-id="${esc(ex.id)}" aria-label="Ver guia do exercício">
                    ${icon("help", 18)}
                  </button>
                  <button class="fav-btn active" data-action="toggle-fav" data-ex-id="${esc(ex.id)}" aria-label="Remover favorito">
                    ${icon("starFilled", 17)}
                  </button>
                </div>
              </div>
            `).join("")}
          </div>
        ` : `<div class="empty-state">Marca exercícios com estrela para a calculadora os priorizar nos teus treinos.</div>`}
      </section>

      <!-- ROTINAS GUARDADAS -->
      <section class="card card-workout">
        <div class="card-head">
          <div class="card-label">Rotinas Guardadas</div>
          <button class="btn btn-sm btn-accent" data-action="create-template">${icon("plus", 15)} Nova</button>
        </div>
        <div class="list-stack">
          ${templates.map((t) => `
            <div class="log-item">
              <div class="sub-banner-info">
                <div class="sub-banner-title">${esc(t.name)}</div>
                <div class="sub-banner-meta tabular">${(t.exercises || []).length} exercícios · ~${Number(t.estimated_min || 25)} min</div>
              </div>
              <button class="btn btn-sm" data-action="start-workout" data-template-id="${esc(t.id)}">
                ${icon("play", 13)} Abrir
              </button>
            </div>
          `).join("")}
        </div>
      </section>

      <!-- HISTÓRICO -->
      <section class="card card-workout">
        <div class="card-head">
          <div class="card-label">Histórico de Calistenia</div>
          <span class="card-metric tabular">${workouts.length} <span>sessões</span></span>
        </div>
        ${workouts.length > 0 ? `
          <div class="list-stack">
            ${workouts.slice(0, 10).map((w) => `
              <div class="log-item">
                <div class="sub-banner-info">
                  <div class="sub-banner-title">${esc(w.title || "Treino")}</div>
                  <div class="sub-banner-meta tabular">${esc(w.date)} · ${formatDuration(w.duration_sec)} · ${(w.exercises || []).length} exerc.</div>
                </div>
                <button class="icon-btn" style="width:38px;height:38px;" data-action="delete-workout" data-id="${esc(w.id)}" aria-label="Apagar treino">
                  ${icon("trash", 15)}
                </button>
              </div>
            `).join("")}
          </div>
        ` : `<div class="empty-state">Usa o calculador inteligente acima para gerar o teu primeiro treino adaptado.</div>`}
      </section>
    `;
  } else {
    bodyHtml = `
      <!-- CARTÃO CLEAN STRAVA (COLAR PRINT + FOTOTECA) -->
      <section class="card card-run">
        <div class="card-head">
          <div class="card-label">
            <span class="card-icon-badge">${icon("run", 16)}</span>
            Importar Corrida Strava
          </div>
          <span class="card-metric tabular">${totalRunKm.toFixed(1).replace(".", ",")} <span>km total</span></span>
        </div>

        <div class="strava-import-grid">
          <button class="strava-tile primary" data-action="direct-paste-strava">
            ${icon("clipboard", 18)} Colar Print
          </button>
          <button class="strava-tile" data-action="open-strava-gallery">
            ${icon("image", 18)} Fototeca
          </button>
        </div>

        <button class="text-link-btn" data-action="open-run-manual">
          ${icon("plus", 14)} Introduzir valores manualmente
        </button>
      </section>

      <section class="card card-run">
        <div class="card-head">
          <div class="card-label">Corridas Registadas</div>
          <span class="card-metric tabular">${runs.length} <span>corridas</span></span>
        </div>
        ${runs.length > 0 ? `
          <div class="list-stack">
            ${runs.slice(0, 15).map((r) => `
              <div class="log-item">
                <div class="sub-banner-info">
                  <div class="sub-banner-title">${esc(r.title || "Corrida")}</div>
                  <div class="sub-banner-meta tabular">${esc(r.date)} · <strong>${Number(r.distance_km).toFixed(2).replace(".", ",")} km</strong> · ${formatPace(r.pace_sec_per_km)} /km · ${formatDuration(r.duration_sec)}${r.elevation_m ? ` · +${r.elevation_m}m` : ""}</div>
                </div>
                <button class="icon-btn" style="width:38px;height:38px;" data-action="delete-run" data-id="${esc(r.id)}" aria-label="Apagar corrida">
                  ${icon("trash", 15)}
                </button>
              </div>
            `).join("")}
          </div>
        ` : `<div class="empty-state">Copia o print do resumo no Strava e toca em <strong>Colar Print</strong>.</div>`}
      </section>
    `;
  }

  container.innerHTML = `
    <div class="segmented segmented-2" role="tablist">
      <button class="seg-btn ${sub === "workout" ? "active" : ""}" data-sub="workout" data-accent="workout">${icon("dumbbell", 15)} Calistenia</button>
      <button class="seg-btn ${sub === "run" ? "active" : ""}" data-sub="run" data-accent="run">${icon("run", 15)} Corrida</button>
    </div>

    ${bodyHtml}
  `;

  container.onclick = (e) => {
    const seg = e.target.closest("[data-sub]");
    if (seg) {
      uiState.moveSubTab = seg.dataset.sub;
      actions.rerender();
      return;
    }
    const focusBtn = e.target.closest("[data-sel-focus]");
    if (focusBtn) {
      sel.focus = focusBtn.dataset.selFocus;
      actions.rerender();
      return;
    }
    const durBtn = e.target.closest("[data-sel-dur]");
    if (durBtn) {
      sel.durationMin = Number(durBtn.dataset.selDur);
      actions.rerender();
      return;
    }
    const enBtn = e.target.closest("[data-sel-energy]");
    if (enBtn) {
      sel.energy = enBtn.dataset.selEnergy;
      actions.rerender();
      return;
    }
    const eqBtn = e.target.closest("[data-toggle-equip]");
    if (eqBtn) {
      const id = eqBtn.dataset.toggleEquip;
      const cur = new Set(state.settings?.available_equipment || ["none", "wall"]);
      if (cur.has(id)) cur.delete(id);
      else cur.add(id);
      cur.add("none");
      cur.add("wall");
      state.settings.available_equipment = Array.from(cur);
      actions.commitState("");
      return;
    }

    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "generate-smart-workout") {
      const plan = generateSmartWorkout({
        focus: sel.focus,
        durationMin: sel.durationMin,
        energy: sel.energy,
        equipment: state.settings?.available_equipment
      }, state, today);
      actions.openSmartPreviewSheet(plan);
    } else if (act === "open-favorites-manager") {
      actions.openFavoritesManagerSheet();
    } else if (act === "open-guide") {
      actions.openExerciseGuide(btn.dataset.exId, "workout");
    } else if (act === "toggle-fav") {
      actions.toggleFavoriteExercise(btn.dataset.exId);
    } else if (act === "start-workout") {
      actions.openWorkoutSheet(btn.dataset.templateId);
    } else if (act === "create-template") {
      actions.openCreateTemplateSheet();
    } else if (act === "delete-workout") {
      actions.deleteItem("workouts", btn.dataset.id, "Treino removido");
    } else if (act === "direct-paste-strava") {
      // Invoca clipboard.read() sincronamente na 1.ª linha do handler de clique (requisito Safari iOS)
      const clipPromise = startClipboardImageRead();
      actions.openRunImportSheet({ clipboardPromise: clipPromise, startManual: false });
    } else if (act === "open-strava-gallery") {
      actions.openRunImportSheet({ triggerGallery: true, startManual: false });
    } else if (act === "open-run-manual") {
      actions.openRunImportSheet({ startManual: true });
    } else if (act === "delete-run") {
      actions.deleteItem("runs", btn.dataset.id, "Corrida removida");
    }
  };
}

/** Pré-Visualização do Treino Calculado com botão 1-toque "Trocar exercício" */
export function showSmartPreviewSheet(initialPlan, ctx) {
  const { state, openSheet, closeSheet } = ctx;
  let plan = initialPlan;

  function unitLabel(unit) {
    if (unit === "sec") return "seg";
    if (unit === "reps_per_side") return "reps/lado";
    return "reps";
  }

  function renderPanel(panel) {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div>
          <h2 class="sheet-title">${esc(plan.title)}</h2>
          <div class="sub-banner-meta tabular">Tempo estimado exato: <strong>~${plan.estimated_min} min</strong> · ${plan.slots.length} exercícios</div>
        </div>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close" aria-label="Fechar">${icon("close", 18)}</button>
      </div>

      <div class="list-stack">
        ${plan.slots.map((sl, idx) => {
          const fav = isFavExercise(sl.exercise_id, state);
          return `
          <div class="exercise-item">
            <div class="exercise-head">
              <div style="min-width:0;">
                <div class="exercise-name">${idx + 1}. ${esc(sl.name)}</div>
                <div class="exercise-prev tabular">
                  <strong>${sl.sets} × ${sl.target} ${unitLabel(sl.unit)}</strong> · descanso ${sl.rest_sec}s
                </div>
                <div class="synergy-badge" style="margin-top:6px;--accent:${sl.is_favorite_match ? "var(--c-reading)" : "var(--c-workout)"};--accent-tint:${sl.is_favorite_match ? "var(--c-reading-tint)" : "var(--c-workout-tint)"};">
                  ${sl.is_favorite_match ? icon("starFilled", 12) : ""} ${esc(sl.reason)}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <button class="help-btn" data-act="guide" data-ex-id="${esc(sl.exercise_id)}" aria-label="Ver guia técnico">
                  ${icon("help", 18)}
                </button>
                <button class="fav-btn ${fav ? "active" : ""}" data-act="toggle-fav" data-ex-id="${esc(sl.exercise_id)}" aria-label="${fav ? "Remover dos favoritos" : "Marcar como favorito"}">
                  ${icon(fav ? "starFilled" : "star", 17)}
                </button>
                ${(sl.alternates || []).length > 1 ? `
                  <button class="btn btn-sm" style="flex-shrink:0;min-height:44px;" data-act="swap" data-idx="${idx}" aria-label="Trocar exercício">
                    ${icon("swap", 15)} Trocar
                  </button>
                ` : ""}
              </div>
            </div>
            <div class="exercise-prev" style="color:var(--text-secondary)">${esc(sl.cue)}</div>
          </div>
          `;
        }).join("")}
      </div>

      <button class="btn btn-solid" style="--accent:var(--c-workout)" data-act="begin">
        ${icon("play", 16)} Começar Treino Agora
      </button>
    `;

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "close") {
        closeSheet();
      } else if (act === "guide") {
        ctx.actions.openExerciseGuide(btn.dataset.exId, "workout");
      } else if (act === "toggle-fav") {
        ctx.actions.toggleFavoriteExercise(btn.dataset.exId);
        renderPanel(panel);
      } else if (act === "swap") {
        const idx = Number(btn.dataset.idx);
        plan = swapWorkoutExercise(plan, idx, state);
        renderPanel(panel);
      } else if (act === "begin") {
        // Converte o plano calculado para formato de execução ativa
        const dynamicTpl = {
          id: plan.id,
          name: plan.title,
          rest_sec: plan.rest_sec,
          isSmart: true,
          exercises: plan.slots.map((sl) => ({
            exercise_id: sl.exercise_id,
            name: sl.name,
            target_sets: sl.sets,
            prescribed_target: sl.target,
            rep_min: sl.range[0],
            rep_max: sl.range[1],
            unit: sl.unit === "sec" ? "seg" : sl.unit === "reps_per_side" ? "reps/lado" : "reps",
            cue: sl.cue,
            reason: sl.reason
          }))
        };
        showWorkoutSheet(dynamicTpl, ctx);
      }
    };
  }

  openSheet((panel) => renderPanel(panel));
}

/** Folha Interativa de Treino Ativo + Transição Imediata para Retorno à Calma */
export function showWorkoutSheet(templateOrId, ctx) {
  const { state, openSheet, closeSheet, commitState, showToast } = ctx;
  const tpl = typeof templateOrId === "object" && templateOrId !== null
    ? templateOrId
    : ((state.workoutTemplates || []).find((t) => t.id === templateOrId) || state.workoutTemplates[0]);
  if (!tpl) return;

  const startedAt = Date.now();
  const restDefault = Number(tpl.rest_sec) || Number(state.settings?.default_rest_sec) || 75;
  let restRemaining = 0;
  let restInterval = null;
  let feeling = "good";

  const workingExercises = (tpl.exercises || []).map((ex) => {
    const lastPerf = getLastExercisePerformance(ex.exercise_id, state);
    const canProgress = !tpl.isSmart && shouldSuggestProgression(ex, lastPerf);
    const numSets = Math.max(1, Number(ex.target_sets) || 3);
    const sets = [];
    for (let i = 0; i < numSets; i++) {
      const val = ex.prescribed_target
        ? Number(ex.prescribed_target)
        : (lastPerf && lastPerf.sets[i] ? Number(lastPerf.sets[i].reps) : Number(ex.rep_min) || 8);
      sets.push({ reps: val, completed: false });
    }
    const prevSummary = ex.reason
      ? `${ex.reason}${lastPerf ? ` · Última (${lastPerf.date}): ${lastPerf.sets.map((s) => s.reps).join("/")}` : ""}`
      : (lastPerf
        ? `Última vez (${lastPerf.date}): ${lastPerf.sets.map((s) => s.reps).join(" / ")} ${ex.unit || "reps"}`
        : `Alvo: ${numSets} × ${ex.rep_min || 8}–${ex.rep_max || 12} ${ex.unit || "reps"}`);

    return {
      exercise_id: ex.exercise_id,
      name: ex.name,
      unit: ex.unit || "reps",
      cue: ex.cue || "",
      next_variation: ex.next_variation || "",
      canProgress,
      prevSummary,
      sets
    };
  });

  function clearTimer() {
    if (restInterval) {
      clearInterval(restInterval);
      restInterval = null;
    }
  }

  function renderPanel(panel) {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">${esc(tpl.name)}</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close" aria-label="Fechar">${icon("close", 18)}</button>
      </div>

      <div class="timer-bar" style="--accent:var(--c-workout);--accent-border:var(--c-workout-border);">
        <div>
          <div class="sub-banner-meta">Descanso entre séries</div>
          <div class="timer-digits tabular" id="rest-display">${restRemaining > 0 ? formatClockMMSS(restRemaining) : "Pronto"}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-sm" data-act="rest-plus">+15s</button>
          <button class="btn btn-sm" data-act="rest-skip">Saltar</button>
        </div>
      </div>

      <div class="list-stack">
        ${workingExercises.map((ex, ei) => {
          const canon = resolveCanonicalExercise(ex.exercise_id);
          const fav = canon ? isFavExercise(canon.id, state) : false;
          return `
          <div class="exercise-item">
            <div class="exercise-head">
              <div style="min-width:0;">
                <div class="exercise-name">${esc(ex.name)}</div>
                <div class="exercise-prev">${esc(ex.prevSummary)}</div>
                ${ex.cue ? `<div class="exercise-prev" style="color:var(--text-secondary)">${esc(ex.cue)}</div>` : ""}
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <button class="help-btn" data-act="guide" data-ei="${ei}" aria-label="Ver guia do exercício">
                  ${icon("help", 18)}
                </button>
                ${canon ? `
                  <button class="fav-btn ${fav ? "active" : ""}" data-act="toggle-fav" data-ex-id="${esc(canon.id)}" aria-label="${fav ? "Remover favorito" : "Favoritar exercício"}">
                    ${icon(fav ? "starFilled" : "star", 17)}
                  </button>
                ` : ""}
              </div>
            </div>
            ${ex.canProgress && ex.next_variation ? `
              <div class="synergy-badge" style="--accent:var(--c-workout);--accent-tint:var(--c-workout-tint);">
                ${icon("arrowUp", 14)} Pronto para subir: ${esc(ex.next_variation)}
              </div>
            ` : ""}
            ${ex.sets.map((s, si) => `
              <div class="set-row ${s.completed ? "done" : ""}">
                <div class="set-num tabular">S${si + 1}</div>
                <input type="number" inputmode="numeric" min="1" max="300" value="${s.reps}" data-ei="${ei}" data-si="${si}" aria-label="Valor série ${si + 1}" />
                <button class="set-check ${s.completed ? "checked" : ""}" data-act="toggle-set" data-ei="${ei}" data-si="${si}" aria-label="Concluir série">
                  ${icon("check", 18)}
                </button>
              </div>
            `).join("")}
          </div>
          `;
        }).join("")}
      </div>

      <div class="field">
        <label>Sensação geral do treino (calibra o próximo treino)</label>
        <div class="segmented">
          <button class="seg-btn ${feeling === "easy" ? "active" : ""}" data-feel="easy" data-accent="workout">Fácil</button>
          <button class="seg-btn ${feeling === "good" ? "active" : ""}" data-feel="good" data-accent="workout">Certo</button>
          <button class="seg-btn ${feeling === "hard" ? "active" : ""}" data-feel="hard" data-accent="run">Puxado</button>
        </div>
      </div>

      ${workingExercises.some((ex) => resolveCanonicalExercise(ex.exercise_id)) ? `
        <div class="field">
          <label>Gostaste de algum exercício? Marca como favorito:</label>
          <div class="chip-row">
            ${workingExercises.map((ex) => {
              const canon = resolveCanonicalExercise(ex.exercise_id);
              if (!canon) return "";
              const fav = isFavExercise(canon.id, state);
              return `
                <button class="fav-chip ${fav ? "active" : ""}" data-act="toggle-fav" data-ex-id="${esc(canon.id)}">
                  ${icon(fav ? "starFilled" : "star", 14)} ${esc(ex.name.split(" (")[0])}
                </button>
              `;
            }).join("")}
          </div>
        </div>
      ` : ""}

      <button class="btn btn-solid" style="--accent:var(--c-workout)" data-act="finish">
        ${icon("check", 18)} Concluir Treino (+${Number(state.settings?.workout_water_bonus_ml || 350)} mL água)
      </button>
    `;

    panel.oninput = (e) => {
      const inp = e.target.closest("input[data-ei]");
      if (!inp) return;
      const ei = Number(inp.dataset.ei);
      const si = Number(inp.dataset.si);
      workingExercises[ei].sets[si].reps = Math.max(0, Number(inp.value) || 0);
    };

    panel.onclick = (e) => {
      const feelBtn = e.target.closest("[data-feel]");
      if (feelBtn) {
        feeling = feelBtn.dataset.feel;
        renderPanel(panel);
        return;
      }
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "close") {
        clearTimer();
        closeSheet();
      } else if (act === "guide") {
        const exObj = workingExercises[Number(btn.dataset.ei)];
        if (exObj) ctx.actions.openExerciseGuide(exObj, "workout");
      } else if (act === "toggle-fav") {
        ctx.actions.toggleFavoriteExercise(btn.dataset.exId);
        renderPanel(panel);
      } else if (act === "toggle-set") {
        const ei = Number(btn.dataset.ei);
        const si = Number(btn.dataset.si);
        const setObj = workingExercises[ei].sets[si];
        setObj.completed = !setObj.completed;
        if (setObj.completed) {
          restRemaining = restDefault;
          startRestLoop(panel);
        }
        renderPanel(panel);
      } else if (act === "rest-plus") {
        restRemaining = Math.max(0, restRemaining) + 15;
        startRestLoop(panel);
        updateRestDisplay(panel);
      } else if (act === "rest-skip") {
        restRemaining = 0;
        clearTimer();
        updateRestDisplay(panel);
      } else if (act === "finish") {
        clearTimer();
        const durationSec = Math.max(60, Math.round((Date.now() - startedAt) / 1000));
        const completedAny = workingExercises.some((ex) => ex.sets.some((s) => s.completed));
        const finalExercises = workingExercises.map((ex) => ({
          exercise_id: ex.exercise_id,
          name: ex.name,
          sets: ex.sets.map((s) => ({ reps: s.reps, completed: completedAny ? s.completed : true }))
        }));
        const wkId = newId("wk");
        state.workouts.push({
          id: wkId,
          date: todayIso(),
          start_time: nowTimeHM(),
          duration_sec: durationSec,
          template_id: tpl.id,
          title: tpl.name,
          feeling,
          exercises: finalExercises,
          updated_at: Date.now()
        });
        commitState("Treino guardado! Meta de água ajustada.");
        // Abre imediatamente o Retorno à Calma Inteligente calculado para os músculos usados
        const cooldownPlan = generatePostWorkoutMobility(finalExercises);
        showDynamicMobilitySheet(cooldownPlan, { linkedWorkoutId: wkId }, ctx);
      }
    };
  }

  function updateRestDisplay(panel) {
    const el = panel.querySelector("#rest-display");
    if (el) el.textContent = restRemaining > 0 ? formatClockMMSS(restRemaining) : "Pronto";
  }

  function startRestLoop(panel) {
    clearTimer();
    restInterval = setInterval(() => {
      restRemaining -= 1;
      if (restRemaining <= 0) {
        restRemaining = 0;
        clearTimer();
        playSoftBeep();
        showToast("Descanso concluído — próxima série");
      }
      updateRestDisplay(panel);
    }, 1000);
  }

  openSheet((panel) => renderPanel(panel), () => clearTimer());
}

/** Folha para criar nova rotina personalizada */
export function showCreateTemplateSheet(ctx) {
  const { state, openSheet, closeSheet, commitState } = ctx;
  openSheet((panel) => {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Nova Rotina em Casa</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close">${icon("close", 18)}</button>
      </div>
      <div class="field">
        <label for="tpl-name">Nome da rotina</label>
        <input id="tpl-name" type="text" placeholder="Ex.: Calistenia Superior Casa" />
      </div>
      <div class="field-grid-2">
        <div class="field">
          <label for="tpl-min">Duração est. (min)</label>
          <input id="tpl-min" type="number" inputmode="numeric" value="20" />
        </div>
        <div class="field">
          <label for="tpl-rest">Descanso (seg)</label>
          <input id="tpl-rest" type="number" inputmode="numeric" value="75" />
        </div>
      </div>
      <div class="field">
        <label for="tpl-exs">Exercícios (1 por linha)</label>
        <textarea id="tpl-exs" rows="4" placeholder="Flexões&#10;Agachamento&#10;Prancha Abdominal"></textarea>
      </div>
      <button class="btn btn-solid" style="--accent:var(--c-workout)" data-act="save">${icon("check", 16)} Guardar Rotina</button>
    `;
    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      if (btn.dataset.act === "close") return closeSheet();
      if (btn.dataset.act === "save") {
        const name = panel.querySelector("#tpl-name").value.trim();
        const lines = panel.querySelector("#tpl-exs").value.split("\n").map((l) => l.trim()).filter(Boolean);
        if (!name || lines.length === 0) return;
        state.workoutTemplates.push({
          id: newId("tpl"),
          name,
          category: "custom",
          estimated_min: Math.max(5, Number(panel.querySelector("#tpl-min").value) || 20),
          rest_sec: Math.max(15, Number(panel.querySelector("#tpl-rest").value) || 75),
          sort_order: state.workoutTemplates.length + 1,
          exercises: lines.map((exName, idx) => ({
            exercise_id: `custom_${Date.now()}_${idx}`,
            name: exName,
            level: 1,
            target_sets: 3,
            rep_min: 8,
            rep_max: 12,
            unit: "reps",
            cue: ""
          })),
          updated_at: Date.now()
        });
        closeSheet();
        commitState("Rotina criada");
      }
    };
  });
}

/** Folha Clean Strava: `Colar Print` (Clipboard API + Paste Event) + `Fototeca` + Manual Expansível */
export function showRunImportSheet(opts = {}, ctx) {
  const { state, openSheet, closeSheet, commitState } = ctx;
  const startManual = !!opts.startManual;
  let formExpanded = startManual;
  let source = startManual ? "manual" : "strava_ocr";

  let pasteHandler = null;
  function detachPaste() {
    if (pasteHandler) {
      document.removeEventListener("paste", pasteHandler);
      pasteHandler = null;
    }
  }

  openSheet((panel) => {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Corrida Strava</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close" aria-label="Fechar">${icon("close", 18)}</button>
      </div>

      <div class="strava-import-grid">
        <button class="strava-tile primary" data-act="paste-clipboard">
          ${icon("clipboard", 18)} Colar Print
        </button>
        <label class="strava-tile" for="strava-file">
          ${icon("image", 18)} Fototeca
          <input id="strava-file" type="file" accept="image/*" style="display:none;" />
        </label>
      </div>

      <div id="paste-fallback-wrap" style="display:none;">
        <div id="paste-zone" class="paste-catcher" contenteditable="true" role="textbox" aria-label="Toca aqui e escolhe Colar">
          Toca aqui e escolhe "Colar" para ler o print
        </div>
      </div>

      <div id="ocr-status" class="status-box" style="display:none;"></div>

      ${!formExpanded ? `
        <button id="expand-manual-btn" class="text-link-btn" data-act="expand-manual">
          ${icon("plus", 14)} Introduzir valores manualmente
        </button>
      ` : ""}

      <div id="run-fields-wrap" class="list-stack" style="display:${formExpanded ? "flex" : "none"};">
        <div class="field">
          <label for="run-title">Título</label>
          <input id="run-title" type="text" value="Corrida" />
        </div>

        <div class="field-grid-2">
          <div class="field">
            <label for="run-km">Distância (km)</label>
            <input id="run-km" type="text" inputmode="decimal" placeholder="Ex.: 5,42" />
          </div>
          <div class="field">
            <label for="run-time">Tempo (mm:ss ou h:mm:ss)</label>
            <input id="run-time" type="text" placeholder="Ex.: 29:38" />
          </div>
        </div>

        <div class="field-grid-2">
          <div class="field">
            <label for="run-elev">Elevação D+ (m)</label>
            <input id="run-elev" type="number" inputmode="numeric" value="0" />
          </div>
          <div class="field">
            <label for="run-date">Data</label>
            <input id="run-date" type="date" value="${todayIso()}" />
          </div>
        </div>

        <div id="run-pace-preview" class="status-box tabular">Pace estimado: --:-- /km</div>

        <button class="btn btn-solid" style="--accent:var(--c-run)" data-act="save-run">
          ${icon("check", 16)} Guardar Corrida (+${Number(state.settings?.run_water_bonus_ml || 500)} mL água)
        </button>
      </div>
    `;

    const statusEl = panel.querySelector("#ocr-status");
    const fieldsWrap = panel.querySelector("#run-fields-wrap");
    const fallbackWrap = panel.querySelector("#paste-fallback-wrap");

    function revealForm() {
      fieldsWrap.style.display = "flex";
      const expBtn = panel.querySelector("#expand-manual-btn");
      if (expBtn) expBtn.style.display = "none";
    }

    function updatePacePreview() {
      const km = parseFloat(panel.querySelector("#run-km").value.replace(",", ".")) || 0;
      const sec = parseDurationInput(panel.querySelector("#run-time").value);
      const preview = panel.querySelector("#run-pace-preview");
      preview.className = "status-box tabular";
      if (km > 0 && sec > 0) {
        preview.textContent = `Pace calculado: ${formatPace(sec / km)} /km · ${formatDuration(sec)}`;
      } else {
        preview.textContent = "Pace estimado: --:-- /km";
      }
    }

    async function processImageBlob(blob) {
      fallbackWrap.style.display = "none";
      statusEl.style.display = "block";
      statusEl.className = "status-box";
      statusEl.textContent = "A preparar imagem...";
      try {
        const parsed = await extractRunFromScreenshot(blob, (p) => {
          statusEl.textContent = `${p.status} (${Math.round((p.progress || 0) * 100)}%)`;
        });
        revealForm();
        if (parsed.distance_km > 0) panel.querySelector("#run-km").value = String(parsed.distance_km).replace(".", ",");
        if (parsed.duration_sec > 0) {
          const m = Math.floor(parsed.duration_sec / 60);
          const s = parsed.duration_sec % 60;
          panel.querySelector("#run-time").value = `${m}:${String(s).padStart(2, "0")}`;
        }
        if (parsed.elevation_m > 0) panel.querySelector("#run-elev").value = String(parsed.elevation_m);
        source = "strava_ocr";
        updatePacePreview();
        if (parsed.confidence === "low") {
          statusEl.className = "status-box err";
          statusEl.textContent = "Leitura parcial do print — confirma os valores abaixo.";
        } else {
          statusEl.className = "status-box ok";
          statusEl.textContent = "Print lido com sucesso! Confirma em 1 toque abaixo.";
        }
      } catch (err) {
        revealForm();
        statusEl.className = "status-box err";
        statusEl.textContent = `Erro ao ler print (${err.message || "OCR"}). Podes preencher abaixo.`;
      }
    }

    async function consumeClipboardPromise(promise) {
      statusEl.style.display = "block";
      statusEl.className = "status-box";
      statusEl.textContent = "A ler área de transferência...";
      try {
        const blob = await promise;
        await processImageBlob(blob);
      } catch (_) {
        statusEl.className = "status-box";
        statusEl.textContent = "Usa a caixa abaixo (toca e escolhe 'Colar') ou escolhe da Fototeca.";
        fallbackWrap.style.display = "block";
        const pz = panel.querySelector("#paste-zone");
        if (pz) pz.focus();
      }
    }

    panel.querySelector("#run-km").oninput = updatePacePreview;
    panel.querySelector("#run-time").oninput = updatePacePreview;

    const fileInput = panel.querySelector("#strava-file");
    fileInput.onchange = () => {
      const f = fileInput.files && fileInput.files[0];
      if (f) processImageBlob(f);
    };

    pasteHandler = (ev) => {
      const imgFile = extractImageFromPasteEvent(ev);
      if (imgFile) {
        ev.preventDefault();
        processImageBlob(imgFile);
      }
    };
    document.addEventListener("paste", pasteHandler);

    if (opts.clipboardPromise) {
      consumeClipboardPromise(opts.clipboardPromise);
    } else if (opts.triggerGallery) {
      setTimeout(() => fileInput.click(), 80);
    }

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "close") {
        detachPaste();
        closeSheet();
      } else if (act === "paste-clipboard") {
        // Chamada síncrona direta ao Clipboard API dentro do click no Safari iOS
        const p = startClipboardImageRead();
        consumeClipboardPromise(p);
      } else if (act === "expand-manual") {
        source = "manual";
        revealForm();
        panel.querySelector("#run-km").focus();
      } else if (act === "save-run") {
        const km = parseFloat(panel.querySelector("#run-km").value.replace(",", ".")) || 0;
        const durationSec = parseDurationInput(panel.querySelector("#run-time").value);
        if (km <= 0 || durationSec <= 0) {
          const p = panel.querySelector("#run-pace-preview");
          p.className = "status-box err";
          p.textContent = "Introduz a distância (ex.: 5,4) e o tempo (ex.: 29:38).";
          return;
        }
        const savedRun = {
          id: newId("run"),
          date: panel.querySelector("#run-date").value || todayIso(),
          time: nowTimeHM(),
          title: panel.querySelector("#run-title").value.trim() || "Corrida",
          distance_km: Math.round(km * 100) / 100,
          duration_sec: durationSec,
          pace_sec_per_km: Math.round(durationSec / km),
          elevation_m: Math.max(0, Number(panel.querySelector("#run-elev").value) || 0),
          source,
          notes: "",
          updated_at: Date.now()
        };
        state.runs.push(savedRun);
        detachPaste();
        commitState("Corrida guardada! Meta de água ajustada.");
        // Abre imediatamente o Retorno à Calma Pós-Corrida calculado
        const cooldownPlan = generatePostRunMobility(savedRun);
        showDynamicMobilitySheet(cooldownPlan, { linkedRunId: savedRun.id }, ctx);
      }
    };
  }, () => detachPaste());
}

/**
 * Folha Unificada de Mobilidade Inteligente (Pós-Treino, Pós-Corrida e Matinal · 3–5 min).
 * Apresenta primeiro o resumo opcional ("Iniciar Alongamentos" ou "Saltar") e depois o temporizador guiado.
 */
export function showDynamicMobilitySheet(mobilityPlan, metaLinks = {}, ctx) {
  const { state, openSheet, closeSheet, commitState } = ctx;
  const exercises = mobilityPlan?.exercises || [];
  if (exercises.length === 0) return;

  let mode = metaLinks.autoStart ? "active" : "preview";
  let stepIdx = 0;
  let remaining = exercises[0].duration_sec;
  let running = !!metaLinks.autoStart;
  let waitingToStart = false;
  let intervalId = null;

  function stopTimer() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    running = false;
  }

  function startTick(panel) {
    stopTimer();
    running = true;
    waitingToStart = false;
    intervalId = setInterval(() => {
      remaining -= 1;
      const tEl = panel.querySelector("#mob-timer");
      if (tEl) tEl.textContent = formatClockMMSS(Math.max(0, remaining));
      if (remaining <= 0) {
        playSoftBeep();
        if (stepIdx < exercises.length - 1) {
          // Termina um exercício -> avança e fica PAUSADO para dar tempo de mudar de posição
          stopTimer();
          stepIdx += 1;
          remaining = exercises[stepIdx].duration_sec;
          waitingToStart = true;
          renderPanel(panel);
        } else {
          finishSession();
        }
      }
    }, 1000);
  }

  function finishSession() {
    stopTimer();
    state.mobilityLogs.push({
      id: newId("mob"),
      date: todayIso(),
      time: nowTimeHM(),
      duration_sec: mobilityPlan.total_sec || 240,
      type: mobilityPlan.type || "post_workout",
      exercise_ids: exercises.map((e) => e.id),
      linked_run_id: metaLinks.linkedRunId || null,
      linked_workout_id: metaLinks.linkedWorkoutId || null,
      completed: true,
      updated_at: Date.now()
    });
    closeSheet();
    commitState("Sessão de mobilidade concluída!");
  }

  function renderPanel(panel) {
    if (mode === "preview") {
      const approxMin = Math.max(3, Math.round((mobilityPlan.total_sec || 240) / 60));
      panel.innerHTML = `
        <div class="sheet-handle"></div>
        <div class="sheet-head">
          <div>
            <h2 class="sheet-title">${esc(mobilityPlan.title)}</h2>
            <div class="sub-banner-meta">${esc(mobilityPlan.subtitle)} · <strong class="tabular">~${approxMin} min</strong></div>
          </div>
          <button class="icon-btn" style="width:38px;height:38px;" data-act="skip" aria-label="Saltar">${icon("close", 18)}</button>
        </div>

        <div class="list-stack">
          ${exercises.map((ex, i) => `
            <div class="log-item">
              <div class="sub-banner-info">
                <div class="sub-banner-title">${i + 1}. ${esc(ex.name)}</div>
                <div class="sub-banner-meta">${ex.bilateral ? "Ambos os lados · " : ""}${esc(ex.cue)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                <span class="synergy-badge tabular" style="--accent:var(--c-mobility);--accent-tint:var(--c-mobility-tint);">${ex.duration_sec}s</span>
                <button class="help-btn" data-act="guide" data-mob-id="${esc(ex.id)}" aria-label="Ver guia do alongamento">
                  ${icon("help", 18)}
                </button>
              </div>
            </div>
          `).join("")}
        </div>

        <div class="btn-row">
          <button class="btn btn-solid" style="--accent:var(--c-mobility)" data-act="start-now">
            ${icon("play", 15)} Iniciar Alongamentos
          </button>
          <button class="btn" style="flex:0 0 auto;" data-act="skip">Saltar</button>
        </div>
      `;
    } else {
      const ex = exercises[stepIdx];
      const isLast = stepIdx >= exercises.length - 1;
      const btnLabel = running
        ? "Pausar"
        : (waitingToStart || remaining >= ex.duration_sec ? "Iniciar" : "Retomar");
      panel.innerHTML = `
        <div class="sheet-handle"></div>
        <div class="sheet-head">
          <h2 class="sheet-title">${esc(mobilityPlan.title)}</h2>
          <button class="icon-btn" style="width:38px;height:38px;" data-act="skip" aria-label="Fechar">${icon("close", 18)}</button>
        </div>
        <div class="synergy-badge tabular" style="--accent:var(--c-mobility);--accent-tint:var(--c-mobility-tint);">
          Movimento ${stepIdx + 1} de ${exercises.length}${ex.bilateral ? " · Troca de lado a meio" : ""}
        </div>
        <div class="card card-mobility" style="text-align:center;align-items:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;">
            <div class="exercise-name" style="font-size:17px;">${esc(ex.name)}</div>
            <button class="help-btn" data-act="guide" data-mob-id="${esc(ex.id)}" aria-label="Ver guia do alongamento">
              ${icon("help", 18)}
            </button>
          </div>
          <div class="sub-banner-meta">${esc(ex.cue)}</div>
          <div class="timer-digits tabular" id="mob-timer" style="font-size:44px;margin:8px 0;--accent:var(--c-mobility);">${formatClockMMSS(remaining)}</div>
          ${waitingToStart ? `<div class="sub-banner-meta" style="color:var(--c-mobility);font-weight:600;">Põe-te em posição e carrega em Iniciar</div>` : ""}
          <div class="btn-row" style="width:100%;">
            <button id="mob-toggle-btn" class="btn btn-solid" style="--accent:var(--c-mobility)" data-act="toggle-run">
              ${btnLabel}
            </button>
            <button class="btn" data-act="next-step">${isLast ? "Concluir" : "Seguinte"}</button>
          </div>
        </div>
      `;
    }

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "skip") {
        stopTimer();
        closeSheet();
      } else if (act === "guide") {
        ctx.actions.openExerciseGuide(btn.dataset.mobId, "mobility");
      } else if (act === "start-now") {
        mode = "active";
        stepIdx = 0;
        remaining = exercises[0].duration_sec;
        startTick(panel);
        renderPanel(panel);
      } else if (act === "toggle-run") {
        if (running) {
          stopTimer();
          waitingToStart = false;
          renderPanel(panel);
        } else {
          startTick(panel);
          renderPanel(panel);
        }
      } else if (act === "next-step") {
        stopTimer();
        if (stepIdx < exercises.length - 1) {
          stepIdx += 1;
          remaining = exercises[stepIdx].duration_sec;
          waitingToStart = true;
          renderPanel(panel);
        } else {
          finishSession();
        }
      }
    };
  }

  openSheet((panel) => {
    renderPanel(panel);
    if (mode === "active" && running) startTick(panel);
  }, () => stopTimer());
}

export function showMorningMobilitySheet(ctx) {
  const plan = generateMorningMobility(ctx.state, ctx.today);
  showDynamicMobilitySheet(plan, { autoStart: false }, ctx);
}

export function showPostRunMobilitySheet(runObj, ctx) {
  const plan = generatePostRunMobility(runObj || {});
  showDynamicMobilitySheet(plan, { linkedRunId: runObj?.id || null, autoStart: false }, ctx);
}

/** Folha para explorar e gerir favoritos entre os 55 exercícios da base biomecânica */
export function showFavoritesManagerSheet(ctx) {
  const { state, openSheet, closeSheet, actions } = ctx;
  let zoneFilter = "all";

  const ZONES = [
    { id: "all", label: "Todos" },
    { id: "upper_push", label: "Empurrar" },
    { id: "upper_pull", label: "Puxar" },
    { id: "legs", label: "Pernas" },
    { id: "core", label: "Core" }
  ];

  function renderPanel(panel) {
    const list = EXERCISES_DB.filter((e) => zoneFilter === "all" || e.zone === zoneFilter);
    const favCount = (state.settings?.favorite_exercise_ids || []).length;

    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div>
          <h2 class="sheet-title">Gerir Exercícios Favoritos</h2>
          <div class="sub-banner-meta tabular">${favCount} ${favCount === 1 ? "favorito ativo" : "favoritos ativos"} · priorizados na calculadora</div>
        </div>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close" aria-label="Fechar">${icon("close", 18)}</button>
      </div>

      <div class="chip-row">
        ${ZONES.map((z) => `
          <button class="chip-btn ${zoneFilter === z.id ? "active" : ""}" style="--accent:var(--c-reading);--accent-tint:var(--c-reading-tint);--accent-border:var(--c-reading-border);" data-zone="${z.id}">${z.label}</button>
        `).join("")}
      </div>

      <div class="list-stack">
        ${list.map((ex) => {
          const fav = isFavExercise(ex.id, state);
          return `
            <div class="log-item">
              <div class="sub-banner-info">
                <div class="sub-banner-title">${esc(ex.name)}</div>
                <div class="sub-banner-meta tabular">Nível ${ex.tier} · ${esc(EQUIP_LABELS[ex.equipment] || ex.equipment)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <button class="help-btn" data-act="guide" data-ex-id="${esc(ex.id)}" aria-label="Ver guia do exercício">
                  ${icon("help", 18)}
                </button>
                <button class="fav-btn ${fav ? "active" : ""}" data-act="toggle-fav" data-ex-id="${esc(ex.id)}" aria-label="${fav ? "Remover favorito" : "Favoritar"}">
                  ${icon(fav ? "starFilled" : "star", 17)}
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    panel.onclick = (e) => {
      const zBtn = e.target.closest("[data-zone]");
      if (zBtn) {
        zoneFilter = zBtn.dataset.zone;
        renderPanel(panel);
        return;
      }
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      if (btn.dataset.act === "close") return closeSheet();
      if (btn.dataset.act === "guide") {
        actions.openExerciseGuide(btn.dataset.exId, "workout");
        return;
      }
      if (btn.dataset.act === "toggle-fav") {
        actions.toggleFavoriteExercise(btn.dataset.exId);
        renderPanel(panel);
      }
    };
  }

  openSheet((panel) => renderPanel(panel));
}

/**
 * Modal Empilhado de Guia Visual do Exercício (#guide-root · z-index 60).
 * Mostra diagrama SVG animado (Posição A ↔ B), músculos ativos, guia em 3 passos e link YouTube
 * sem alterar nem fechar #sheet-root (preserva séries e temporizadores a correr).
 */
export function showExerciseGuideModal(itemOrId, accentType, ctx) {
  const { openGuideModal, closeGuideModal } = ctx;
  if (typeof openGuideModal !== "function") return;

  let resolved = null;
  if (typeof itemOrId === "string") {
    resolved = EXERCISES_BY_ID[itemOrId] || MOBILITY_BY_ID[itemOrId] || resolveCanonicalExercise(itemOrId);
  } else if (itemOrId && typeof itemOrId === "object") {
    const id = itemOrId.id || itemOrId.exercise_id;
    resolved = EXERCISES_BY_ID[id] || MOBILITY_BY_ID[id] || resolveCanonicalExercise(id) || itemOrId;
  }
  if (!resolved) return;

  const isMob = accentType === "mobility" || (!!resolved.muscle_relief && !resolved.pattern);
  const guide = getExerciseGuide(resolved);
  const svgDiagram = renderExerciseDiagramSvg(resolved, isMob ? "mobility" : "workout");
  const accentVar = isMob ? "var(--c-mobility)" : "var(--c-workout)";
  const accentTint = isMob ? "var(--c-mobility-tint)" : "var(--c-workout-tint)";
  const accentBorder = isMob ? "var(--c-mobility-border)" : "var(--c-workout-border)";

  const metaLine = isMob
    ? `${resolved.bilateral ? "Ambos os lados" : "Bilateral simultâneo"} · ${resolved.duration_sec || 40}s`
    : (resolved.tier ? `Nível ${resolved.tier} · ${EQUIP_LABELS[resolved.equipment] || resolved.equipment || "Chão"}` : "Exercício personalizado");

  openGuideModal((panel) => {
    panel.style.setProperty("--accent", accentVar);
    panel.style.setProperty("--accent-tint", accentTint);
    panel.style.setProperty("--accent-border", accentBorder);

    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div style="min-width:0;">
          <h2 class="sheet-title">${esc(guide.name)}</h2>
          <div class="sub-banner-meta">${esc(metaLine)}</div>
        </div>
        <button class="icon-btn" style="width:44px;height:44px;" data-guide-act="close" aria-label="Fechar guia">${icon("close", 18)}</button>
      </div>

      <div class="guide-stage">
        ${svgDiagram}
        <div class="guide-stage-legend">
          <span>Sombra: Posição A</span>
          <span>·</span>
          <span>Sólido: Movimento B</span>
        </div>
      </div>

      ${(guide.primaryMuscles.length > 0 || guide.secondaryMuscles.length > 0) ? `
        <div class="muscle-row" aria-label="Músculos trabalhados">
          ${guide.primaryMuscles.map((m) => `<span class="muscle-pill primary">${esc(m)}</span>`).join("")}
          ${guide.secondaryMuscles.map((m) => `<span class="muscle-pill">${esc(m)}</span>`).join("")}
        </div>
      ` : ""}

      <div class="guide-steps">
        <div class="guide-step-card">
          <span class="guide-step-label">1. Posição Inicial</span>
          <div class="guide-step-text">${esc(guide.setup)}</div>
        </div>
        <div class="guide-step-card">
          <span class="guide-step-label">2. Execução &amp; Respiração</span>
          <div class="guide-step-text">${esc(guide.execution)}</div>
        </div>
        <div class="guide-step-card warn">
          <span class="guide-step-label">3. Erro a Evitar</span>
          <div class="guide-step-text">${esc(guide.avoid)}</div>
        </div>
      </div>

      <a class="btn btn-accent" href="${esc(guide.videoUrl)}" target="_blank" rel="noopener noreferrer">
        ${icon("externalLink", 16)} Ver execução em vídeo (YouTube)
      </a>

      <button class="btn btn-solid" style="--accent:${accentVar}" data-guide-act="close">
        ${icon("check", 16)} Entendido
      </button>
    `;

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-guide-act]");
      if (btn && btn.dataset.guideAct === "close") {
        closeGuideModal();
      }
    };
  });
}
