/**
 * exercise-diagrams.js — Motor Cinemático Vetorial SVG (Posição A ↔ Posição B)
 * para todos os 86 IDs (55 Calistenia + 30 Mobilidade + Perfil Corrida) no tema Apple Fitness Layered OLED.
 *
 * Características:
 * - Lookup nominal 1:1 via `POSE_SPECS_BY_ID` (zero regex genérica, zero poses contraditórias).
 * - Profundidade anatómica: membros distais/traseiros (`la`/`ll`) em slate atrás do tronco/membros frontais (`ra`/`rl`).
 * - Apoios reais (`props`) + destaque suave da zona muscular/articular alvo (`hl`) + seta direcional e etiqueta técnica.
 */

import { POSE_SPECS_BY_ID } from "./exercise-poses-data.js";

const FLOOR_Y = 132;

const LEGACY_DIAGRAM_ALIAS = Object.freeze({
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
  side_plank: "core_ar_t2_side_plank",
  mob_calves: "mob_ds_gastrocnemius_wall",
  mob_hip_flexor: "mob_ds_half_kneeling_hip_flexor",
  mob_hamstrings: "mob_ds_half_kneeling_hamstring",
  mob_glutes: "mob_ds_supine_figure_four"
});

function escXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderProps(props = [], accentHex) {
  const parts = [];
  for (const p of props) {
    if (p === "mat") {
      parts.push(`<rect x="34" y="${FLOOR_Y - 2}" width="212" height="4" rx="2" fill="#1F2434" />`);
    } else if (p === "wall_right") {
      parts.push(`<rect x="222" y="14" width="8" height="${FLOOR_Y - 14}" rx="2" fill="#2A3045" />`);
    } else if (p === "wall_left") {
      parts.push(`<rect x="78" y="14" width="8" height="${FLOOR_Y - 14}" rx="2" fill="#2A3045" />`);
    } else if (p === "wall_back") {
      parts.push(`<rect x="86" y="12" width="108" height="${FLOOR_Y - 12}" rx="6" fill="#161925" stroke="#252B3E" stroke-width="1.5" />`);
    } else if (p === "chair_right") {
      parts.push(`
        <rect x="184" y="84" width="54" height="6" rx="3" fill="#2D344B" />
        <line x1="190" y1="90" x2="190" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
        <line x1="232" y1="90" x2="232" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
      `);
    } else if (p === "chair_left") {
      parts.push(`
        <rect x="52" y="84" width="56" height="6" rx="3" fill="#2D344B" />
        <line x1="58" y1="90" x2="58" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
        <line x1="102" y1="90" x2="102" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
      `);
    } else if (p === "chair_center") {
      parts.push(`
        <rect x="98" y="86" width="84" height="6" rx="3" fill="#2D344B" />
        <line x1="106" y1="92" x2="106" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
        <line x1="174" y1="92" x2="174" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
      `);
    } else if (p === "two_chairs") {
      parts.push(`
        <rect x="74" y="72" width="26" height="6" rx="3" fill="#2D344B" />
        <line x1="82" y1="78" x2="82" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
        <rect x="180" y="72" width="26" height="6" rx="3" fill="#2D344B" />
        <line x1="198" y1="78" x2="198" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
      `);
    } else if (p === "table_under") {
      parts.push(`
        <rect x="64" y="60" width="152" height="7" rx="3" fill="#2D344B" />
        <line x1="74" y1="67" x2="74" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
        <line x1="206" y1="67" x2="206" y2="${FLOOR_Y}" stroke="#2D344B" stroke-width="3.2" stroke-linecap="round" />
      `);
    } else if (p === "door_towel") {
      parts.push(`
        <rect x="228" y="14" width="8" height="${FLOOR_Y - 14}" rx="2" fill="#2A3045" />
        <circle cx="222" cy="76" r="4.5" fill="#475569" />
        <line x1="222" y1="76" x2="174" y2="76" stroke="${accentHex}" stroke-opacity="0.7" stroke-width="3" stroke-dasharray="5 3" stroke-linecap="round" />
      `);
    } else if (p === "doorframe_pec") {
      parts.push(`
        <rect x="184" y="12" width="9" height="${FLOOR_Y - 12}" rx="2" fill="#2D344B" />
        <rect x="176" y="12" width="22" height="5" rx="2" fill="#2D344B" />
      `);
    } else if (p === "slider_right") {
      parts.push(`<rect x="176" y="${FLOOR_Y - 3}" width="66" height="4" rx="2" fill="${accentHex}" fill-opacity="0.35" />`);
    } else if (p === "slider_left") {
      parts.push(`<rect x="38" y="${FLOOR_Y - 3}" width="52" height="4" rx="2" fill="${accentHex}" fill-opacity="0.35" />`);
    }
  }
  return parts.join("");
}

