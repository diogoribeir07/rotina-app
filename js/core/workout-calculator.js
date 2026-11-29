/**
 * workout-calculator.js — Motor Matemático Puro de Calistenia Inteligente e Mobilidade Contextual.
 *
 * Funcionalidades:
 * 1. Fadiga muscular aguda (7 dias, decaimento exponencial) + equilíbrio de volume mensal (30 dias).
 * 2. Escolha inteligente de `tier` (1..5) na cadeia `prev_id`/`next_id` e auto-regulação por sensação/energia.
 * 3. Orçamento exato de tempo (`15 / 25 / 40 min`) + `swapWorkoutExercise` em 1 toque sem quebrar o tempo.
 * 4. Calculadora de Mobilidade Pós-Treino, Pós-Corrida (`RUN_LOAD_PROFILE`) e Matinal (rotação suave semanal).
 */

import {
  EQUIPMENT_KEYS,
  EXERCISES_BY_ID,
  EXERCISES_DB,
  JOINT_KEYS,
  MUSCLE_KEYS,
  PATTERN_KEYS,
  getProgressionChain
} from "./exercises-db.js";
import {
  MOBILITY_DB,
  RUN_LOAD_PROFILE,
  scoreMobilityMatch
} from "./mobility-db.js";
import { todayIso } from "./schema.js";

/** Mapeamento retrocompatível de IDs dos templates iniciais para a árvore biomecânica */
export const LEGACY_EXERCISE_MAP = Object.freeze({
  pushup: "h_push_t3_standard_pushup",
  squat: "squat_t2_bodyweight_squat",
  row_door: "h_pull_t3_door_towel_row",
  row_table: "h_pull_t4_table_inverted_row",
  plank: "core_ae_t2_forearm_plank",
  pike_pushup: "v_push_t3_floor_pike_pushup",
  lunge: "uni_leg_t1_reverse_lunge",
  glute_bridge: "hinge_t1_glute_bridge",
  dead_bug: "core_fl_t1_dead_bug",
  bird_dog: "core_ar_t1_bird_dog",
  side_plank: "core_ar_t2_side_plank"
});

export const FOCUS_PRESETS = Object.freeze({
  auto: {
    id: "auto",
    label: "Equilibrado",
    patterns: ["h_push", "h_pull", "squat", "hinge", "anti_extension", "unilateral_leg", "v_push", "anti_rotation"]
  },
  upper: {
    id: "upper",
    label: "Superior",
    patterns: ["h_push", "h_pull", "v_push", "triceps_dip", "anti_extension", "anti_rotation"]
  },
  legs: {
    id: "legs",
    label: "Pernas",
    patterns: ["squat", "unilateral_leg", "hinge", "calves", "anti_extension", "flexion"]
  },
  core: {
    id: "core",
    label: "Core & Postura",
    patterns: ["anti_extension", "anti_rotation", "flexion", "h_pull", "hinge"]
  },
  full: {
    id: "full",
    label: "Corpo Inteiro",
    patterns: ["h_push", "h_pull", "unilateral_leg", "hinge", "v_push", "anti_rotation", "calves"]
  }
});

const FEELING_FATIGUE_MULT = Object.freeze({
  easy: 0.85,
  good: 1.0,
  hard: 1.2
});

const PRIORITY_RANK = Object.freeze({
  joint_prep: 1,
  spinal_flow: 2,
  deep_stretch: 3
});

const TRANSITION_SEC = 20;

export function resolveCanonicalExercise(exerciseId) {
  if (!exerciseId) return null;
  const mapped = LEGACY_EXERCISE_MAP[exerciseId] || exerciseId;
  return EXERCISES_BY_ID[mapped] || null;
}

function daysBetweenIso(earlierIso, laterIso) {
  if (!earlierIso || !laterIso) return 999;
  const [y1, m1, d1] = earlierIso.split("-").map(Number);
  const [y2, m2, d2] = laterIso.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return (t2 - t1) / 86400000;
}

