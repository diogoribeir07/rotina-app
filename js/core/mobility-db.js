/**
 * mobility-db.js — Base de dados biomecânica de Mobilidade e Alongamentos (27 exercícios).
 *
 * Usa exatamente `MUSCLE_KEYS` e `JOINT_KEYS` de `./exercises-db.js` para cruzamento matemático
 * direto entre o desgaste mecânico/articular de um treino ou corrida (`RUN_LOAD_PROFILE`) e o
 * alívio proporcionado por cada exercício (`muscle_relief` + `joint_relief`).
 */

import { EXERCISES_BY_ID, JOINT_KEYS, MUSCLE_KEYS } from "./exercises-db.js";

export { JOINT_KEYS, MUSCLE_KEYS };

export const MOBILITY_CONTEXTS = Object.freeze([
  "post_workout",
  "post_run",
  "morning"
]);

export const ORDER_PRIORITY_KEYS = Object.freeze([
  "joint_prep",
  "spinal_flow",
  "deep_stretch"
]);

/**
 * Perfil biomecânico padrão de esforço acumulado numa corrida de estrada/trilho.
 * Pesos elevados na cadeia propulsora e desaceleradora (gémeos/sóleo, isquiotibiais,
 * flexores da anca, glúteos, quadricípites, tornozelo e joelho).
 */
export const RUN_LOAD_PROFILE = Object.freeze({
  id: "standard_run",
  name: "Perfil Biomecânico Padrão de Corrida",
  muscle_weights: Object.freeze({
    calves: 1.0,
    hamstrings: 0.9,
    hip_flexors: 0.85,
    glutes: 0.85,
    quads: 0.8,
    adductors: 0.45,
    spinal_erectors: 0.4,
    abs: 0.3,
    obliques: 0.3,
    upper_back: 0.25
  }),
  joint_load: Object.freeze({
    ankle: 1.0,
    knee: 0.9,
    hip_flexor: 0.9,
    hamstring: 0.85,
    glute: 0.8,
    quad: 0.75,
    lumbar: 0.5,
    thoracic: 0.4
  })
});

