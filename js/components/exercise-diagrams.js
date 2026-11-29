/**
 * exercise-diagrams.js — 16 Diagramas SVG vetoriais animados (Posição A ↔ Posição B)
 * no tema Apple Fitness Layered OLED (~15 KB total, 100% offline, 0 ms de carregamento).
 *
 * - 11 padrões de Calistenia adaptados ao equipamento (`wall`, `chair_or_bed`, `table`, `door_towel`, `none`)
 * - 5 arquétipos de Mobilidade & Alongamentos
 */

const FLOOR_Y = 128;

function wrapSvg(content, accentHex, caption) {
  return `
    <svg class="ex-diagram-svg" viewBox="0 0 280 150" role="img" aria-label="${caption}" style="--diag-accent:${accentHex};">
      <defs>
        <marker id="ex-arr-${accentHex.replace("#", "")}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 1 2 L 8 5 L 1 8 z" fill="${accentHex}" />
        </marker>
      </defs>
      <line x1="18" y1="${FLOOR_Y}" x2="262" y2="${FLOOR_Y}" stroke="#25293A" stroke-width="2" stroke-linecap="round" />
      ${content}
    </svg>
  `.trim();
}

function propWall(x = 228) {
  return `<line x1="${x}" y1="18" x2="${x}" y2="${FLOOR_Y}" stroke="#31374F" stroke-width="4" stroke-linecap="round" />`;
}

function propChair(x = 186, y = 88, w = 52) {
  return `
    <rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="#2A3045" />
    <line x1="${x + 6}" y1="${y + 6}" x2="${x + 6}" y2="${FLOOR_Y}" stroke="#2A3045" stroke-width="3" stroke-linecap="round" />
    <line x1="${x + w - 6}" y1="${y + 6}" x2="${x + w - 6}" y2="${FLOOR_Y}" stroke="#2A3045" stroke-width="3" stroke-linecap="round" />
  `;
}

function propTable() {
  return `
    <rect x="64" y="64" width="152" height="7" rx="3" fill="#2A3045" />
    <line x1="74" y1="71" x2="74" y2="${FLOOR_Y}" stroke="#2A3045" stroke-width="3" stroke-linecap="round" />
    <line x1="206" y1="71" x2="206" y2="${FLOOR_Y}" stroke="#2A3045" stroke-width="3" stroke-linecap="round" />
  `;
}

function propDoorTowel() {
  return `
    ${propWall(230)}
    <circle cx="222" cy="76" r="4" fill="#3B425E" />
    <line x1="222" y1="76" x2="176" y2="76" stroke="#64748B" stroke-width="3" stroke-dasharray="4 3" stroke-linecap="round" />
  `;
}

/** Constrói uma figura humana articulada limpa (cabeça + segmentos) */
function figure({ head, segments, cls = "pose-b", accent = "#32D74B", ghost = false }) {
  const stroke = ghost ? "#94A3B8" : "#F4F4F6";
  const jointFill = ghost ? "#94A3B8" : accent;
  const sw = ghost ? 4.2 : 5;
  const lines = segments
    .map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" />`)
    .join("");
  const joints = ghost
    ? ""
    : segments
        .slice(0, 3)
        .map(([x1, y1]) => `<circle cx="${x1}" cy="${y1}" r="2.7" fill="${jointFill}" />`)
        .join("");
  return `
    <g class="${cls}">
      ${lines}
      ${joints}
      <circle cx="${head[0]}" cy="${head[1]}" r="8.5" fill="none" stroke="${stroke}" stroke-width="${ghost ? 2.5 : 3}" />
    </g>
  `;
}

function arrow(d, accentHex) {
  return `<path d="${d}" fill="none" stroke="${accentHex}" stroke-width="2.2" stroke-linecap="round" marker-end="url(#ex-arr-${accentHex.replace("#", "")})" class="ex-arrow" />`;
}

/* ==================== 11 PADRÕES DE CALISTENIA ==================== */