function normalizeEquipmentSet(equipmentList) {
  const set = new Set(["none", "wall"]);
  if (Array.isArray(equipmentList)) {
    for (const eq of equipmentList) {
      if (EQUIPMENT_KEYS.includes(eq)) set.add(eq);
    }
  }
  return set;
}

/**
 * 1. Calcula Fadiga Aguda (7 dias) e Equilíbrio de Volume (30 dias) por músculo.
 */
export function computeMuscleState(state, refDateIso = todayIso()) {
  const acuteFatigue = Object.fromEntries(MUSCLE_KEYS.map((m) => [m, 0]));
  const volume30d = Object.fromEntries(MUSCLE_KEYS.map((m) => [m, 0]));

  for (const w of state?.workouts || []) {
    if (!w || !w.date) continue;
    const deltaDays = daysBetweenIso(w.date, refDateIso);
    if (deltaDays < 0 || deltaDays > 30) continue;

    const feelMult = FEELING_FATIGUE_MULT[w.feeling] || 1.0;
    const acuteDecay = deltaDays <= 7 ? Math.exp(-0.65 * Math.max(0.15, deltaDays)) : 0;
    const volDecay = Math.exp(-0.04 * deltaDays);

    for (const exLog of w.exercises || []) {
      const dbEx = resolveCanonicalExercise(exLog.exercise_id);
      if (!dbEx) continue;
      const doneSets = Array.isArray(exLog.sets)
        ? exLog.sets.filter((s) => s && s.completed !== false).length
        : 0;
      if (doneSets <= 0) continue;

      for (const [m, weight] of Object.entries(dbEx.muscle_weights)) {
        if (acuteDecay > 0) {
          acuteFatigue[m] += doneSets * weight * feelMult * acuteDecay;
        }
        volume30d[m] += doneSets * weight * volDecay;
      }
    }
  }

  // Impacto de corridas recentes (últimos 3 dias) nos músculos dos membros inferiores
  for (const r of state?.runs || []) {
    if (!r || !r.date) continue;
    const deltaDays = daysBetweenIso(r.date, refDateIso);
    if (deltaDays < 0 || deltaDays > 3) continue;
    const eqSets = Math.min(4.5, Math.max(1.0, (Number(r.distance_km) || 3) / 2.0));
    const runDecay = Math.exp(-0.75 * Math.max(0.15, deltaDays));
    for (const [m, weight] of Object.entries(RUN_LOAD_PROFILE.muscle_weights)) {
      acuteFatigue[m] += eqSets * weight * runDecay;
    }
  }

  const maxVol = Math.max(6, ...Object.values(volume30d));
  const balanceBonus = {};
  for (const m of MUSCLE_KEYS) {
    acuteFatigue[m] = Math.round(acuteFatigue[m] * 1000) / 1000;
    volume30d[m] = Math.round(volume30d[m] * 1000) / 1000;
    balanceBonus[m] = Math.round((1 - Math.min(1, volume30d[m] / maxVol)) * 1000) / 1000;
  }

  return { acuteFatigue, volume30d, balanceBonus };
}

/** Obtém a última execução registada de qualquer exercício pertencente a `pattern` */
export function getLastPatternPerformance(pattern, state) {
  const sorted = (state?.workouts || []).slice().sort((a, b) => {
    const ka = `${a.date || ""} ${a.start_time || ""}`;
    const kb = `${b.date || ""} ${b.start_time || ""}`;
    return ka < kb ? 1 : ka > kb ? -1 : 0;
  });

  for (const w of sorted) {
    for (const exLog of w.exercises || []) {
      const dbEx = resolveCanonicalExercise(exLog.exercise_id);
      if (!dbEx || dbEx.pattern !== pattern) continue;
      const doneSets = (exLog.sets || []).filter((s) => s && s.completed !== false);
      if (doneSets.length === 0) continue;
      const avgReps = doneSets.reduce((s, x) => s + (Number(x.reps) || 0), 0) / doneSets.length;
      return {
        date: w.date,
        feeling: w.feeling || "good",
        dbExercise: dbEx,
        setsCount: doneSets.length,
        avgReps: Math.round(avgReps),
        allHitMax: doneSets.length >= dbEx.default_sets && doneSets.every((s) => (Number(s.reps) || 0) >= dbEx.range[1])
      };
    }
  }
  return null;
}

