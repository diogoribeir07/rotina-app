/**
 * schema.js — Schema unificado, defaults, seeds de Calistenia em Casa e utilitários de data/tempo.
 * Exclusões estritas: zero sono, zero alimentação/calorias, zero passos, zero sapatilhas.
 */

export const SNAPSHOT_VERSION = 1;
export const APP_ID = "rotina-pessoal";

export const COLLECTIONS = [
  "waterLogs",
  "workoutTemplates",
  "workouts",
  "runs",
  "mobilityLogs",
  "books",
  "readingLogs",
  "dailyFlags"
];

export const DEFAULT_SETTINGS = {
  user_name: "Diogo",
  base_water_ml: 2000,
  water_containers: [
    { id: "c1", label: "Copo", ml: 250 },
    { id: "c2", label: "Caneca", ml: 350 },
    { id: "c3", label: "Garrafa", ml: 500 }
  ],
  available_equipment: ["none", "wall", "chair_or_bed", "door_towel", "table"],
  favorite_exercise_ids: [],
  exercise_ratings: {},
  mobility_prefs: {},
  workout_water_bonus_ml: 350,
  run_water_bonus_ml: 500,
  max_water_bonus_ml: 750,
  weekly_move_target: 4,
  daily_reading_pages_target: 15,
  hard_day_reading_pages: 5,
  hard_day_mobility_min: 5,
  default_rest_sec: 75,
  stats_start_date: null
};

/** Planos prontos 100% Casa & Calistenia (Iniciante -> Progressão, sem ginásio) */
export const DEFAULT_WORKOUT_TEMPLATES = [
  {
    id: "tpl_cali_a",
    name: "Calistenia Casa A (Corpo Inteiro)",
    category: "calisthenics",
    estimated_min: 25,
    rest_sec: 75,
    sort_order: 1,
    exercises: [
      {
        exercise_id: "pushup",
        name: "Flexões (Inclinadas ou Clássicas)",
        level: 1,
        next_variation: "Flexões Clássicas / Diamante",
        target_sets: 3,
        rep_min: 6,
        rep_max: 12,
        unit: "reps",
        cue: "Corpo em linha reta, peito desce controlado até ao apoio."
      },
      {
        exercise_id: "squat",
        name: "Agachamento Peso Corporal",
        level: 1,
        next_variation: "Agachamento Búlgaro (cadeira)",
        target_sets: 3,
        rep_min: 10,
        rep_max: 15,
        unit: "reps",
        cue: "Calcanhares bem assentes no chão, joelhos alinhados com os pés."
      },
      {
        exercise_id: "row_door",
        name: "Remada Invertida (Mesa ou Toalha)",
        level: 1,
        next_variation: "Remada com Pernas Estendidas / Barra",
        target_sets: 3,
        rep_min: 6,
        rep_max: 12,
        unit: "reps",
        cue: "Puxa o peito para o apoio e aperta as omoplatas 1s no topo."
      },
      {
        exercise_id: "plank",
        name: "Prancha Abdominal",
        level: 1,
        next_variation: "Prancha com Toque no Ombro",
        target_sets: 3,
        rep_min: 30,
        rep_max: 60,
        unit: "seg",
        cue: "Glúteos e abdómen firmes sem deixar a lombar cair."
      }
    ],
    updated_at: 0
  },
  {
    id: "tpl_cali_b",
    name: "Calistenia Casa B (Força & Equilíbrio)",
    category: "calisthenics",
    estimated_min: 25,
    rest_sec: 75,
    sort_order: 2,
    exercises: [
      {
        exercise_id: "pike_pushup",
        name: "Flexões em V (Ombros) / Inclinadas",
        level: 1,
        next_variation: "Flexões em V com Pés Elevados",
        target_sets: 3,
        rep_min: 6,
        rep_max: 10,
        unit: "reps",
        cue: "Anca alta, desce o topo da cabeça à frente das mãos."
      },
      {
        exercise_id: "lunge",
        name: "Afundos Alternados (Lunges)",
        level: 1,
        next_variation: "Agachamento Búlgaro",
        target_sets: 3,
        rep_min: 8,
        rep_max: 12,
        unit: "reps",
        cue: "Passo controlado, joelho de trás quase toca no chão."
      },
      {
        exercise_id: "glute_bridge",
        name: "Ponte de Glúteos",
        level: 1,
        next_variation: "Ponte de Glúteos Unilateral",
        target_sets: 3,
        rep_min: 12,
        rep_max: 18,
        unit: "reps",
        cue: "Empurra pelos calcanhares e segura 1s no topo."
      },
      {
        exercise_id: "dead_bug",
        name: "Dead Bug / Elevação de Pernas",
        level: 1,
        next_variation: "Hollow Body Hold",
        target_sets: 3,
        rep_min: 10,
        rep_max: 16,
        unit: "reps",
        cue: "Mantém a zona lombar sempre colada ao tapete."
      }
    ],
    updated_at: 0
  },
  {
    id: "tpl_core_posture",
    name: "Core & Postura Rápido (15 min)",
    category: "core",
    estimated_min: 15,
    rest_sec: 45,
    sort_order: 3,
    exercises: [
      {
        exercise_id: "bird_dog",
        name: "Bird-Dog (Estabilidade Lombar)",
        level: 1,
        next_variation: "Bird-Dog com Pausa de 3s",
        target_sets: 3,
        rep_min: 10,
        rep_max: 14,
        unit: "reps",
        cue: "Estende braço e perna opostos sem rodar a anca."
      },
      {
        exercise_id: "side_plank",
        name: "Prancha Lateral (cada lado)",
        level: 1,
        next_variation: "Prancha Lateral com Elevação da Perna",
        target_sets: 2,
        rep_min: 25,
        rep_max: 45,
        unit: "seg",
        cue: "Cotovelo por baixo do ombro, tronco bem alinhado."
      },
      {
        exercise_id: "superman",
        name: "Extensão Dorsal (Superman)",
        level: 1,
        next_variation: "Swimmers Controlados",
        target_sets: 3,
        rep_min: 10,
        rep_max: 15,
        unit: "reps",
        cue: "Olhar para o chão, ativa costas e glúteos suavemente."
      }
    ],
    updated_at: 0
  }
];