function polylinePoints(pts) {
  return pts.map(([x, y]) => `${x},${y}`).join(" ");
}

function renderChain(pts, stroke, sw, opacity = 1) {
  if (!Array.isArray(pts) || pts.length < 2) return "";
  return `<polyline points="${polylinePoints(pts)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" />`;
}

function renderExtras(extras, accentHex, ghost) {
  if (!Array.isArray(extras) || extras.length === 0) return "";
  return extras.map((cmd) => {
    if (cmd.startsWith("towel:")) {
      const [x1, y1, x2, y2] = cmd.slice(6).split(",").map(Number);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ghost ? "#64748B" : accentHex}" stroke-width="${ghost ? 2 : 2.8}" stroke-dasharray="4 3" stroke-linecap="round" />`;
    }
    return "";
  }).join("");
}

function renderSkeleton(pose, { view, cls, accentHex, ghost }) {
  if (!pose) return "";
  const isSymmetricView = view === "front" || view === "top";
  const frontStroke = ghost ? "#94A3B8" : "#F4F4F6";
  const backStroke = ghost ? "#64748B" : (isSymmetricView ? "#DCE3F0" : "#7B879E");
  const swMain = ghost ? 4.0 : 5.2;
  const swBack = ghost ? 3.5 : (isSymmetricView ? 4.8 : 4.2);

  // Ordem de camadas: membros distais (la, ll) -> tronco (t) -> membros frontais (ra, rl) -> cabeça (h)
  let out = "";
  out += renderExtras(pose.extra, accentHex, ghost);
  out += renderChain(pose.la, backStroke, swBack, ghost ? 0.85 : 1);
  out += renderChain(pose.ll, backStroke, swBack, ghost ? 0.85 : 1);

  if (Array.isArray(pose.t) && pose.t.length >= 2) {
    // Em vista frontal com ombros [L, R, hip] fecha o triângulo subtil do tronco
    if (isSymmetricView && pose.t.length === 3) {
      const [[lx, ly], [rx, ry], [hx, hy]] = pose.t;
      out += `<polygon points="${lx},${ly} ${rx},${ry} ${hx},${hy}" fill="${ghost ? "none" : "rgba(244,244,246,0.12)"}" stroke="${frontStroke}" stroke-width="${swMain - 0.6}" stroke-linejoin="round" />`;
    } else {
      out += renderChain(pose.t, frontStroke, swMain + 0.6, 1);
    }
  }

  out += renderChain(pose.rl, frontStroke, swMain, 1);
  out += renderChain(pose.ra, frontStroke, swMain - 0.3, 1);

  // Pontos articulares discretos na pose ativa (ombro / anca / joelho / cotovelo)
  if (!ghost) {
    const jointDots = [];
    if (pose.t && pose.t[0]) jointDots.push(pose.t[0]);
    if (pose.t && pose.t[pose.t.length - 1]) jointDots.push(pose.t[pose.t.length - 1]);
    if (pose.rl && pose.rl[1]) jointDots.push(pose.rl[1]);
    if (pose.ra && pose.ra[1]) jointDots.push(pose.ra[1]);
    for (const [jx, jy] of jointDots) {
      out += `<circle cx="${jx}" cy="${jy}" r="2.6" fill="${accentHex}" />`;
    }
  }

  if (pose.h) {
    out += `<circle cx="${pose.h[0]}" cy="${pose.h[1]}" r="8.2" fill="${ghost ? "none" : "#0E1018"}" stroke="${frontStroke}" stroke-width="${ghost ? 2.4 : 2.9}" />`;
  }

  return `<g class="${cls}">${out}</g>`;
}

