/**
 * synergies.js — Motor puro de sinergias entre pilares:
 * (a) Meta dinâmica de água (+500 ml corrida / +350 ml calistenia)
 * (b) Sugestão contextual de Mobilidade Pós-Corrida (5 min)
 * (e) Modo Dia Difícil (mínimos de 2 minutos)
 * + Progressão guiada de calistenia e previsão de leitura.
 */

import { DEFAULT_SETTINGS, shiftIsoDate } from "./schema.js";
import { LEGACY_EXERCISE_MAP } from "./workout-calculator.js";

export function isHardDay(date, state) {
  const flag = (state.dailyFlags || []).find((f) => f && (f.date === date || f.id === date));
  return !!(flag && flag.hard_day_mode);
}

export function getRunsOnDate(date, state) {
  return (state.runs || []).filter((r) => r && r.date === date);
}

export function getWorkoutsOnDate(date, state) {
  return (state.workouts || []).filter((w) => w && w.date === date);
}

export function getMobilityOnDate(date, state) {
  return (state.mobilityLogs || []).filter((m) => m && m.date === date && m.completed !== false);
}

export function getDailyWaterTotal(date, state) {
  return (state.waterLogs || [])
    .filter((w) => w && w.date === date)
    .reduce((sum, w) => sum + (Number(w.amount_ml) || 0), 0);
}

export function getDailyReadingSummary(date, state) {
  const logs = (state.readingLogs || []).filter((l) => l && l.date === date);
  const pages = logs.reduce((s, l) => s + Math.max(0, Number(l.pages_read) || 0), 0);
  const minutes = Math.round(logs.reduce((s, l) => s + Math.max(0, Number(l.duration_sec) || 0), 0) / 60);
  return { pages, minutes, sessions: logs.length };
}

/**
 * Sinergia (a): Recalcula meta diária de hidratação com base em corrida/treino e Modo Dia Difícil.
 */
export function computeDailyWaterTarget(date, state) {
  const s = Object.assign({}, DEFAULT_SETTINGS, state.settings || {});
  const baseMl = Math.max(500, Number(s.base_water_ml) || 2000);
  const hardDay = isHardDay(date, state);

  const runsToday = getRunsOnDate(date, state);
  const workoutsToday = getWorkoutsOnDate(date, state);

  if (hardDay) {
    return {
      baseMl,
      runBonusMl: 0,
      workoutBonusMl: 0,
      totalBonusMl: 0,
      targetMl: baseMl,
      creditFloorMl: Math.round(baseMl * 0.75),
      hardDay: true,
      reasons: ["Modo Dia Difícil (meta base sem sobrecarga)"]
    };
  }

  const runBonusMl = runsToday.length > 0 ? Math.max(0, Number(s.run_water_bonus_ml) || 500) : 0;
  const workoutBonusMl = workoutsToday.length > 0 ? Math.max(0, Number(s.workout_water_bonus_ml) || 350) : 0;
  const maxBonus = Math.max(runBonusMl, workoutBonusMl, Number(s.max_water_bonus_ml) || 750);
  const totalBonusMl = Math.min(maxBonus, runBonusMl + workoutBonusMl);

  const reasons = [];
  if (runBonusMl > 0) reasons.push(`+${runBonusMl} ml corrida`);
  if (workoutBonusMl > 0) reasons.push(`+${workoutBonusMl} ml treino`);

  return {
    baseMl,
    runBonusMl,
    workoutBonusMl,
    totalBonusMl,
    targetMl: baseMl + totalBonusMl,
    creditFloorMl: baseMl + totalBonusMl,
    hardDay: false,
    reasons
  };
}

/**
 * Sinergia (b): Mostra cartão contextual de Mobilidade Pós-Corrida (3–5 min)
 * apenas nos dias em que existe corrida registada e ainda não foi concluída mobilidade pós-corrida.
 */
export function getPostRunMobilityState(date, state) {
  const runsToday = getRunsOnDate(date, state);
  const mobilityToday = getMobilityOnDate(date, state);
  const postRunDone = mobilityToday.some((m) => !m.type || m.type === "post_run" || m.linked_run_id);
  const hasRun = runsToday.length > 0;
  const latestRun = hasRun ? runsToday[runsToday.length - 1] : null;
  return {
    showSuggestion: hasRun && !postRunDone,
    hasRun,
    completedToday: postRunDone,
    latestRun,
    linkedRunId: latestRun ? latestRun.id : null
  };
}

/** Estado diário da Mobilidade Matinal ("Acordar o Corpo") */
export function getMorningMobilityState(date, state) {
  const mobilityToday = getMobilityOnDate(date, state);
  const morningDone = mobilityToday.some((m) => m.type === "morning");
  return {
    completedToday: morningDone,
    totalSessionsToday: mobilityToday.length
  };
}

