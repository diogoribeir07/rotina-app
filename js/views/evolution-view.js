/**
 * evolution-view.js — Aba "Evolução": Score EWMA resiliente, Resumo dos Últimos 30 Dias e Heatmaps 3×10 (30 dias).
 */

import { icon } from "../icons-svg.js";
import { buildRoutineHeatmap, compute30DaySummary, computeConsistencyScore, getStatsStartDate } from "../core/ewma.js";

export function renderEvolutionView(container, ctx) {
  const { state, today } = ctx;
  const ewma = computeConsistencyScore(state, today);
  const summary30 = compute30DaySummary(state, today, 30);
  const statsStart = getStatsStartDate(state);
  const finishedBooksTotal = (state.books || []).filter((b) => b.status === "finished").length;

  const heatmaps = [
    { key: "water", label: "Hidratação", cardClass: "card-water", iconName: "drop" },
    { key: "workout", label: "Casa & Calistenia", cardClass: "card-workout", iconName: "dumbbell" },
    { key: "run", label: "Corrida (Strava)", cardClass: "card-run", iconName: "run" },
    { key: "mobility", label: "Mobilidade", cardClass: "card-mobility", iconName: "mobility" },
    { key: "reading", label: "Leitura", cardClass: "card-reading", iconName: "book" }
  ];

  container.innerHTML = `
    <!-- SCORE EWMA RESILIENTE -->
    <section class="card" style="--accent:var(--c-mobility);--accent-grad:linear-gradient(90deg,var(--c-water),var(--c-workout),var(--c-run),var(--c-reading));">
      <div class="card-head">
        <div class="card-label" style="color:var(--text-primary);">
          <span class="card-icon-badge" style="color:var(--c-water);background:var(--c-water-tint);">${icon("chart", 16)}</span>
          Consistência Resiliente
        </div>
        <div class="card-metric tabular" style="font-size:26px;">${ewma.score}%</div>
      </div>

      <div class="sub-banner-meta">
        Média móvel suavizada (EWMA): falhar um dia reduz apenas alguns pontos sem nunca apagar o teu esforço.${statsStart ? ` · A contar desde <strong>${statsStart}</strong>.` : ""}
      </div>

      <div class="field-grid-3">
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-water-border);">
          <span class="sub-banner-meta" style="color:var(--c-water);">Água</span>
          <strong class="tabular" style="font-size:18px;">${ewma.waterScore}%</strong>
        </div>
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-workout-border);">
          <span class="sub-banner-meta" style="color:var(--c-workout);">Movimento</span>
          <strong class="tabular" style="font-size:18px;">${ewma.moveScore}%</strong>
        </div>
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-reading-border);">
          <span class="sub-banner-meta" style="color:var(--c-reading);">Leitura</span>
          <strong class="tabular" style="font-size:18px;">${ewma.readingScore}%</strong>
        </div>
      </div>
    </section>

    <!-- RESUMO DOS ÚLTIMOS 30 DIAS -->
    <section class="card">
      <div class="card-head">
        <div class="card-label" style="color:var(--text-secondary);">Últimos 30 Dias</div>
        <span class="sub-banner-meta tabular">${finishedBooksTotal} ${finishedBooksTotal === 1 ? "livro lido" : "livros lidos"} (total)</span>
      </div>
      <div class="field-grid-2">
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-workout-border);">
          <span class="sub-banner-meta" style="color:var(--c-workout);">Treinos Casa</span>
          <strong class="tabular" style="font-size:20px;">${summary30.workouts30d}</strong>
        </div>
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-run-border);">
          <span class="sub-banner-meta" style="color:var(--c-run);">Corrida (30d)</span>
          <strong class="tabular" style="font-size:20px;">${summary30.runKm30d.toFixed(1).replace(".", ",")} km</strong>
        </div>
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-reading-border);">
          <span class="sub-banner-meta" style="color:var(--c-reading);">Páginas Lidas</span>
          <strong class="tabular" style="font-size:20px;">${summary30.pages30d.toLocaleString("pt-PT")}</strong>
        </div>
        <div class="log-item" style="flex-direction:column;align-items:flex-start;gap:2px;border-color:var(--c-water-border);">
          <span class="sub-banner-meta" style="color:var(--c-water);">Média Água / Dia</span>
          <strong class="tabular" style="font-size:20px;">${summary30.avgWaterMl30d.toLocaleString("pt-PT")} mL</strong>
        </div>
      </div>
    </section>

    <!-- HEATMAPS SIMÉTRICOS 4×7 POR COR (ÚLTIMAS 4 SEMANAS / 28 DIAS) -->
    ${heatmaps.map((hm) => {
      const cells = buildRoutineHeatmap(state, hm.key, 28, today);
      const activeCount = cells.filter((c) => c.level > 0).length;
      return `
        <section class="card ${hm.cardClass}">
          <div class="card-head">
            <div class="card-label">
              <span class="card-icon-badge">${icon(hm.iconName, 15)}</span>
              ${hm.label}
            </div>
            <span class="sub-banner-meta tabular">${activeCount} / 28 dias</span>
          </div>
          <div class="heatmap-grid" aria-label="Mapa de consistência de ${hm.label} nos últimos 28 dias">
            ${cells.map((c) => {
              const cls = [
                c.level > 0 ? `l${c.level}` : (c.hardDay ? "hard" : ""),
                c.isToday ? "is-today" : ""
              ].filter(Boolean).join(" ");
              return `<div class="heat-cell ${cls}" title="${c.date}"></div>`;
            }).join("")}
          </div>
        </section>
      `;
    }).join("")}
  `;
}