function weightedMuscleAvg(ex, mapObj) {
  let num = 0;
  let den = 0;
  for (const [m, w] of Object.entries(ex.muscle_weights)) {
    num += w * (mapObj[m] || 0);
    den += w;
  }
  return den > 0 ? num / den : 0;
}

/** Calcula tempo exato (segundos) de 1 slot */
export function estimateSlotSeconds(slot) {
  const sets = Math.max(1, Number(slot.sets) || 3);
  const target = Math.max(1, Number(slot.target) || 8);
  const secPerUnit = Number(slot.sec_per_unit) || 3;
  const restSec = Math.max(30, Number(slot.rest_sec) || 60);
  return Math.round(sets * (target * secPerUnit) + (sets - 1) * restSec + TRANSITION_SEC);
}

function prescribeTargetForExercise(ex, lastPatternPerf, energy) {
  const [rMin, rMax] = ex.range;
  const isSec = ex.unit === "sec";
  let target = Math.round(rMin + (rMax - rMin) * 0.35);
  let reason = `Nível ${ex.tier} · Base`;

  if (lastPatternPerf) {
    const prevTier = lastPatternPerf.dbExercise.tier;
    if (ex.tier > prevTier) {
      target = rMin;
      reason = `Subida para Nível ${ex.tier}`;
    } else if (ex.tier < prevTier) {
      target = Math.round((rMin + rMax) / 2);
      reason = energy === "light" ? "Ajuste dia leve" : " Adaptação equipamento";
    } else {
      const stepEasy = isSec ? 6 : 2;
      const stepGood = isSec ? 4 : 1;
      if (lastPatternPerf.feeling === "easy") {
        target = Math.min(rMax, lastPatternPerf.avgReps + stepEasy);
        reason = `Progressão +${stepEasy} ${isSec ? "seg" : "reps"}`;
      } else if (lastPatternPerf.feeling === "good") {
        target = Math.min(rMax, lastPatternPerf.avgReps + stepGood);
        reason = target > lastPatternPerf.avgReps ? `Progressão +${stepGood}` : "Consolidar topo";
      } else {
        target = Math.max(rMin, Math.min(rMax, lastPatternPerf.avgReps));
        reason = "Consolidar técnica";
      }
    }
  } else if (energy === "light") {
    target = rMin;
    reason = "Início suave";
  }

  if (energy === "light") {
    target = Math.max(rMin, Math.round(target * 0.85));
  } else if (energy === "hard" && (!lastPatternPerf || lastPatternPerf.feeling !== "hard")) {
    target = Math.min(rMax, target + (isSec ? 5 : 1));
  }

  const restMult = energy === "light" ? 0.85 : energy === "hard" ? 1.1 : 1.0;
  const restSec = Math.max(45, Math.min(120, Math.round((ex.rest_sec * restMult) / 5) * 5));
  const baseSets = energy === "light" ? Math.max(2, ex.default_sets - 1) : ex.default_sets;

  return {
    target,
    sets: baseSets,
    rest_sec: restSec,
    reason: reason.trim()
  };
}

function buildFavoriteSet(options, state) {
  const raw = Array.isArray(options?.favoriteIds)
    ? options.favoriteIds
    : (state?.settings?.favorite_exercise_ids || []);
  const out = new Set();
  for (const id of raw) {
    const resolved = resolveCanonicalExercise(id);
    if (resolved) out.add(resolved.id);
  }
  return out;
}

/**
 * Calcula o bónus de favorito (`favoriteBoost`) com guarda de fadiga e continuidade na cadeia `prev_id`/`next_id`:
 * - Favorito direto no nível certo: +1.35 * favMult
 * - Evolução natural (`tier === idealTier > fav.tier`) na mesma cadeia favorita: +1.45 * favMult
 * - Regressão protetora (`tier === idealTier < fav.tier` em dia leve): +0.90 * favMult
 */