function diagHPush(eq, accent) {
  if (eq === "wall") {
    return wrapSvg(`
      ${propWall(226)}
      ${figure({ ghost: true, cls: "pose-a", accent, head: [152, 46], segments: [[156, 56, 178, 92], [178, 92, 162, 126], [162, 66, 222, 66]] })}
      ${figure({ cls: "pose-b", accent, head: [184, 52], segments: [[186, 62, 194, 96], [194, 96, 162, 126], [186, 70, 206, 78], [206, 78, 222, 66]] })}
      ${arrow("M 142 32 L 176 36", accent)}
    `, accent, "Diagrama de flexões na parede");
  }
  if (eq === "chair_or_bed") {
    return wrapSvg(`
      ${propChair(186, 86, 54)}
      ${figure({ ghost: true, cls: "pose-a", accent, head: [176, 46], segments: [[170, 56, 122, 92], [122, 92, 74, 126], [164, 62, 194, 86]] })}
      ${figure({ cls: "pose-b", accent, head: [192, 62], segments: [[182, 70, 128, 98], [128, 98, 74, 126], [178, 74, 184, 88], [184, 88, 194, 86]] })}
      ${arrow("M 150 42 L 166 56", accent)}
    `, accent, "Diagrama de flexões inclinadas");
  }
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [198, 78], segments: [[188, 84, 128, 102], [128, 102, 64, 124], [182, 86, 182, 126]] })}
    ${figure({ cls: "pose-b", accent, head: [204, 106], segments: [[192, 112, 130, 118], [130, 118, 64, 124], [186, 112, 174, 104], [174, 104, 182, 126]] })}
    ${arrow("M 148 70 L 148 96", accent)}
  `, accent, "Diagrama de flexões no chão");
}

function diagVPush(eq, accent) {
  if (eq === "wall") {
    return wrapSvg(`
      ${propWall(220)}
      ${figure({ ghost: true, cls: "pose-a", accent, head: [188, 98], segments: [[190, 88, 200, 56], [200, 56, 214, 24], [188, 88, 188, 126]] })}
      ${figure({ cls: "pose-b", accent, head: [188, 114], segments: [[190, 104, 202, 72], [202, 72, 214, 38], [190, 104, 176, 112], [176, 112, 188, 126]] })}
      ${arrow("M 156 58 L 156 96", accent)}
    `, accent, "Diagrama de flexões em pino na parede");
  }
  const chair = eq === "chair_or_bed" ? propChair(48, 86, 52) : "";
  const footY = eq === "chair_or_bed" ? 84 : 126;
  return wrapSvg(`
    ${chair}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [184, 88], segments: [[176, 80, 140, 44], [140, 44, 84, footY], [176, 82, 192, 126]] })}
    ${figure({ cls: "pose-b", accent, head: [206, 112], segments: [[192, 100, 146, 54], [146, 54, 84, footY], [190, 100, 174, 108], [174, 108, 192, 126]] })}
    ${arrow("M 196 68 L 214 96", accent)}
  `, accent, "Diagrama de flexões em V para ombros");
}

function diagDip(eq, accent) {
  if (eq === "chair_or_bed") {
    return wrapSvg(`
      ${propChair(66, 82, 54)}
      ${figure({ ghost: true, cls: "pose-a", accent, head: [134, 48], segments: [[132, 58, 134, 92], [134, 92, 196, 124], [126, 62, 116, 82]] })}
      ${figure({ cls: "pose-b", accent, head: [136, 70], segments: [[134, 80, 136, 112], [136, 112, 196, 124], [128, 84, 106, 80], [106, 80, 116, 82]] })}
      ${arrow("M 164 56 L 164 90", accent)}
    `, accent, "Diagrama de fundos de tríceps em cadeira");
  }
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [110, 74], segments: [[118, 82, 152, 98], [152, 98, 192, 98], [192, 98, 196, 126], [116, 84, 106, 126]] })}
    ${figure({ cls: "pose-b", accent, head: [110, 92], segments: [[118, 100, 152, 116], [152, 116, 192, 102], [192, 102, 196, 126], [116, 100, 98, 106], [98, 106, 106, 126]] })}
    ${arrow("M 152 62 L 152 88", accent)}
  `, accent, "Diagrama de mergulho de tríceps");
}