/** Progresso semanal de movimento (Segunda a Domingo da data dada) */
export function getWeeklyMoveProgress(dateIso, state) {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7; // Segunda = 0, Domingo = 6
  const monday = shiftIsoDate(dateIso, -dow);
  const sunday = shiftIsoDate(monday, 6);

  const activeDays = new Set();
  let sessions = 0;

  (state.workouts || []).forEach((w) => {
    if (w && w.date >= monday && w.date <= sunday) {
      activeDays.add(w.date);
      sessions += 1;
    }
  });
  (state.runs || []).forEach((r) => {
    if (r && r.date >= monday && r.date <= sunday) {
      activeDays.add(r.date);
      sessions += 1;
    }
  });

  const target = Math.max(1, Number(state.settings?.weekly_move_target) || 4);
  return {
    monday,
    sunday,
    sessions,
    activeDays: activeDays.size,
    target,
    reached: sessions >= target
  };
}

/** Sugere o próximo plano de calistenia alternando A <-> B */
export function getNextRecommendedTemplate(state) {
  const templates = (state.workoutTemplates || []).slice().sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
  if (templates.length === 0) return null;
  const workouts = (state.workouts || []).slice().sort((a, b) => {
    const ka = `${a.date || ""} ${a.start_time || ""}`;
    const kb = `${b.date || ""} ${b.start_time || ""}`;
    return ka < kb ? 1 : ka > kb ? -1 : 0;
  });
  if (workouts.length === 0) return templates[0];
  const lastTplId = workouts[0].template_id;
  if (lastTplId === "tpl_cali_a") {
    return templates.find((t) => t.id === "tpl_cali_b") || templates[0];
  }
  return templates[0];
}

/** Devolve o registo mais recente de um exercício e deteta se está pronto para progredir */
export function getLastExercisePerformance(exerciseId, state) {
  const targetCanonical = LEGACY_EXERCISE_MAP[exerciseId] || exerciseId;
  const workouts = (state.workouts || []).slice().sort((a, b) => {
    const ka = `${a.date || ""} ${a.start_time || ""}`;
    const kb = `${b.date || ""} ${b.start_time || ""}`;
    return ka < kb ? 1 : ka > kb ? -1 : 0;
  });
  for (const w of workouts) {
    const ex = (w.exercises || []).find((e) => {
      if (!e) return false;
      const eCanon = LEGACY_EXERCISE_MAP[e.exercise_id] || e.exercise_id;
      return e.exercise_id === exerciseId || eCanon === targetCanonical;
    });
    if (ex && Array.isArray(ex.sets) && ex.sets.length > 0) {
      const doneSets = ex.sets.filter((s) => s && s.completed !== false);
      if (doneSets.length > 0) {
        return { date: w.date, sets: doneSets };
      }
    }
  }
  return null;
}

export function shouldSuggestProgression(exerciseTemplate, lastPerf) {
  if (!exerciseTemplate || !lastPerf || !Array.isArray(lastPerf.sets)) return false;
  const targetSets = Number(exerciseTemplate.target_sets) || 3;
  const repMax = Number(exerciseTemplate.rep_max) || 12;
  if (lastPerf.sets.length < targetSets) return false;
  return lastPerf.sets.slice(0, targetSets).every((s) => (Number(s.reps) || 0) >= repMax);
}

/** Previsão dinâmica de dias para terminar um livro com base no ritmo recente */
export function getBookProjection(book, readingLogs) {
  const total = Number(book?.total_pages) || 0;
  const current = Number(book?.current_page) || 0;
  const remaining = Math.max(0, total - current);
  const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

  if (remaining === 0) {
    return { percent: 100, remaining: 0, avgPagesPerDay: 0, daysLeft: 0 };
  }

  const bookLogs = (readingLogs || []).filter((l) => l && l.book_id === book.id && (Number(l.pages_read) || 0) > 0);
  const dayTotals = new Map();
  bookLogs.forEach((l) => {
    dayTotals.set(l.date, (dayTotals.get(l.date) || 0) + Number(l.pages_read));
  });

  if (dayTotals.size === 0) {
    return { percent, remaining, avgPagesPerDay: 0, daysLeft: null };
  }
  const totalLogged = Array.from(dayTotals.values()).reduce((a, b) => a + b, 0);
  const avgPagesPerDay = Math.max(1, Math.round(totalLogged / dayTotals.size));
  const daysLeft = Math.ceil(remaining / avgPagesPerDay);
  return { percent, remaining, avgPagesPerDay, daysLeft };
}