/** Micro-rotina guiada de 5 min (4 × 75s) de mobilidade pós-corrida */
export const POST_RUN_MOBILITY_EXERCISES = [
  {
    id: "mob_calves",
    name: "Alongamento de Gémeos e Tendão de Aquiles",
    duration_sec: 75,
    cue: "Mãos na parede, calcanhar de trás firme no chão (~35s cada perna)."
  },
  {
    id: "mob_hip_flexor",
    name: "Abertura de Flexores da Anca (Meio-Ajoelhado)",
    duration_sec: 75,
    cue: "Empurra suavemente a bacia para a frente com o glúteo ativo (~35s cada lado)."
  },
  {
    id: "mob_hamstrings",
    name: "Isquiotibiais e Cadeia Posterior",
    duration_sec: 75,
    cue: "Perna esticada à frente, dobra pela anca com costas direitas (~35s cada perna)."
  },
  {
    id: "mob_glutes",
    name: "Glúteos e Piriforme (Figura 4)",
    duration_sec: 75,
    cue: "Deitado de costas, tornozelo sobre o joelho oposto e puxa suavemente."
  }
];

export function cloneDeep(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function createEmptyState() {
  return {
    settings: cloneDeep(DEFAULT_SETTINGS),
    settings_updated_at: 0,
    waterLogs: [],
    workoutTemplates: cloneDeep(DEFAULT_WORKOUT_TEMPLATES),
    workouts: [],
    runs: [],
    mobilityLogs: [],
    books: [],
    readingLogs: [],
    dailyFlags: []
  };
}

export function normalizeState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== "object") return base;

  const settings = Object.assign({}, base.settings, raw.settings || {});
  if (!Array.isArray(settings.water_containers) || settings.water_containers.length === 0) {
    settings.water_containers = cloneDeep(DEFAULT_SETTINGS.water_containers);
  } else {
    settings.water_containers = [0, 1, 2].map((idx) => {
      const item = settings.water_containers[idx] || DEFAULT_SETTINGS.water_containers[idx];
      const ml = Math.max(50, Number(item?.ml) || DEFAULT_SETTINGS.water_containers[idx].ml);
      const label = String(item?.label || DEFAULT_SETTINGS.water_containers[idx].label).trim() || `${ml} mL`;
      return { id: `c${idx + 1}`, label, ml };
    });
  }
  if (!Array.isArray(settings.available_equipment) || settings.available_equipment.length === 0) {
    settings.available_equipment = cloneDeep(DEFAULT_SETTINGS.available_equipment);
  }
  if (!Array.isArray(settings.favorite_exercise_ids)) {
    settings.favorite_exercise_ids = [];
  } else {
    settings.favorite_exercise_ids = Array.from(
      new Set(settings.favorite_exercise_ids.map((id) => String(id || "").trim()).filter(Boolean))
    );
  }

  // Migração retrocompatível: snapshots <= v9 (sem `exercise_ratings`) migram favoritos para nível 5
  const hasRatingsField = !!(raw.settings && typeof raw.settings.exercise_ratings === "object" && raw.settings.exercise_ratings !== null && !Array.isArray(raw.settings.exercise_ratings));
  const cleanRatings = {};
  if (hasRatingsField) {
    for (const [k, v] of Object.entries(raw.settings.exercise_ratings)) {
      const id = String(k || "").trim();
      const num = Math.round(Number(v));
      if (id && (num === 1 || num === 2 || num === 4 || num === 5)) {
        cleanRatings[id] = num;
      }
    }
  } else {
    for (const fid of settings.favorite_exercise_ids) {
      cleanRatings[fid] = 5;
    }
  }
  settings.exercise_ratings = cleanRatings;
  // Espelho derivado de favoritos de topo (nível 5) para compatibilidade com leitores antigos
  settings.favorite_exercise_ids = Object.entries(cleanRatings)
    .filter(([, r]) => r === 5)
    .map(([id]) => id)
    .sort();

  const cleanMobPrefs = {};
  if (raw.settings && raw.settings.mobility_prefs && typeof raw.settings.mobility_prefs === "object" && !Array.isArray(raw.settings.mobility_prefs)) {
    for (const [k, v] of Object.entries(raw.settings.mobility_prefs)) {
      const id = String(k || "").trim();
      if (id && (v === "like" || v === "dislike")) {
        cleanMobPrefs[id] = v;
      }
    }
  }
  settings.mobility_prefs = cleanMobPrefs;

  settings.stats_start_date = /^\d{4}-\d{2}-\d{2}$/.test(String(settings.stats_start_date || ""))
    ? String(settings.stats_start_date)
    : null;
  base.settings = settings;
  base.settings_updated_at = Number(raw.settings_updated_at) || 0;

  COLLECTIONS.forEach((col) => {
    if (Array.isArray(raw[col])) {
      base[col] = raw[col];
    }
  });

  if (base.workoutTemplates.length === 0) {
    base.workoutTemplates = cloneDeep(DEFAULT_WORKOUT_TEMPLATES);
  }

  return base;
}