export function computeFavoriteBoost(ex, favSet, idealTier, acuteFatigueAvg, energy = "normal") {
  if (!favSet || favSet.size === 0) {
    return { boost: 0, relation: null };
  }
  const favMult = acuteFatigueAvg < 1.5
    ? 1.0
    : Math.max(0.25, 1.0 - (acuteFatigueAvg - 1.5) / 2.0);

  const patternFavs = [];
  for (const fid of favSet) {
    const fEx = EXERCISES_BY_ID[fid];
    if (fEx && fEx.pattern === ex.pattern) patternFavs.push(fEx);
  }
  if (patternFavs.length === 0) {
    return { boost: 0, relation: null };
  }

  const isDirectFav = favSet.has(ex.id);
  const highestFavTier = Math.max(...patternFavs.map((f) => f.tier));
  const lowestFavTier = Math.min(...patternFavs.map((f) => f.tier));

  // Se o utilizador evoluiu além do tier favoritado, promove a linhagem favorita para `idealTier`
  if (!isDirectFav && ex.tier === idealTier && idealTier > highestFavTier) {
    return { boost: Math.round(1.45 * favMult * 1000) / 1000, relation: "promoted_lineage" };
  }
  if (isDirectFav) {
    return { boost: Math.round(1.35 * favMult * 1000) / 1000, relation: "direct" };
  }
  if (energy === "light" && ex.tier === idealTier && idealTier < lowestFavTier) {
    return { boost: Math.round(0.9 * favMult * 1000) / 1000, relation: "deload_lineage" };
  }
  return { boost: 0, relation: null };
}

function buildSlotFromExercise(ex, lastPerf, energy, acuteAvg, alternates, favRelation = null) {
  const presc = prescribeTargetForExercise(ex, lastPerf, energy);
  let reasonTag = acuteAvg < 0.35 && presc.reason.includes("Base")
    ? `Nível ${ex.tier} · Grupo descansado`
    : presc.reason;

  if (favRelation === "promoted_lineage") {
    reasonTag = `Evolução do favorito · Nível ${ex.tier}`;
  } else if (favRelation === "direct") {
    reasonTag = presc.reason.includes("Progressão") || presc.reason.includes("Subida")
      ? `Favorito · ${presc.reason}`
      : `Favorito · Nível ${ex.tier}`;
  }

  const slot = {
    exercise_id: ex.id,
    name: ex.name,
    pattern: ex.pattern,
    zone: ex.zone,
    tier: ex.tier,
    equipment: ex.equipment,
    unit: ex.unit,
    range: ex.range.slice(),
    sec_per_unit: ex.sec_per_unit,
    cue: ex.cue,
    sets: presc.sets,
    target: presc.target,
    rest_sec: presc.rest_sec,
    fatigue_score: Math.round(acuteAvg * 100) / 100,
    is_favorite_match: !!favRelation,
    favorite_relation: favRelation,
    reason: reasonTag,
    alternates: alternates || []
  };
  slot.estimated_sec = estimateSlotSeconds(slot);
  return slot;
}

/** Ajusta séries/slots para caber exatamente dentro do orçamento de tempo (15 / 25 / 40 min) */
function fitSlotsToTimeBudget(slots, durationMin, energy) {
  const budgetSec = Math.max(8, Number(durationMin) || 25) * 60;
  const minFloorSec = budgetSec * 0.84;

  const recalc = () => slots.reduce((s, x) => {
    x.estimated_sec = estimateSlotSeconds(x);
    return s + x.estimated_sec;
  }, 0);

  let total = recalc();

  // 1. Se excede o orçamento: corta séries nos últimos exercícios (mínimo 2 séries) e depois remove acessórios
  let guard = 0;
  while (total > budgetSec && guard < 30) {
    guard += 1;
    let trimmed = false;
    for (let i = slots.length - 1; i >= 0; i--) {
      if (slots[i].sets > 2) {
        slots[i].sets -= 1;
        trimmed = true;
        break;
      }
    }
    if (!trimmed && slots.length > 2) {
      slots.pop();
    } else if (!trimmed) {
      // Último recurso: encurta ligeiramente descanso até 45s
      for (const sl of slots) {
        sl.rest_sec = Math.max(45, sl.rest_sec - 10);
      }
    }
    total = recalc();
  }

  // 2. Se sobra bastante tempo e energia não é leve: adiciona até 4 séries nos padrões principais frescos
  guard = 0;
  const maxSetsAllowed = energy === "light" ? 3 : 4;
  while (total < minFloorSec && guard < 16) {
    guard += 1;
    let added = false;
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].sets < maxSetsAllowed) {
        slots[i].sets += 1;
        const nextTotal = recalc();
        if (nextTotal <= budgetSec) {
          total = nextTotal;
          added = true;
          if (total >= minFloorSec) break;
        } else {
          slots[i].sets -= 1;
          total = recalc();
        }
      }
    }
    if (!added) break;
  }

  return { slots, totalSec: recalc(), budgetSec };
}