/** Resolve a especificação explícita de pose para qualquer ID da base ou alias legado */
export function resolveDiagramSpec(itemOrId) {
  const id = typeof itemOrId === "string"
    ? itemOrId
    : (itemOrId?.id || itemOrId?.exercise_id || "");
  const canonical = LEGACY_DIAGRAM_ALIAS[id] || id;
  if (POSE_SPECS_BY_ID[canonical]) {
    return { id: canonical, spec: POSE_SPECS_BY_ID[canonical] };
  }
  // Fallback seguro apenas para exercícios custom criados pelo utilizador
  const fallbackByPattern = {
    h_push: "h_push_t3_standard_pushup",
    v_push: "v_push_t3_floor_pike_pushup",
    triceps_dip: "dip_t2_chair_bent_knee_dip",
    h_pull: "h_pull_t3_door_towel_row",
    squat: "squat_t2_bodyweight_squat",
    unilateral_leg: "uni_leg_t1_reverse_lunge",
    hinge: "hinge_t1_glute_bridge",
    calves: "calves_t1_wall_bilateral_raise",
    anti_extension: "core_ae_t2_forearm_plank",
    anti_rotation: "core_ar_t2_side_plank",
    flexion: "core_fl_t1_dead_bug"
  };
  const pat = typeof itemOrId === "object" ? itemOrId?.pattern : null;
  const fbId = fallbackByPattern[pat] || "h_push_t3_standard_pushup";
  return { id: fbId, spec: POSE_SPECS_BY_ID[fbId] };
}

/**
 * Renderiza o diagrama vetorial OLED animado (Posição A ↔ B) fiel ao exercício.
 * @param {object|string} item - Exercício de EXERCISES_DB, MOBILITY_DB ou ID
 * @param {'workout'|'mobility'} [accentType]
 */
export function renderExerciseDiagramSvg(item, accentType) {
  const obj = typeof item === "object" && item ? item : { id: String(item || "") };
  const isMob = accentType === "mobility" || (!obj.pattern && (String(obj.id || "").startsWith("mob_") || obj.id === "standard_run" || !!obj.muscle_relief));
  const accentHex = isMob ? "#A78BFA" : "#32D74B";
  const markerId = `ex-arr-${accentHex.slice(1)}`;
  const { id, spec } = resolveDiagramSpec(obj);
  const label = escXml(obj.name || spec.badge || id);

  const highlightMarkup = spec.hl
    ? `<ellipse cx="${spec.hl[0]}" cy="${spec.hl[1]}" rx="${spec.hl[2]}" ry="${spec.hl[3]}" fill="${accentHex}" fill-opacity="0.18" stroke="${accentHex}" stroke-opacity="0.32" stroke-width="1" class="ex-hl" />`
    : "";

  const arrowMarkup = spec.arrow
    ? `<path d="${spec.arrow}" fill="none" stroke="${accentHex}" stroke-width="2.2" stroke-linecap="round" marker-end="url(#${markerId})" class="ex-arrow" />`
    : "";

  const badgeMarkup = spec.badge
    ? `
      <g class="ex-badge" aria-hidden="true">
        <rect x="10" y="8" width="${Math.min(144, spec.badge.length * 6.4 + 16)}" height="18" rx="9" fill="#171B29" stroke="#283047" stroke-width="1" />
        <text x="18" y="20" fill="#CBD5E1" font-size="9.5" font-weight="600" font-family="-apple-system, BlinkMacSystemFont, sans-serif">${escXml(spec.badge)}</text>
      </g>
    `
    : "";

  return `
    <svg class="ex-diagram-svg" data-diagram-id="${escXml(id)}" data-posture="${escXml(spec.posture)}" data-view="${escXml(spec.view)}" viewBox="0 0 280 156" role="img" aria-label="Diagrama técnico: ${label}" style="--diag-accent:${accentHex};">
      <defs>
        <marker id="${markerId}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 1 2 L 8 5 L 1 8 z" fill="${accentHex}" />
        </marker>
      </defs>
      <line x1="16" y1="${FLOOR_Y}" x2="264" y2="${FLOOR_Y}" stroke="#25293A" stroke-width="2" stroke-linecap="round" />
      ${renderProps(spec.props, accentHex)}
      ${highlightMarkup}
      ${renderSkeleton(spec.a, { view: spec.view, cls: "pose-a", accentHex, ghost: true })}
      ${renderSkeleton(spec.b, { view: spec.view, cls: "pose-b", accentHex, ghost: false })}
      ${arrowMarkup}
      ${badgeMarkup}
    </svg>
  `.trim();
}