/** Devolve a afinidade (1..5, default 3 = neutro) de um exercício no estado atual */
export function getExerciseRating(exerciseId, state) {
  const id = String(exerciseId || "").trim();
  if (!id) return 3;
  const map = state?.settings?.exercise_ratings;
  if (map && typeof map === "object" && map[id] !== undefined) {
    const v = Math.round(Number(map[id]));
    if (v >= 1 && v <= 5) return v;
  }
  const legacyFavs = state?.settings?.favorite_exercise_ids;
  if (Array.isArray(legacyFavs) && legacyFavs.includes(id)) return 5;
  return 3;
}

/** Devolve a preferência de mobilidade ("like" | "dislike" | null = neutro) */
export function getMobilityPref(mobId, state) {
  const id = String(mobId || "").trim();
  if (!id) return null;
  const v = state?.settings?.mobility_prefs?.[id];
  return v === "like" || v === "dislike" ? v : null;
}

export function newId(prefix = "id") {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function toIsoDate(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayIso() {
  return toIsoDate(new Date());
}

export function nowTimeHM(dateObj = new Date()) {
  return `${String(dateObj.getHours()).padStart(2, "0")}:${String(dateObj.getMinutes()).padStart(2, "0")}`;
}

export function shiftIsoDate(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return toIsoDate(dt);
}

export function formatPace(secPerKm) {
  const s = Math.round(Number(secPerKm) || 0);
  if (s <= 0 || !Number.isFinite(s)) return "--:--";
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function formatDuration(totalSec) {
  const s = Math.max(0, Math.round(Number(totalSec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, "0")}s`;
  return `${sec}s`;
}

export function formatClockMMSS(totalSec) {
  const s = Math.max(0, Math.round(Number(totalSec) || 0));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function parseDurationInput(input) {
  const str = String(input || "").trim().toLowerCase();
  if (!str) return 0;
  if (/^\d+([.,]\d+)?$/.test(str)) {
    return Math.round(parseFloat(str.replace(",", ".")) * 60);
  }
  const hms = str.match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
  if (hms) return Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3]);
  const ms = str.match(/^(\d{1,3}):(\d{1,2})$/);
  if (ms) return Number(ms[1]) * 60 + Number(ms[2]);
  const hMatch = str.match(/(\d+)\s*h/);
  const mMatch = str.match(/(\d+)\s*m/);
  const sMatch = str.match(/(\d+)\s*s/);
  if (hMatch || mMatch || sMatch) {
    return (Number(hMatch?.[1] || 0) * 3600) + (Number(mMatch?.[1] || 0) * 60) + Number(sMatch?.[1] || 0);
  }
  return 0;
}