/**
 * 2. Gera um Treino Inteligente de Calistenia adaptado ao histórico, equipamento, energia e minutos.
 */
export function generateSmartWorkout(options = {}, state = {}, refDateIso = todayIso()) {
  const focusKey = FOCUS_PRESETS[options.focus] ? options.focus : "auto";
  const durationMin = [15, 25, 40].includes(Number(options.durationMin)) ? Number(options.durationMin) : 25;
  const energy = ["light", "normal", "hard"].includes(options.energy) ? options.energy : "normal";
  const equipSet = normalizeEquipmentSet(options.equipment || state?.settings?.available_equipment);

  const { acuteFatigue, balanceBonus } = computeMuscleState(state, refDateIso);
  const favSet = buildFavoriteSet(options, state);
  const energyTargetCost = energy === "light" ? 1.8 : energy === "hard" ? 4.0 : 2.8;

  // Ordenar padrões candidatos: no modo 'auto', privilegia padrões mais descansados, menos trabalhados no mês e com favoritos frescos
  let candidatePatterns = FOCUS_PRESETS[focusKey].patterns.slice();
  if (focusKey === "auto") {
    candidatePatterns.sort((pa, pb) => {
      const chainA = getProgressionChain(pa).filter((e) => equipSet.has(e.equipment));
      const chainB = getProgressionChain(pb).filter((e) => equipSet.has(e.equipment));
      const sampleA = chainA[Math.min(1, chainA.length - 1)] || getProgressionChain(pa)[0];
      const sampleB = chainB[Math.min(1, chainB.length - 1)] || getProgressionChain(pb)[0];
      const fatA = weightedMuscleAvg(sampleA, acuteFatigue);
      const fatB = weightedMuscleAvg(sampleB, acuteFatigue);
      const hasFavA = chainA.some((e) => favSet.has(e.id)) && fatA < 1.0 ? 0.55 : 0;
      const hasFavB = chainB.some((e) => favSet.has(e.id)) && fatB < 1.0 ? 0.55 : 0;
      const scoreA = weightedMuscleAvg(sampleA, balanceBonus) * 1.3 + hasFavA - fatA * 1.6;
      const scoreB = weightedMuscleAvg(sampleB, balanceBonus) * 1.3 + hasFavB - fatB * 1.6;
      return scoreB - scoreA;
    });
  }

  const targetSlotCount = durationMin <= 15 ? 3 : durationMin <= 25 ? 4 : 6;
  const chosenPatterns = candidatePatterns.slice(0, Math.min(targetSlotCount + 1, candidatePatterns.length));

  const usedIds = new Set();
  const rawSlots = [];

  for (const pattern of chosenPatterns) {
    if (rawSlots.length >= targetSlotCount) break;
    const availChain = getProgressionChain(pattern).filter((e) => equipSet.has(e.equipment));
    if (availChain.length === 0) continue;

    const lastPerf = getLastPatternPerformance(pattern, state);
    let idealTier = energy === "light" ? 1 : 2;

    if (lastPerf) {
      const prevTier = lastPerf.dbExercise.tier;
      if (energy === "light" || (lastPerf.feeling === "hard" && lastPerf.avgReps < lastPerf.dbExercise.range[0])) {
        idealTier = Math.max(1, prevTier - 1);
      } else if (lastPerf.allHitMax && lastPerf.feeling !== "hard") {
        idealTier = Math.min(5, prevTier + 1);
      } else {
        idealTier = prevTier;
      }
    }

    const scored = availChain.map((ex) => {
      const tierFit = 1.0 - 0.35 * Math.abs(ex.tier - idealTier);
      const bal = weightedMuscleAvg(ex, balanceBonus);
      const fat = weightedMuscleAvg(ex, acuteFatigue);
      const eFit = 1.0 - 0.15 * Math.abs(ex.fatigue_cost - energyTargetCost);
      const favInfo = computeFavoriteBoost(ex, favSet, idealTier, fat, energy);
      const score = 2.2 * tierFit + 1.4 * bal + 0.8 * eFit + favInfo.boost - 1.7 * fat;
      return { ex, score, fat, favRelation: favInfo.relation };
    }).sort((a, b) => b.score - a.score);

    const best = scored.find((c) => !usedIds.has(c.ex.id)) || scored[0];
    usedIds.add(best.ex.id);

    // Alternativas para o botão "Trocar exercício" (mesmo padrão primeiro, depois mesma zona com favoritos à frente)
    const sameZoneExtras = EXERCISES_DB
      .filter((e) => e.pattern !== pattern && e.zone === best.ex.zone && equipSet.has(e.equipment))
      .sort((a, b) => {
        const fa = favSet.has(a.id) ? 1 : 0;
        const fb = favSet.has(b.id) ? 1 : 0;
        if (fb !== fa) return fb - fa;
        return Math.abs(a.tier - idealTier) - Math.abs(b.tier - idealTier);
      });

    const altList = [
      ...scored.map((c) => c.ex.id),
      ...sameZoneExtras.map((e) => e.id)
    ].filter((id, idx, arr) => arr.indexOf(id) === idx);

    rawSlots.push(buildSlotFromExercise(best.ex, lastPerf, energy, best.fat, altList, best.favRelation));
  }

  const fitted = fitSlotsToTimeBudget(rawSlots, durationMin, energy);
  const restAvg = fitted.slots.length > 0
    ? Math.round(fitted.slots.reduce((s, x) => s + x.rest_sec, 0) / fitted.slots.length)
    : 75;

  return {
    id: `smart_${Date.now().toString(36)}`,
    title: `Calistenia ${FOCUS_PRESETS[focusKey].label} (${durationMin} min)`,
    focus: focusKey,
    durationMin,
    energy,
    equipment: Array.from(equipSet),
    rest_sec: restAvg,
    estimated_sec: fitted.totalSec,
    estimated_min: Math.max(1, Math.round(fitted.totalSec / 60)),
    budget_sec: fitted.budgetSec,
    slots: fitted.slots
  };
}