function diagHPull(eq, accent) {
  if (eq === "table") {
    return wrapSvg(`
      ${propTable()}
      ${figure({ ghost: true, cls: "pose-a", accent, head: [104, 104], segments: [[114, 108, 166, 114], [166, 114, 218, 124], [122, 106, 122, 68]] })}
      ${figure({ cls: "pose-b", accent, head: [104, 78], segments: [[114, 84, 166, 102], [166, 102, 218, 124], [122, 84, 108, 76], [108, 76, 122, 68]] })}
      ${arrow("M 148 104 L 148 76", accent)}
    `, accent, "Diagrama de remada invertida sob a mesa");
  }
  if (eq === "door_towel") {
    return wrapSvg(`
      ${propDoorTowel()}
      ${figure({ ghost: true, cls: "pose-a", accent, head: [114, 58], segments: [[122, 68, 148, 98], [148, 98, 174, 126], [128, 72, 176, 76]] })}
      ${figure({ cls: "pose-b", accent, head: [152, 46], segments: [[156, 56, 166, 94], [166, 94, 174, 126], [160, 64, 146, 76], [146, 76, 176, 76]] })}
      ${arrow("M 124 38 L 156 38", accent)}
    `, accent, "Diagrama de remada com toalha na porta");
  }
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [196, 114], segments: [[184, 118, 124, 122], [124, 122, 66, 124], [176, 116, 224, 112]] })}
    ${figure({ cls: "pose-b", accent, head: [192, 98], segments: [[182, 106, 124, 120], [124, 120, 66, 124], [174, 106, 152, 98]] })}
    ${arrow("M 164 82 L 142 82", accent)}
  `, accent, "Diagrama de puxada escapular no chão");
}

function diagSquat(eq, accent) {
  const prop = eq === "chair_or_bed" ? propChair(66, 86, 48) : eq === "wall" ? propWall(216) : "";
  return wrapSvg(`
    ${prop}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [142, 30], segments: [[142, 40, 142, 82], [142, 82, 144, 126], [142, 50, 168, 56]] })}
    ${figure({ cls: "pose-b", accent, head: [130, 58], segments: [[126, 68, 112, 98], [112, 98, 152, 98], [152, 98, 144, 126], [128, 72, 168, 70]] })}
    ${arrow("M 104 44 L 96 80", accent)}
  `, accent, "Diagrama de agachamento");
}

function diagUnilateralLeg(eq, accent) {
  const chair = eq === "chair_or_bed" ? propChair(52, 88, 48) : "";
  return wrapSvg(`
    ${chair}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [146, 32], segments: [[146, 42, 144, 80], [144, 80, 168, 126], [144, 80, 108, eq === "chair_or_bed" ? 86 : 126]] })}
    ${figure({ cls: "pose-b", accent, head: [146, 52], segments: [[146, 62, 142, 96], [142, 96, 174, 96], [174, 96, 170, 126], [142, 96, 126, 120], [126, 120, 96, eq === "chair_or_bed" ? 86 : 124]] })}
    ${arrow("M 186 44 L 186 78", accent)}
  `, accent, "Diagrama de agachamento unilateral e afundo");
}

function diagHinge(eq, accent) {
  const chair = eq === "chair_or_bed" ? propChair(52, 84, 52) : "";
  const shY = eq === "chair_or_bed" ? 82 : 120;
  return wrapSvg(`
    ${chair}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [76, shY - 2], segments: [[88, shY, 144, 122], [144, 122, 182, 96], [182, 96, 196, 126]] })}
    ${figure({ cls: "pose-b", accent, head: [76, shY - 2], segments: [[88, shY, 148, 86], [148, 86, 186, 86], [186, 86, 196, 126]] })}
    ${arrow("M 146 112 L 146 72", accent)}
  `, accent, "Diagrama de ponte de glúteos e cadeia posterior");
}

function diagCalves(accent) {
  return wrapSvg(`
    ${propWall(214)}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [148, 34], segments: [[148, 44, 148, 84], [148, 84, 148, 126], [148, 52, 210, 52]] })}
    ${figure({ cls: "pose-b", accent, head: [148, 22], segments: [[148, 32, 148, 72], [148, 72, 148, 114], [148, 114, 158, 126], [148, 42, 210, 48]] })}
    ${arrow("M 118 118 L 118 82", accent)}
  `, accent, "Diagrama de elevação de gémeos na parede");
}

function diagAntiExtension(eq, accent) {
  if (eq === "chair_or_bed") {
    return wrapSvg(`
      ${propChair(184, 84, 54)}
      ${figure({ cls: "pose-b", accent, head: [182, 54], segments: [[174, 62, 122, 94], [122, 94, 68, 126], [170, 68, 186, 84], [186, 84, 204, 84]] })}
      ${arrow("M 134 62 L 122 80", accent)}
    `, accent, "Diagrama de prancha inclinada");
  }
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [198, 94], segments: [[186, 100, 126, 112], [126, 112, 64, 124], [180, 102, 184, 124], [184, 124, 206, 124]] })}
    ${figure({ cls: "pose-b", accent, head: [210, 94], segments: [[198, 100, 138, 112], [138, 112, 76, 124], [192, 102, 186, 124], [186, 124, 208, 124]] })}
    ${arrow("M 122 84 L 166 84", accent)}
  `, accent, "Diagrama de prancha abdominal");
}