export const MOBILITY_DB = Object.freeze([
  // ===========================================================================
  // A. JOINT PREP (`joint_prep` · 8 exercícios) — Lubrificação e Amplitude Ativa
  // ===========================================================================
  {
    id: "mob_jp_ankle_wall_pulses",
    name: "Mobilização de Dorsiflexão do Tornozelo na Parede",
    contexts: ["morning", "post_run", "post_workout"],
    muscle_relief: { calves: 0.75 },
    joint_relief: { ankle: 1.0, knee: 0.35 },
    duration_sec: 45,
    bilateral: true,
    order_priority: "joint_prep",
    cue: "Avança o joelho sobre o segundo dedo do pé sem levantar o calcanhar, respirando de forma cadenciada."
  },
  {
    id: "mob_jp_wrist_quadruped_rocks",
    name: "Balanços Articulares de Pulsos em Apoio Quádruplo",
    contexts: ["morning", "post_workout"],
    muscle_relief: { forearms: 0.85, biceps: 0.25 },
    joint_relief: { wrist: 1.0, shoulder: 0.25 },
    duration_sec: 40,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Dedos bem abertos no tapete; oscila suavemente os ombros à frente dos pulsos ao expirar."
  },
  {
    id: "mob_jp_scapular_wall_slides",
    name: "Deslizamento Escapular na Parede (Wall Slides)",
    contexts: ["morning", "post_workout"],
    muscle_relief: { chest: 0.65, front_delts: 0.6, upper_back: 0.55, serratus: 0.45 },
    joint_relief: { shoulder: 0.9, thoracic: 0.7, lumbar: 0.2 },
    duration_sec: 45,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Costelas baixas encostadas à parede; desliza os antebraços em V inspirando na subida."
  },
  {
    id: "mob_jp_hip_90_90_switches",
    name: "Transições Dinâmicas de Anca 90/90",
    contexts: ["morning", "post_run", "post_workout"],
    muscle_relief: { glutes: 0.75, adductors: 0.7, hip_flexors: 0.5 },
    joint_relief: { glute: 0.9, hip_flexor: 0.65, lumbar: 0.35, knee: 0.25 },
    duration_sec: 50,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Sentado com tronco direito, roda ambos os joelhos de um lado ao outro devagar sem forçar dor."
  },
  {
    id: "mob_jp_deep_squat_pry",
    name: "Cócoras Profunda com Abertura de Anca (Deep Squat Pry)",
    contexts: ["morning", "post_workout"],
    muscle_relief: { adductors: 0.85, glutes: 0.65, calves: 0.6, spinal_erectors: 0.45 },
    joint_relief: { ankle: 0.85, knee: 0.6, glute: 0.75, lumbar: 0.5 },
    duration_sec: 45,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Cotovelos por dentro dos joelhos, peito orgulhoso e respirações profundas para o fundo da bacia."
  },
  {
    id: "mob_jp_towel_shoulder_pass",
    name: "Circundução de Ombros com Toalha",
    contexts: ["morning", "post_workout"],
    muscle_relief: { chest: 0.8, front_delts: 0.75, biceps: 0.45, lats: 0.4 },
    joint_relief: { shoulder: 0.95, thoracic: 0.5 },
    duration_sec: 40,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Pega larga numa toalha com cotovelos estendidos; abre o peito ao passar acima da cabeça sem arquear a lombar."
  },
  {
    id: "mob_jp_foot_plantar_kneel",
    name: "Descompressão Plantar e Dedos dos Pés Ajoelhado",
    contexts: ["post_run", "morning"],
    muscle_relief: { calves: 0.65 },
    joint_relief: { ankle: 0.8, knee: 0.3 },
    duration_sec: 40,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Dedos dos pés dobrados no tapete; senta-te suavemente sobre os calcanhares respirando pelo nariz."
  },
  {
    id: "mob_jp_supine_knee_hugs",
    name: "Abraço Alternado de Joelhos ao Peito",
    contexts: ["morning", "post_run", "post_workout"],
    muscle_relief: { glutes: 0.7, spinal_erectors: 0.65, hip_flexors: 0.45 },
    joint_relief: { lumbar: 0.8, glute: 0.7, hip_flexor: 0.5, knee: 0.4 },
    duration_sec: 40,
    bilateral: false,
    order_priority: "joint_prep",
    cue: "Puxa um joelho ao peito em cada expiração mantendo a perna oposta longa e relaxada no chão."
  },

  // ===========================================================================
  // B. SPINAL FLOW (`spinal_flow` · 6 exercícios) — Coluna Torácica, Lombar e Cadeias
  // ===========================================================================
  {
    id: "mob_sf_cat_cow_wave",
    name: "Onda Segmentar Gato-Vaca (Cat-Cow)",
    contexts: ["morning", "post_workout", "post_run"],
    muscle_relief: { spinal_erectors: 0.85, abs: 0.55, upper_back: 0.6, serratus: 0.35 },
    joint_relief: { thoracic: 0.9, lumbar: 0.85, shoulder: 0.35, wrist: 0.25 },
    duration_sec: 45,
    bilateral: false,
    order_priority: "spinal_flow",
    cue: "Inspira abrindo o externo e expira arredondando vértebra por vértebra desde a bacia até à nuca."
  },
  {
    id: "mob_sf_thread_the_needle",
    name: "Rotação Torácica 'Enfiar a Agulha' (Thread the Needle)",
    contexts: ["morning", "post_workout", "post_run"],
    muscle_relief: { upper_back: 0.9, rear_delts: 0.8, lats: 0.6, obliques: 0.55, chest: 0.5 },
    joint_relief: { thoracic: 1.0, shoulder: 0.7, lumbar: 0.3 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "spinal_flow",
    cue: "Desliza o braço por baixo do tronco pousando o ombro e solta todo o ar na torção máxima."
  },
  {
    id: "mob_sf_sidelying_open_book",
    name: "Livro Aberto Torácico Deitado de Lado (Open Book)",
    contexts: ["morning", "post_run", "post_workout"],
    muscle_relief: { chest: 0.85, obliques: 0.7, front_delts: 0.65, upper_back: 0.6 },
    joint_relief: { thoracic: 1.0, shoulder: 0.75, lumbar: 0.45 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "spinal_flow",
    cue: "Joelho de cima preso no chão a 90°; abre o braço acompanhando a mão com o olhar a cada expiração."
  },
  {
    id: "mob_sf_worlds_greatest_stretch",
    name: "Alongamento Global Dinâmico (World's Greatest Stretch)",
    contexts: ["morning", "post_run", "post_workout"],
    muscle_relief: { hip_flexors: 0.85, adductors: 0.8, glutes: 0.75, hamstrings: 0.6, upper_back: 0.65 },
    joint_relief: { hip_flexor: 0.85, thoracic: 0.9, glute: 0.75, ankle: 0.5 },
    duration_sec: 60,
    bilateral: true,
    order_priority: "spinal_flow",
    cue: "Em afundo longo, leva o cotovelo ao pé da frente ao inspirar e roda o braço para o teto ao expirar."
  },
  {
    id: "mob_sf_downward_dog_pedals",
    name: "Cão Olhando para Baixo com Pedalada de Calcanhares",
    contexts: ["morning", "post_run", "post_workout"],
    muscle_relief: { calves: 0.85, hamstrings: 0.8, lats: 0.7, upper_back: 0.5 },
    joint_relief: { ankle: 0.85, hamstring: 0.8, shoulder: 0.75, thoracic: 0.7 },
    duration_sec: 45,
    bilateral: false,
    order_priority: "spinal_flow",
    cue: "Empurra a anca para o teto alongando a coluna e alterna suavemente os calcanhares em direção ao chão."
  },
  {
    id: "mob_sf_supine_lumbar_twist",
    name: "Torção Lombo-Pélvica Suave no Chão (Para-Brisas)",
    contexts: ["morning", "post_workout", "post_run"],
    muscle_relief: { obliques: 0.85, spinal_erectors: 0.8, glutes: 0.65 },
    joint_relief: { lumbar: 0.95, glute: 0.65, thoracic: 0.5 },
    duration_sec: 45,
    bilateral: false,
    order_priority: "spinal_flow",
    cue: "Omoplatas pesadas no tapete; deixa cair os joelhos devagar para cada lado com respiração abdominal lenta."
  },

  // ===========================================================================
  // C. DEEP STRETCH (`deep_stretch` · 13 exercícios) — Restauração de Comprimento
  // ===========================================================================
  {
    id: "mob_ds_gastrocnemius_wall",
    name: "Alongamento de Gémeos na Parede (Joelho Estendido)",
    contexts: ["post_run", "post_workout"],
    muscle_relief: { calves: 1.0, hamstrings: 0.25 },
    joint_relief: { ankle: 0.9, knee: 0.3 },
    duration_sec: 45,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Pé de trás apontado exatamente para a frente, calcanhar colado ao chão e respiração calma."
  },
  {
    id: "mob_ds_soleus_bent_knee_wall",
    name: "Alongamento de Sóleo e Aquiles (Joelho Fletido)",
    contexts: ["post_run", "post_workout"],
    muscle_relief: { calves: 1.0 },
    joint_relief: { ankle: 1.0, knee: 0.25 },
    duration_sec: 45,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Aproxima meio passo o pé de trás e flete esse joelho mantendo o calcanhar cravado no chão."
  },
  {
    id: "mob_ds_half_kneeling_hip_flexor",
    name: "Alongamento de Flexores da Anca (Meio-Ajoelhado c/ Retroversão)",
    contexts: ["post_run", "post_workout", "morning"],
    muscle_relief: { hip_flexors: 1.0, quads: 0.55, abs: 0.25 },
    joint_relief: { hip_flexor: 1.0, lumbar: 0.6, quad: 0.45 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Recolhe a bacia (cóccix para baixo), contrai o glúteo de trás e avança apenas alguns centímetros."
  },
  {
    id: "mob_ds_couch_quad_stretch",
    name: "Couch Stretch (Reto Femoral e Quadricípite na Parede/Sofá)",
    contexts: ["post_run", "post_workout"],
    muscle_relief: { quads: 1.0, hip_flexors: 0.95 },
    joint_relief: { quad: 1.0, hip_flexor: 0.95, knee: 0.85 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Joelho sobre almofada junto ao sofá/parede; mantém tronco erguido sem hiperextender a lombar."
  },
  {
    id: "mob_ds_standing_quad_pull",
    name: "Alongamento de Quadricípite em Pé (Apoio na Parede)",
    contexts: ["post_run", "post_workout"],
    muscle_relief: { quads: 0.9, hip_flexors: 0.6 },
    joint_relief: { quad: 0.9, knee: 0.7, hip_flexor: 0.6 },
    duration_sec: 40,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Joelhos alinhados lado a lado, glúteo contraído e respiração longa sem puxar até sentir dor articular."
  },
  {
    id: "mob_ds_supine_towel_hamstring",
    name: "Alongamento Supino de Isquiotibiais com Toalha",
    contexts: ["post_run", "post_workout"],
    muscle_relief: { hamstrings: 1.0, calves: 0.55 },
    joint_relief: { hamstring: 1.0, lumbar: 0.55, knee: 0.35 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Bacia e lombar totalmente assentes no chão; estende o joelho apenas até tensão suave e confortável."
  },
  {
    id: "mob_ds_half_kneeling_hamstring",
    name: "Alongamento de Isquiotibiais Meio-Ajoelhado (Coluna Neutra)",
    contexts: ["post_run", "post_workout", "morning"],
    muscle_relief: { hamstrings: 0.95, calves: 0.45 },
    joint_relief: { hamstring: 0.95, knee: 0.3, ankle: 0.3 },
    duration_sec: 45,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Calcanhar à frente, peito aberto e dobra exclusivamente pela anca sem curvar o meio das costas."
  },
  {
    id: "mob_ds_supine_figure_four",
    name: "Glúteos e Piriforme Deitado (Figura 4)",
    contexts: ["post_run", "post_workout", "morning"],
    muscle_relief: { glutes: 1.0, adductors: 0.35 },
    joint_relief: { glute: 1.0, lumbar: 0.6, hip_flexor: 0.3 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Tornozelo sobre o joelho oposto, cabeça relaxada no chão e expirações de 5 segundos para soltar a anca."
  },
  {
    id: "mob_ds_adductor_kneeling_rock",
    name: "Alongamento de Adutores Ajoelhado Lateral",
    contexts: ["post_workout", "post_run"],
    muscle_relief: { adductors: 1.0, hamstrings: 0.45 },
    joint_relief: { glute: 0.55, hip_flexor: 0.45, knee: 0.3 },
    duration_sec: 45,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Uma perna esticada lateralmente com pé assente no chão; recua a anca devagar ao expirar."
  },
  {
    id: "mob_ds_doorway_pec_stretch",
    name: "Alongamento de Peitoral e Ombro na Ombreira da Porta",
    contexts: ["post_workout", "morning"],
    muscle_relief: { chest: 1.0, front_delts: 0.85, biceps: 0.5 },
    joint_relief: { shoulder: 0.9, thoracic: 0.55 },
    duration_sec: 45,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Antebraço na ombreira a 90°, omoplata descida e passo suave à frente respirando para o peito."
  },
  {
    id: "mob_ds_childs_pose_lat_reach",
    name: "Posição da Criança com Alcance Lateral (Dorsal e Lombar)",
    contexts: ["post_workout", "post_run", "morning"],
    muscle_relief: { lats: 1.0, spinal_erectors: 0.8, obliques: 0.65, rear_delts: 0.5, serratus: 0.5 },
    joint_relief: { shoulder: 0.8, lumbar: 0.85, thoracic: 0.7, knee: 0.4 },
    duration_sec: 50,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Anca pesada sobre os calcanhares; caminha as mãos em diagonal e inspira expandindo as costelas laterais."
  },
  {
    id: "mob_ds_wrist_flexor_decompress",
    name: "Alongamento de Antebraços e Flexores do Pulso",
    contexts: ["post_workout"],
    muscle_relief: { forearms: 1.0, biceps: 0.45 },
    joint_relief: { wrist: 1.0 },
    duration_sec: 35,
    bilateral: false,
    order_priority: "deep_stretch",
    cue: "Palmas no chão com dedos voltados para os joelhos; recua levemente os ombros sem levantar a palma."
  },
  {
    id: "mob_ds_overhead_triceps_lat",
    name: "Alongamento de Tríceps e Dorsal Acima da Cabeça",
    contexts: ["post_workout"],
    muscle_relief: { triceps: 1.0, lats: 0.7, side_delts: 0.35 },
    joint_relief: { shoulder: 0.8, thoracic: 0.45 },
    duration_sec: 40,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Mão entre as omoplatas, costelas fechadas e queixo livre (sem empurrar a cabeça para baixo)."
  },
  {
    id: "mob_ds_sphinx_abdominal_stretch",
    name: "Extensão Esfinge Suave (Descompressão Abdominal)",
    contexts: ["post_workout", "morning"],
    muscle_relief: { abs: 1.0, hip_flexors: 0.65, obliques: 0.5, serratus: 0.8 },
    joint_relief: { thoracic: 0.8, lumbar: 0.45, hip_flexor: 0.6 },
    duration_sec: 40,
    bilateral: false,
    order_priority: "deep_stretch",
    cue: "Antebraços no tapete e glúteos relaxados; inspira expandindo a parede abdominal sem comprimir a lombar."
  },
  {
    id: "mob_ds_cross_body_shoulder",
    name: "Alongamento Cruzado de Ombro e Deltóide Posterior",
    contexts: ["post_workout"],
    muscle_relief: { rear_delts: 1.0, side_delts: 0.85, upper_back: 0.75 },
    joint_relief: { shoulder: 0.9, thoracic: 0.45 },
    duration_sec: 40,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Puxa o braço estendido junto ao peito mantendo o ombro baixo e afastado da orelha."
  },
  {
    id: "mob_ds_wall_biceps_extension",
    name: "Alongamento de Bíceps e Linha Anterior na Parede",
    contexts: ["post_workout"],
    muscle_relief: { biceps: 1.0, chest: 0.8, front_delts: 0.75, forearms: 0.65 },
    joint_relief: { shoulder: 0.85, wrist: 0.65 },
    duration_sec: 40,
    bilateral: true,
    order_priority: "deep_stretch",
    cue: "Palma encostada à parede atrás da linha do ombro; roda suavemente o peito no sentido oposto."
  }
]);

export const MOBILITY_BY_ID = Object.freeze(
  Object.fromEntries(MOBILITY_DB.map((m) => [m.id, m]))
);

const PRIORITY_RANK = Object.freeze({
  joint_prep: 1,
  spinal_flow: 2,
  deep_stretch: 3
});

/**
 * Agrega o perfil biomecânico (`muscle_weights` + `joint_load`) de uma lista de IDs de exercícios de calistenia.
 */
export function buildWorkoutLoadProfile(exerciseIds = []) {
  const muscle_weights = {};
  const joint_load = {};

  for (const id of exerciseIds) {
    const ex = EXERCISES_BY_ID[id];
    if (!ex) continue;
    for (const [m, w] of Object.entries(ex.muscle_weights || {})) {
      muscle_weights[m] = Math.min(1.0, Math.round(((muscle_weights[m] || 0) + w) * 100) / 100);
    }
    for (const [j, w] of Object.entries(ex.joint_load || {})) {
      joint_load[j] = Math.min(1.0, Math.round(((joint_load[j] || 0) + w) * 100) / 100);
    }
  }
  return { muscle_weights, joint_load };
}

/**
 * Pontua a relevância biomecânica (produto interno) entre um exercício de mobilidade e um perfil de carga.
 */
export function scoreMobilityMatch(mobilityExercise, loadProfile = RUN_LOAD_PROFILE) {
  let muscleScore = 0;
  let jointScore = 0;
  const mw = loadProfile?.muscle_weights || {};
  const jl = loadProfile?.joint_load || {};

  for (const [m, relief] of Object.entries(mobilityExercise.muscle_relief || {})) {
    if (mw[m]) muscleScore += relief * mw[m];
  }
  for (const [j, relief] of Object.entries(mobilityExercise.joint_relief || {})) {
    if (jl[j]) jointScore += relief * jl[j];
  }
  return Math.round((muscleScore + jointScore * 1.15) * 1000) / 1000;
}

/**
 * Seleciona os melhores exercícios de mobilidade para um dado contexto e ordena por fase fisiológica
 * (`joint_prep` -> `spinal_flow` -> `deep_stretch`).
 */
export function recommendMobilitySequence({ loadProfile = RUN_LOAD_PROFILE, context = "post_run", count = 5 } = {}) {
  const candidates = MOBILITY_DB
    .filter((m) => !context || m.contexts.includes(context))
    .map((m) => ({ item: m, score: scoreMobilityMatch(m, loadProfile) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, count));

  return candidates
    .sort((a, b) => (PRIORITY_RANK[a.item.order_priority] || 9) - (PRIORITY_RANK[b.item.order_priority] || 9) || b.score - a.score)
    .map((c) => c.item);
}