/**
 * 3. Troca um exercício da pré-visualização pelo candidato seguinte sem repetir nem violar o orçamento.
 */
export function swapWorkoutExercise(plan, slotIndex, state = {}) {
  if (!plan || !Array.isArray(plan.slots) || !plan.slots[slotIndex]) return plan;
  const slots = plan.slots.map((s) => Object.assign({}, s, { range: s.range.slice(), alternates: (s.alternates || []).slice() }));
  const currentSlot = slots[slotIndex];
  const otherIds = new Set(slots.filter((_, i) => i !== slotIndex).map((s) => s.exercise_id));

  const candidates = (currentSlot.alternates || []).filter((id) => !otherIds.has(id));
  if (candidates.length <= 1) return plan;

  const curIdx = candidates.indexOf(currentSlot.exercise_id);
  const nextId = candidates[(curIdx + 1) % candidates.length];
  const nextEx = EXERCISES_BY_ID[nextId];
  if (!nextEx) return plan;

  const { acuteFatigue } = computeMuscleState(state, todayIso());
  const favSet = buildFavoriteSet({}, state);
  const lastPerf = getLastPatternPerformance(nextEx.pattern, state);
  const acuteAvg = weightedMuscleAvg(nextEx, acuteFatigue);
  const favInfo = computeFavoriteBoost(nextEx, favSet, nextEx.tier, acuteAvg);

  slots[slotIndex] = buildSlotFromExercise(nextEx, lastPerf, plan.energy || "normal", acuteAvg, currentSlot.alternates, favInfo.relation);
  const fitted = fitSlotsToTimeBudget(slots, plan.durationMin || 25, plan.energy || "normal");

  return Object.assign({}, plan, {
    slots: fitted.slots,
    estimated_sec: fitted.totalSec,
    estimated_min: Math.max(1, Math.round(fitted.totalSec / 60))
  });
}