function diagAntiRotation(eq, accent) {
  const chair = eq === "chair_or_bed" ? propChair(52, 88, 46) : "";
  return wrapSvg(`
    ${chair}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [196, 68], segments: [[186, 76, 136, 98], [136, 98, 82, eq === "chair_or_bed" ? 86 : 124], [180, 80, 178, 124]] })}
    ${figure({ cls: "pose-b", accent, head: [196, 64], segments: [[186, 72, 136, 94], [136, 94, 82, eq === "chair_or_bed" ? 86 : 124], [136, 94, 96, 66], [180, 76, 178, 124], [180, 72, 186, 36]] })}
    ${arrow("M 136 116 L 136 100", accent)}
  `, accent, "Diagrama de estabilidade anti-rotação");
}

function diagFlexion(eq, accent) {
  if (eq === "chair_or_bed") {
    return wrapSvg(`
      ${propChair(98, 86, 84)}
      ${figure({ cls: "pose-b", accent, head: [122, 42], segments: [[122, 52, 122, 86], [122, 86, 184, 86], [124, 58, 128, 86]] })}
      ${arrow("M 156 108 L 156 92", accent)}
    `, accent, "Diagrama de flexão abdominal e L-Sit");
  }
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [80, 116], segments: [[92, 120, 152, 122], [152, 122, 214, 122], [96, 118, 62, 116]] })}
    ${figure({ cls: "pose-b", accent, head: [112, 74], segments: [[118, 84, 148, 118], [148, 118, 178, 84], [122, 88, 166, 86]] })}
    ${arrow("M 186 106 L 166 72", accent)}
  `, accent, "Diagrama de flexão abdominal no chão");
}

/* ==================== 5 ARQUÉTIPOS DE MOBILIDADE ==================== */

function diagMobAnkleCalf(accent) {
  return wrapSvg(`
    ${propWall(218)}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [154, 42], segments: [[156, 52, 142, 88], [142, 88, 174, 126], [142, 88, 98, 126], [158, 60, 214, 62]] })}
    ${figure({ cls: "pose-b", accent, head: [170, 44], segments: [[170, 54, 156, 90], [156, 90, 186, 104], [186, 104, 174, 126], [156, 90, 98, 126], [170, 62, 214, 62]] })}
    ${arrow("M 134 108 L 166 108", accent)}
  `, accent, "Diagrama de mobilidade de tornozelo e gémeos");
}

function diagMobHipQuad(accent) {
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [132, 42], segments: [[132, 52, 130, 92], [130, 92, 170, 94], [170, 94, 170, 126], [130, 92, 124, 124], [124, 124, 88, 124]] })}
    ${figure({ cls: "pose-b", accent, head: [152, 44], segments: [[152, 54, 150, 94], [150, 94, 188, 98], [188, 98, 182, 126], [150, 94, 124, 124], [124, 124, 88, 124]] })}
    ${arrow("M 118 76 L 146 76", accent)}
  `, accent, "Diagrama de alongamento de flexores da anca e quadricípite");
}

