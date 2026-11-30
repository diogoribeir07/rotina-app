/**
 * ewma.js — Algoritmo de Consistência Resiliente (0-100%, inspirado no Loop Habit Tracker).
 * - Média móvel exponencial (α = 0.08): falhar 1 dia nunca volta a 0.
 * - Movimento respeita a frequência semanal (dias de descanso planeados não penalizam).
 * - Modo Dia Difícil protege a consistência com metas mínimas de 2 minutos.
 */

import { DEFAULT_SETTINGS, shiftIsoDate } from "./schema.js";
import {
  computeDailyWaterTarget,
  getDailyReadingSummary,
  getDailyWaterTotal,
  getMobilityOnDate,
  getRunsOnDate,
  getWorkoutsOnDate,
  isHardDay
} from "./synergies.js";

const DEFAULT_ALPHA = 0.08;

export function getStatsStartDate(state) {
  const raw = String(state?.settings?.stats_start_date || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
}

/** Avalia um único dia devolvendo frações [0..1] por pilar + pontuação combinada */
export function evaluateDay(dateIso, state) {
  const s = Object.assign({}, DEFAULT_SETTINGS, state.settings || {});
  const hardDay = isHardDay(dateIso, state);

  // 1. Hidratação
  const waterInfo = computeDailyWaterTarget(dateIso, state);
  const waterMl = getDailyWaterTotal(dateIso, state);
  const waterDenom = hardDay ? waterInfo.creditFloorMl : waterInfo.targetMl;
  const waterRatio = waterDenom > 0 ? Math.min(1, waterMl / waterDenom) : 0;

  // 2. Leitura
  const readSummary = getDailyReadingSummary(dateIso, state);
  const readTargetPages = hardDay
    ? Math.max(1, Number(s.hard_day_reading_pages) || 5)
    : Math.max(1, Number(s.daily_reading_pages_target) || 15);
  const readTargetMin = hardDay ? 5 : 15;
  const readByPages = Math.min(1, readSummary.pages / readTargetPages);
  const readByMin = Math.min(1, readSummary.minutes / readTargetMin);
  const readingRatio = Math.max(readByPages, readByMin);

  // 3. Movimento (Calistenia / Corrida / Mobilidade)
  const hasWorkout = getWorkoutsOnDate(dateIso, state).length > 0;
  const hasRun = getRunsOnDate(dateIso, state).length > 0;
  const hasMobility = getMobilityOnDate(dateIso, state).length > 0;
  const moveDone = hasWorkout || hasRun || (hardDay && hasMobility);

  const hasAnyActivity = waterMl > 0 || readSummary.pages > 0 || readSummary.minutes > 0 || hasWorkout || hasRun || hasMobility || hardDay;

  return {
    date: dateIso,
    hardDay,
    waterMl,
    waterTargetMl: waterInfo.targetMl,
    waterRatio,
    readingPages: readSummary.pages,
    readingMinutes: readSummary.minutes,
    readingRatio,
    hasWorkout,
    hasRun,
    hasMobility,
    moveDone,
    hasAnyActivity
  };
}

/**
 * Calcula o Score de Consistência EWMA (0..100) ao longo de uma janela de dias até `endDateIso`.
 * Dias sem qualquer registo antes do primeiro dia de utilização são ignorados.
 */
export function computeConsistencyScore(state, endDateIso, lookbackDays = 45, alpha = DEFAULT_ALPHA) {
  const statsStart = getStatsStartDate(state);
  const days = [];
  for (let i = lookbackDays - 1; i >= 0; i--) {
    const dIso = shiftIsoDate(endDateIso, -i);
    if (statsStart && dIso < statsStart) continue;
    days.push(evaluateDay(dIso, state));
  }

  const firstActiveIdx = days.findIndex((d) => d.hasAnyActivity);
  if (firstActiveIdx === -1) {
    return { score: 0, activeDaysCount: 0, waterScore: 0, moveScore: 0, readingScore: 0, today: days[days.length - 1] };
  }

  const windowDays = days.slice(firstActiveIdx);
  const weeklyTarget = Math.max(1, Math.min(7, Number(state.settings?.weekly_move_target) || 4));

  // Arranca com baseline realista do primeiro dia para não penalizar o Dia 1
  const first = windowDays[0];
  let waterE = first.waterRatio;
  let readE = first.readingRatio;
  let moveE = first.moveDone ? 1 : 0.7;

  // Janela deslizante de 7 dias para ritmo semanal de movimento (evita penalizar dias de descanso)
  for (let i = 1; i < windowDays.length; i++) {
    const d = windowDays[i];
    const start7 = Math.max(0, i - 6);
    const slice7 = windowDays.slice(start7, i + 1);
    const movesIn7 = slice7.filter((x) => x.moveDone).length;
    const expectedInSlice = Math.max(1, Math.round((weeklyTarget * slice7.length) / 7));
    const weeklyMovePace = Math.min(1, movesIn7 / expectedInSlice);

    if (d.hardDay) {
      // Em Modo Dia Difícil, mínimos atingidos dão crédito pleno; parciais reduzem decaimento para metade
      const wEff = d.waterRatio >= 1 ? 1 : Math.max(waterE * 0.98, d.waterRatio);
      const rEff = d.readingRatio >= 1 ? 1 : Math.max(readE * 0.98, d.readingRatio);
      const mEff = d.moveDone ? 1 : Math.max(moveE * 0.98, weeklyMovePace);
      waterE = (1 - alpha) * waterE + alpha * wEff;
      readE = (1 - alpha) * readE + alpha * rEff;
      moveE = (1 - alpha) * moveE + alpha * mEff;
    } else {
      waterE = (1 - alpha) * waterE + alpha * d.waterRatio;
      readE = (1 - alpha) * readE + alpha * d.readingRatio;
      const moveSignal = d.moveDone ? 1 : weeklyMovePace;
      moveE = (1 - alpha) * moveE + alpha * moveSignal;
    }
  }

  const combined = (waterE * 0.35) + (moveE * 0.35) + (readE * 0.30);
  return {
    score: Math.round(Math.max(0, Math.min(1, combined)) * 100),
    waterScore: Math.round(waterE * 100),
    moveScore: Math.round(moveE * 100),
    readingScore: Math.round(readE * 100),
    activeDaysCount: windowDays.length,
    today: windowDays[windowDays.length - 1]
  };
}

/** Constrói grelha de Heatmap (30 dias por defeito) pintada com a cor própria de cada rotina */
export function buildRoutineHeatmap(state, routineKey, numDays = 30, endDateIso) {
  const statsStart = getStatsStartDate(state);
  const cells = [];
  for (let i = numDays - 1; i >= 0; i--) {
    const date = shiftIsoDate(endDateIso, -i);
    if (statsStart && date < statsStart) {
      cells.push({ date, level: 0, hardDay: false, isToday: i === 0 });
      continue;
    }
    const ev = evaluateDay(date, state);
    let level = 0;

    if (routineKey === "water") {
      if (ev.waterRatio >= 1) level = 3;
      else if (ev.waterRatio >= 0.6) level = 2;
      else if (ev.waterRatio > 0) level = 1;
    } else if (routineKey === "workout") {
      level = ev.hasWorkout ? 3 : 0;
    } else if (routineKey === "run") {
      level = ev.hasRun ? 3 : 0;
    } else if (routineKey === "mobility") {
      level = ev.hasMobility ? 3 : 0;
    } else if (routineKey === "reading") {
      if (ev.readingRatio >= 1) level = 3;
      else if (ev.readingRatio >= 0.5) level = 2;
      else if (ev.readingRatio > 0) level = 1;
    }

    cells.push({
      date,
      level,
      hardDay: ev.hardDay,
      isToday: i === 0
    });
  }
  return cells;
}

/** Resumo métrico exato dos últimos N dias (30 dias por defeito) */
export function compute30DaySummary(state, endDateIso, numDays = 30) {
  const rawStartIso = shiftIsoDate(endDateIso, -(numDays - 1));
  const statsStart = getStatsStartDate(state);
  const startIso = statsStart && statsStart > rawStartIso ? statsStart : rawStartIso;
  const inWindow = (d) => typeof d === "string" && d >= startIso && d <= endDateIso;

  const workouts30d = (state?.workouts || []).filter((w) => w && inWindow(w.date)).length;
  const runsInWin = (state?.runs || []).filter((r) => r && inWindow(r.date));
  const runKm30d = Math.round(runsInWin.reduce((s, r) => s + (Number(r.distance_km) || 0), 0) * 10) / 10;
  const pages30d = (state?.readingLogs || [])
    .filter((l) => l && inWindow(l.date))
    .reduce((s, l) => s + Math.max(0, Number(l.pages_read) || 0), 0);

  const waterByDay = new Map();
  (state?.waterLogs || []).forEach((w) => {
    if (!w || !inWindow(w.date)) return;
    waterByDay.set(w.date, (waterByDay.get(w.date) || 0) + (Number(w.amount_ml) || 0));
  });
  const activeWaterDays = waterByDay.size;
  const totalWater30d = Array.from(waterByDay.values()).reduce((a, b) => a + b, 0);
  const avgWaterMl30d = activeWaterDays > 0 ? Math.round(totalWater30d / activeWaterDays) : 0;

  return {
    startIso,
    endIso: endDateIso,
    days: numDays,
    workouts30d,
    runsCount30d: runsInWin.length,
    runKm30d,
    pages30d,
    avgWaterMl30d,
    activeWaterDays
  };
}