// =============================================================================
// 4. CALCULADORA DE MOBILIDADE PÓS-SESSÃO (TREINO / CORRIDA) E MATINAL
// =============================================================================

function selectDiverseMobilitySequence(scoredItems, targetSec = 240, minSec = 180, maxSec = 300) {
  const chosen = [];
  let totalSec = 0;

  for (const entry of scoredItems) {
    if (totalSec + entry.item.duration_sec > maxSec && chosen.length >= 3) continue;
    chosen.push(entry);
    totalSec += entry.item.duration_sec;
    if (totalSec >= targetSec && chosen.length >= 4) break;
  }

  if (totalSec < minSec) {
    for (const entry of scoredItems) {
      if (chosen.includes(entry)) continue;
      if (totalSec + entry.item.duration_sec <= maxSec) {
        chosen.push(entry);
        totalSec += entry.item.duration_sec;
      }
      if (totalSec >= minSec) break;
    }
  }

  const ordered = chosen
    .sort((a, b) => (PRIORITY_RANK[a.item.order_priority] || 9) - (PRIORITY_RANK[b.item.order_priority] || 9) || b.score - a.score)
    .map((c) => c.item);

  return {
    exercises: ordered,
    total_sec: ordered.reduce((s, x) => s + x.duration_sec, 0)
  };
}

/** Retorno à Calma Pós-Treino (3 a 5 min): cruza exatamente as séries feitas com `mobility-db.js` */
export function generatePostWorkoutMobility(completedExercises = [], targetSec = 230) {
  const muscle_weights = {};
  const joint_load = {};

  for (const exLog of completedExercises) {
    const dbEx = resolveCanonicalExercise(exLog.exercise_id);
    if (!dbEx) continue;
    const doneSets = Array.isArray(exLog.sets)
      ? exLog.sets.filter((s) => s && s.completed !== false).length
      : (Number(exLog.sets) || 2);
    if (doneSets <= 0) continue;

    const factor = doneSets / 3;
    for (const [m, w] of Object.entries(dbEx.muscle_weights)) {
      muscle_weights[m] = Math.min(1.5, (muscle_weights[m] || 0) + w * factor);
    }
    for (const [j, w] of Object.entries(dbEx.joint_load)) {
      joint_load[j] = Math.min(1.5, (joint_load[j] || 0) + w * factor);
    }
  }

  const hasLoad = Object.keys(muscle_weights).length > 0;
  const profile = hasLoad ? { muscle_weights, joint_load } : RUN_LOAD_PROFILE;

  const scored = MOBILITY_DB
    .filter((m) => m.contexts.includes("post_workout"))
    .map((item) => ({ item, score: scoreMobilityMatch(item, profile) }))
    .sort((a, b) => b.score - a.score);

  const seq = selectDiverseMobilitySequence(scored, targetSec, 180, 300);
  return {
    type: "post_workout",
    title: "Retorno à Calma Pós-Treino",
    subtitle: "Descompressão calculada para os músculos e articulações desta sessão",
    total_sec: seq.total_sec,
    exercises: seq.exercises
  };
}