function diagMobHamstringGlute(accent) {
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [76, 116], segments: [[88, 120, 148, 122], [148, 122, 206, 122], [148, 122, 186, 82]] })}
    ${figure({ cls: "pose-b", accent, head: [76, 116], segments: [[88, 120, 148, 122], [148, 122, 206, 122], [148, 122, 146, 54], [98, 116, 146, 74]] })}
    ${arrow("M 182 68 Q 168 48 152 48", accent)}
  `, accent, "Diagrama de alongamento de isquiotibiais e glúteos");
}

function diagMobSpine(accent) {
  return wrapSvg(`
    ${figure({ ghost: true, cls: "pose-a", accent, head: [192, 76], segments: [[182, 84, 142, 92], [142, 92, 104, 84], [182, 84, 182, 126], [104, 84, 104, 126]] })}
    ${figure({ cls: "pose-b", accent, head: [192, 96], segments: [[182, 84, 142, 66], [142, 66, 104, 84], [182, 84, 182, 126], [104, 84, 104, 126]] })}
    ${arrow("M 142 98 L 142 54", accent)}
  `, accent, "Diagrama de mobilidade da coluna e torácica");
}

function diagMobShoulderUpper(accent) {
  return wrapSvg(`
    ${propWall(212)}
    ${figure({ ghost: true, cls: "pose-a", accent, head: [142, 34], segments: [[142, 44, 142, 86], [142, 86, 142, 126], [142, 54, 184, 54], [184, 54, 184, 34]] })}
    ${figure({ cls: "pose-b", accent, head: [158, 34], segments: [[158, 44, 158, 86], [158, 86, 148, 126], [158, 54, 206, 54], [206, 54, 206, 26]] })}
    ${arrow("M 118 46 L 148 46", accent)}
  `, accent, "Diagrama de abertura de ombros, peitoral e braços");
}

function pickMobilityArchetype(item) {
  const id = String(item.id || "");
  if (/ankle|gastrocnemius|soleus|foot_plantar/.test(id)) return "ankle_calf";
  if (/hip_flexor|quad|adductor|90_90|squat_pry/.test(id)) return "hip_quad";
  if (/hamstring|figure_four|knee_hugs/.test(id)) return "hamstring_glute";
  if (/cat_cow|thread_the_needle|open_book|worlds_greatest|downward_dog|lumbar_twist|sphinx/.test(id)) return "spine";
  return "shoulder_upper";
}

/**
 * Renderiza o SVG vetorial animado (Posição A ↔ B) para qualquer exercício de calistenia ou mobilidade.
 * @param {object} item - Exercício de EXERCISES_DB ou MOBILITY_DB (ou objeto parcial com pattern/id/equipment)
 * @param {'workout'|'mobility'} [accentType]
 */
export function renderExerciseDiagramSvg(item, accentType) {
  const isMob = accentType === "mobility" || (!item?.pattern && (String(item?.id || "").startsWith("mob_") || !!item?.muscle_relief));
  const accent = isMob ? "#A78BFA" : "#32D74B";

  if (isMob) {
    const arch = pickMobilityArchetype(item || {});
    if (arch === "ankle_calf") return diagMobAnkleCalf(accent);
    if (arch === "hip_quad") return diagMobHipQuad(accent);
    if (arch === "hamstring_glute") return diagMobHamstringGlute(accent);
    if (arch === "spine") return diagMobSpine(accent);
    return diagMobShoulderUpper(accent);
  }

  const pattern = item?.pattern || "h_push";
  const eq = item?.equipment || "none";
  switch (pattern) {
    case "h_push": return diagHPush(eq, accent);
    case "v_push": return diagVPush(eq, accent);
    case "triceps_dip": return diagDip(eq, accent);
    case "h_pull": return diagHPull(eq, accent);
    case "squat": return diagSquat(eq, accent);
    case "unilateral_leg": return diagUnilateralLeg(eq, accent);
    case "hinge": return diagHinge(eq, accent);
    case "calves": return diagCalves(accent);
    case "anti_extension": return diagAntiExtension(eq, accent);
    case "anti_rotation": return diagAntiRotation(eq, accent);
    case "flexion": return diagFlexion(eq, accent);
    default: return diagHPush("none", accent);
  }
}
