/**
 * settings-sheet.js — Folha de Definições, Cloud GitHub Privado (PAT local), 3 Recipientes Editáveis e Exportação JSON.
 */

import { icon } from "../icons-svg.js";
import { loadCloudConfig, saveCloudConfig } from "../core/db.js";
import { GitHubStore } from "../core/github-sync.js";
import { exportStateAsJson, parseImportedBackup } from "../services/export-service.js";
import { getDailyReadingSummary } from "../core/synergies.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function showSettingsSheet(ctx) {
  const { today, actions, openSheet, closeSheet, commitState, triggerSync, showToast, replaceFullState, wipeCollections, setTodayReadingPages, forcePushCloud } = ctx;
  const state = ctx.state;
  const todayPages = getDailyReadingSummary(today, state).pages;
  const cfg = loadCloudConfig();
  const s = state.settings;
  const defaults = [
    { id: "c1", label: "Copo", ml: 250 },
    { id: "c2", label: "Caneca", ml: 350 },
    { id: "c3", label: "Garrafa", ml: 500 }
  ];
  const containers = [0, 1, 2].map((i) => s.water_containers?.[i] || defaults[i]);

  openSheet((panel) => {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Definições & Cloud GitHub</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close" aria-label="Fechar">${icon("close", 18)}</button>
      </div>

      <!-- CLOUD PRIVADA GITHUB -->
      <section class="card card-water" style="padding:14px;">
        <div class="card-label">${icon("cloud", 15)} Sincronização GitHub Privado (24/7)</div>
        <div class="sub-banner-meta">
          O token fica guardado <strong>apenas neste dispositivo</strong>. Podes usar o teu repositório privado atual (grava em <code>data/rotina.json</code> sem tocar nas Finanças).
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="gh-owner">Utilizador GitHub</label>
            <input id="gh-owner" type="text" value="${esc(cfg.github_owner)}" placeholder="diogoribeir07" />
          </div>
          <div class="field">
            <label for="gh-repo">Repositório Privado</label>
            <input id="gh-repo" type="text" value="${esc(cfg.github_repo)}" placeholder="rotina-data" />
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="gh-path">Ficheiro na Cloud</label>
            <input id="gh-path" type="text" value="${esc(cfg.github_path)}" />
          </div>
          <div class="field">
            <label for="gh-device">Dispositivo</label>
            <input id="gh-device" type="text" value="${esc(cfg.device_name)}" />
          </div>
        </div>
        <div class="field">
          <label for="gh-token">Token GitHub (Fine-Grained PAT · Contents: Read & Write)</label>
          <input id="gh-token" type="password" value="${esc(cfg.github_token)}" placeholder="github_pat_..." autocomplete="off" />
        </div>
        <div id="gh-test-msg" class="status-box" style="display:none;"></div>
        <div class="btn-row">
          <button class="btn btn-sm" data-act="test-gh">Testar Ligação</button>
          <button class="btn btn-sm btn-solid" style="--accent:var(--c-water)" data-act="save-gh">Guardar & Sincronizar</button>
        </div>
      </section>

      <!-- METAS E 3 RECIPIENTES PERSONALIZÁVEIS -->
      <section class="card card-workout" style="padding:14px;">
        <div class="card-label">${icon("settings", 15)} Metas & 3 Botões Rápidos de Água</div>
        <div class="field-grid-2">
          <div class="field">
            <label for="set-name">O teu nome</label>
            <input id="set-name" type="text" value="${esc(s.user_name)}" />
          </div>
          <div class="field">
            <label for="set-water">Água Base (mL)</label>
            <input id="set-water" type="number" inputmode="numeric" value="${Number(s.base_water_ml)}" />
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="set-bonus-run">Bónus Corrida (mL)</label>
            <input id="set-bonus-run" type="number" inputmode="numeric" value="${Number(s.run_water_bonus_ml)}" />
          </div>
          <div class="field">
            <label for="set-bonus-wk">Bónus Treino (mL)</label>
            <input id="set-bonus-wk" type="number" inputmode="numeric" value="${Number(s.workout_water_bonus_ml)}" />
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="set-move-wk">Sessões/Semana</label>
            <input id="set-move-wk" type="number" inputmode="numeric" min="1" max="7" value="${Number(s.weekly_move_target)}" />
          </div>
          <div class="field">
            <label for="set-read-pg">Leitura (pág./dia)</label>
            <input id="set-read-pg" type="number" inputmode="numeric" min="1" value="${Number(s.daily_reading_pages_target)}" />
          </div>
        </div>

        <div class="field">
          <label>3 Recipientes Habituais (o 4.º botão é sempre "+ Outro mL")</label>
          <div class="list-stack" style="gap:8px;">
            ${containers.map((c, idx) => `
              <div class="container-edit-row">
                <input type="text" data-c-label="${idx}" value="${esc(c.label)}" placeholder="Nome (ex.: Copo)" aria-label="Nome do recipiente ${idx + 1}" />
                <input type="number" inputmode="numeric" data-c-ml="${idx}" value="${Number(c.ml)}" min="25" max="3000" placeholder="mL" aria-label="Volume mL do recipiente ${idx + 1}" />
              </div>
            `).join("")}
          </div>
        </div>

        <button class="btn btn-solid" style="--accent:var(--c-workout)" data-act="save-prefs">${icon("check", 16)} Guardar Preferências</button>
      </section>

      <!-- BASE DE DADOS (CALISTENIA + MOBILIDADE) -->
      <section class="card card-mobility" style="padding:14px;">
        <div class="card-label">${icon("search", 15)} Base de Dados de Exercícios</div>
        <div class="sub-banner-meta">Explora os 55 exercícios de calistenia (escala 1–5) e 30 alongamentos de mobilidade (Gosto / Não gosto).</div>
        <div class="btn-row">
          <button class="btn btn-sm" data-act="open-db-workout">${icon("dumbbell", 14)} Calistenia (55)</button>
          <button class="btn btn-sm btn-accent" data-act="open-db-mobility">${icon("sun", 14)} Mobilidade (30)</button>
        </div>
      </section>

      <!-- BACKUP LOCAL -->
      <section class="card" style="padding:14px;">
        <div class="card-label" style="color:var(--text-secondary);">${icon("download", 15)} Soberania de Dados (Backup Local)</div>
        <div class="btn-row">
          <button class="btn btn-sm" data-act="export-json">${icon("download", 15)} Exportar JSON</button>
          <label class="btn btn-sm" style="cursor:pointer;">
            Importar JSON
            <input id="import-json-file" type="file" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      </section>

      <!-- MANUTENÇÃO / CORREÇÃO MANUAL (FECHADO POR DEFEITO — USO OCASIONAL) -->
      <details class="card" style="padding:14px;border-color:rgba(255,69,58,0.28);">
        <summary style="cursor:pointer;font-size:13px;font-weight:700;color:var(--text-secondary);list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:36px;">
          <span>${icon("settings", 14)} Manutenção &amp; Correção Manual</span>
          <span style="font-size:11px;color:var(--text-muted);font-weight:600;">Uso ocasional</span>
        </summary>

        <div class="list-stack" style="margin-top:12px;">
          <div class="field">
            <label>Início da contagem das estatísticas (${s.stats_start_date ? `desde ${esc(s.stats_start_date)}` : "automático · 1.º registo"})</label>
            <div class="btn-row">
              <button class="btn btn-sm btn-solid" style="--accent:var(--c-water)" data-act="stats-start-today">Começar Estatísticas Hoje</button>
              ${s.stats_start_date ? `<button class="btn btn-sm" style="flex:0 0 auto;" data-act="stats-start-clear">Repor</button>` : ""}
            </div>
          </div>

          <div class="field">
            <label for="fix-today-pages">Corrigir páginas lidas hoje (atual: ${todayPages} pág.)</label>
            <div style="display:flex;gap:8px;">
              <input id="fix-today-pages" type="number" inputmode="numeric" min="0" value="${todayPages}" />
              <button class="btn btn-sm btn-solid" style="flex:0 0 auto;--accent:var(--c-reading)" data-act="fix-today-pages">Aplicar</button>
            </div>
          </div>

          <div class="btn-row">
            <button class="btn btn-sm" data-act="reset-reading">Limpar Leitura</button>
            <button class="btn btn-sm" style="color:var(--c-danger);border-color:rgba(255,69,58,0.45);" data-act="reset-all">Apagar Tudo</button>
          </div>

          <button class="btn btn-sm" data-act="force-push-cloud">
            ${icon("cloud", 14)} Forçar Envio p/ GitHub (Sobrescrever Cloud)
          </button>
        </div>
      </details>
    `;

    function readFormCfg() {
      return {
        github_owner: panel.querySelector("#gh-owner").value.trim(),
        github_repo: panel.querySelector("#gh-repo").value.trim(),
        github_branch: "main",
        github_path: panel.querySelector("#gh-path").value.trim() || "data/rotina.json",
        github_token: panel.querySelector("#gh-token").value.trim(),
        device_name: panel.querySelector("#gh-device").value.trim() || "iPhone"
      };
    }

    const importFile = panel.querySelector("#import-json-file");
    importFile.onchange = async () => {
      const f = importFile.files && importFile.files[0];
      if (!f) return;
      try {
        const text = await f.text();
        const next = parseImportedBackup(text);
        await replaceFullState(next);
        closeSheet();
        showToast("Backup restaurado com sucesso");
      } catch (err) {
        showToast(`Erro ao importar: ${err.message}`);
      }
    };

    panel.onclick = async (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      const msgBox = panel.querySelector("#gh-test-msg");

      if (act === "close") return closeSheet();
      if (act === "open-db-workout") {
        actions.openFavoritesManagerSheet("workout");
        return;
      }
      if (act === "open-db-mobility") {
        actions.openFavoritesManagerSheet("mobility");
        return;
      }
      if (act === "stats-start-today") {
        ctx.state.settings = Object.assign({}, ctx.state.settings, { stats_start_date: today });
        closeSheet();
        commitState(`Estatísticas a contar desde hoje (${today})`);
        return;
      }
      if (act === "stats-start-clear") {
        ctx.state.settings = Object.assign({}, ctx.state.settings, { stats_start_date: null });
        closeSheet();
        commitState("Filtro de data das estatísticas removido");
        return;
      }
      if (act === "fix-today-pages") {
        const val = Math.max(0, Math.round(Number(panel.querySelector("#fix-today-pages").value) || 0));
        closeSheet();
        await setTodayReadingPages(val);
        return;
      }
      if (act === "force-push-cloud") {
        if (!window.confirm("Sobrescrever o ficheiro da cloud GitHub com os dados deste dispositivo?")) return;
        closeSheet();
        await forcePushCloud();
        return;
      }
      if (act === "reset-reading") {
        if (!window.confirm("Apagar TODOS os livros, páginas lidas e notas? Esta ação não pode ser desfeita.")) return;
        closeSheet();
        await wipeCollections(["books", "readingLogs"], "Leitura limpa");
        return;
      }
      if (act === "reset-all") {
        if (!window.confirm("Apagar TODOS os registos (água, treinos, corridas, mobilidade, leitura)? As Definições, Rotinas Guardadas e a ligação GitHub ficam. Esta ação não pode ser desfeita.")) return;
        closeSheet();
        await wipeCollections(["waterLogs", "workouts", "runs", "mobilityLogs", "books", "readingLogs", "dailyFlags"], "Todos os registos apagados");
        return;
      }
      if (act === "export-json") {
        exportStateAsJson(ctx.state);
        showToast("Backup JSON transferido");
      } else if (act === "test-gh") {
        const formCfg = readFormCfg();
        const store = new GitHubStore(formCfg);
        msgBox.style.display = "block";
        msgBox.className = "status-box";
        if (!store.isConfigured()) {
          msgBox.className = "status-box err";
          msgBox.textContent = "Preenche utilizador, repositório e token primeiro.";
          return;
        }
        msgBox.textContent = "A testar ligação...";
        try {
          const info = await store.testConnection();
          msgBox.className = info.canWrite ? "status-box ok" : "status-box err";
          msgBox.textContent = `Ligação OK: ${info.fullName} (${info.isPrivate ? "privado" : "público"}, ${info.canWrite ? "com escrita" : "sem permissão de escrita"})`;
        } catch (err) {
          msgBox.className = "status-box err";
          msgBox.textContent = err.message;
        }
      } else if (act === "save-gh") {
        saveCloudConfig(readFormCfg());
        msgBox.style.display = "block";
        msgBox.className = "status-box";
        msgBox.textContent = "Configuração guardada. A sincronizar...";
        const ok = await triggerSync(true);
        msgBox.className = ok ? "status-box ok" : "status-box err";
        msgBox.textContent = ok ? "Sincronizado com o GitHub com sucesso!" : "Guardado localmente — verifica as credenciais acima.";
      } else if (act === "save-prefs") {
        const nextContainers = [0, 1, 2].map((idx) => {
          const ml = Math.max(25, Number(panel.querySelector(`input[data-c-ml="${idx}"]`).value) || defaults[idx].ml);
          const label = panel.querySelector(`input[data-c-label="${idx}"]`).value.trim() || `${ml} mL`;
          return { id: `c${idx + 1}`, label, ml };
        });
        ctx.state.settings = Object.assign({}, ctx.state.settings, {
          user_name: panel.querySelector("#set-name").value.trim() || "Diogo",
          base_water_ml: Math.max(500, Number(panel.querySelector("#set-water").value) || 2000),
          run_water_bonus_ml: Math.max(0, Number(panel.querySelector("#set-bonus-run").value) || 500),
          workout_water_bonus_ml: Math.max(0, Number(panel.querySelector("#set-bonus-wk").value) || 350),
          weekly_move_target: Math.max(1, Math.min(7, Number(panel.querySelector("#set-move-wk").value) || 4)),
          daily_reading_pages_target: Math.max(1, Number(panel.querySelector("#set-read-pg").value) || 15),
          water_containers: nextContainers
        });
        closeSheet();
        commitState("Preferências guardadas");
      }
    };
  });
}