/** Retorno à Calma Pós-Corrida (3.5 a 5 min): usa `RUN_LOAD_PROFILE` ajustado à elevação/distância */
export function generatePostRunMobility(runObj = {}, targetSec = 240) {
  const mw = Object.assign({}, RUN_LOAD_PROFILE.muscle_weights);
  const jl = Object.assign({}, RUN_LOAD_PROFILE.joint_load);

  if ((Number(runObj?.elevation_m) || 0) >= 60) {
    mw.calves = 1.25;
    mw.glutes = 1.1;
    jl.ankle = 1.25;
  }

  const scored = MOBILITY_DB
    .filter((m) => m.contexts.includes("post_run"))
    .map((item) => ({ item, score: scoreMobilityMatch(item, { muscle_weights: mw, joint_load: jl }) }))
    .sort((a, b) => b.score - a.score);

  const seq = selectDiverseMobilitySequence(scored, targetSec, 180, 300);
  return {
    type: "post_run",
    title: "Alongamento Pós-Corrida",
    subtitle: "Alívio focado em gémeos, tornozelos, flexores da anca e isquiotibiais",
    total_sec: seq.total_sec,
    exercises: seq.exercises
  };
}

function deterministicHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Mobilidade Matinal ("Acordar o Corpo" · 3 a 5 min): varia suavemente todos os dias da semana */
export function generateMorningMobility(state = {}, dateIso = todayIso()) {
  const { acuteFatigue } = computeMuscleState(state, dateIso);

  // Penalizar exercícios já feitos ontem / anteontem em sessões matinais
  const recentPenalty = {};
  for (const mLog of state?.mobilityLogs || []) {
    if (!mLog || !mLog.date || !Array.isArray(mLog.exercise_ids)) continue;
    const d = daysBetweenIso(mLog.date, dateIso);
    if (d === 1) {
      mLog.exercise_ids.forEach((id) => { recentPenalty[id] = (recentPenalty[id] || 0) + 0.65; });
    } else if (d === 2) {
      mLog.exercise_ids.forEach((id) => { recentPenalty[id] = (recentPenalty[id] || 0) + 0.3; });
    }
  }

  // Perfil matinal base (coluna torácica, lombar, anca e ombros) + 35% da rigidez residual de ontem
  const morningProfile = {
    muscle_weights: Object.assign(
      { spinal_erectors: 0.7, upper_back: 0.65, hip_flexors: 0.7, glutes: 0.55, chest: 0.5, calves: 0.45 },
      Object.fromEntries(Object.entries(acuteFatigue).map(([m, f]) => [m, Math.min(1.0, 0.35 + f * 0.35)]))
    ),
    joint_load: { thoracic: 0.9, lumbar: 0.8, hip_flexor: 0.8, ankle: 0.65, shoulder: 0.7, glute: 0.65 }
  };

  const candidates = MOBILITY_DB
    .filter((m) => m.contexts.includes("morning"))
    .map((item) => {
      const base = scoreMobilityMatch(item, morningProfile);
      const dayJitter = deterministicHash(`${dateIso}:${item.id}`) * 0.55;
      const pen = recentPenalty[item.id] || 0;
      return { item, score: base + dayJitter - pen };
    });

  // Garantir estrutura equilibrada: >=1 joint_prep + >=1 spinal_flow + >=1 deep_stretch
  const byPhase = {
    joint_prep: candidates.filter((c) => c.item.order_priority === "joint_prep").sort((a, b) => b.score - a.score),
    spinal_flow: candidates.filter((c) => c.item.order_priority === "spinal_flow").sort((a, b) => b.score - a.score),
    deep_stretch: candidates.filter((c) => c.item.order_priority === "deep_stretch").sort((a, b) => b.score - a.score)
  };

  const seeded = [
    byPhase.joint_prep[0],
    byPhase.spinal_flow[0],
    byPhase.spinal_flow[1],
    byPhase.deep_stretch[0],
    byPhase.joint_prep[1],
    byPhase.deep_stretch[1]
  ].filter(Boolean);

  const seq = selectDiverseMobilitySequence(seeded, 225, 180, 290);
  return {
    type: "morning",
    title: "Acordar o Corpo (Mobilidade Matinal)",
    subtitle: "Fluxo suave de articulações e coluna adaptado ao dia de hoje",
    total_sec: seq.total_sec,
    exercises: seq.exercises
  };
}
