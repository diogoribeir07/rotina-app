/**
 * reading-view.js — Aba "Leitura" (Âmbar Quente #FBBF24): Estante, API de Livros, Página Atual, Timer e Notas.
 */

import { icon } from "../icons-svg.js";
import { formatClockMMSS, newId, nowTimeHM, todayIso } from "../core/schema.js";
import { getBookProjection, getDailyReadingSummary } from "../core/synergies.js";
import { sanitizeCoverUrl, searchBooksOnline } from "../services/books-api.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderReadingView(container, ctx) {
  const { state, today, uiState, actions } = ctx;
  const shelf = uiState.readingSubTab || "reading";
  const todaySummary = getDailyReadingSummary(today, state);
  const allBooks = (state.books || []).slice().sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
  const filtered = allBooks.filter((b) => (b.status || "reading") === shelf);

  container.innerHTML = `
    <div class="segmented" role="tablist">
      <button class="seg-btn ${shelf === "reading" ? "active" : ""}" data-shelf="reading" data-accent="reading">A Ler</button>
      <button class="seg-btn ${shelf === "want" ? "active" : ""}" data-shelf="want" data-accent="reading">Quero Ler</button>
      <button class="seg-btn ${shelf === "finished" ? "active" : ""}" data-shelf="finished" data-accent="reading">Lidos</button>
    </div>

    <div class="header-top">
      <span class="synergy-badge tabular" style="--accent:var(--c-reading);--accent-tint:var(--c-reading-tint);">
        Hoje: +${todaySummary.pages} pág.${todaySummary.minutes ? ` · ${todaySummary.minutes}m` : ""}
      </span>
      <button class="btn btn-sm btn-solid" style="--accent:var(--c-reading)" data-action="open-add-book">
        ${icon("plus", 15)} Adicionar Livro
      </button>
    </div>

    ${filtered.length > 0 ? filtered.map((book) => {
      const proj = getBookProjection(book, state.readingLogs);
      return `
        <section class="card card-reading">
          <div class="book-row">
            ${book.cover_url
              ? `<img class="book-cover" src="${esc(book.cover_url)}" alt="Capa de ${esc(book.title)}" loading="lazy" />`
              : `<div class="book-cover">${icon("book", 22)}</div>`
            }
            <div class="book-meta">
              <div class="book-title">${esc(book.title)}</div>
              <div class="book-author">${esc(book.author || "Autor desconhecido")}</div>
              <div class="book-stats tabular">
                Pág. ${Number(book.current_page || 0)} de ${Number(book.total_pages || 0)} (${proj.percent}%)${proj.daysLeft ? ` · ~${proj.daysLeft} dias (${proj.avgPagesPerDay} pág./dia)` : ""}
              </div>
              <div class="progress-track" style="height:7px;margin-top:4px;">
                <div class="progress-fill" style="width:${proj.percent}%"></div>
              </div>
            </div>
          </div>

          <div class="btn-row">
            ${shelf === "reading" ? `
              <button class="btn btn-sm btn-accent" data-action="update-page" data-id="${esc(book.id)}">${icon("book", 14)} Atualizar Pág.</button>
              <button class="btn btn-sm" data-action="timer" data-id="${esc(book.id)}">${icon("timer", 14)} Sessão</button>
            ` : shelf === "want" ? `
              <button class="btn btn-sm btn-accent" data-action="start-book" data-id="${esc(book.id)}">${icon("play", 14)} Começar a Ler</button>
            ` : `
              <span class="synergy-badge" style="--accent:var(--c-reading);--accent-tint:var(--c-reading-tint);">Concluído ${esc(book.finished_date || "")}</span>
            `}
            <button class="btn btn-sm" style="flex:0 0 auto;min-width:44px;" data-action="edit-book" data-id="${esc(book.id)}" aria-label="Editar livro">${icon("edit", 15)}</button>
            <button class="btn btn-sm" style="flex:0 0 auto;min-width:44px;" data-action="notes" data-id="${esc(book.id)}" aria-label="Notas">${icon("note", 15)}</button>
            <button class="btn btn-sm" style="flex:0 0 auto;min-width:44px;" data-action="delete-book" data-id="${esc(book.id)}" aria-label="Apagar livro">${icon("trash", 15)}</button>
          </div>
        </section>
      `;
    }).join("") : `
      <div class="empty-state">
        Sem livros nesta estante.<br />
        Usa o botão <strong>+ Adicionar Livro</strong> para pesquisar por título ou ISBN.
      </div>
    `}
  `;

  container.onclick = (e) => {
    const tab = e.target.closest("[data-shelf]");
    if (tab) {
      uiState.readingSubTab = tab.dataset.shelf;
      actions.rerender();
      return;
    }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "open-add-book") actions.openAddBookSheet();
    else if (act === "update-page") actions.openUpdatePageSheet(btn.dataset.id);
    else if (act === "timer") actions.openReadingTimerSheet(btn.dataset.id);
    else if (act === "notes") actions.openBookNotesSheet(btn.dataset.id);
    else if (act === "edit-book") actions.openEditBookSheet(btn.dataset.id);
    else if (act === "start-book") {
      const b = state.books.find((x) => x.id === btn.dataset.id);
      if (b) {
        b.status = "reading";
        b.started_date = b.started_date || todayIso();
        b.updated_at = Date.now();
        uiState.readingSubTab = "reading";
        actions.commitState("Livro movido para A Ler");
      }
    } else if (act === "delete-book") {
      const b = state.books.find((x) => x.id === btn.dataset.id);
      const logCount = (state.readingLogs || []).filter((l) => l && l.book_id === btn.dataset.id).length;
      const msg = `Apagar "${b ? b.title : "livro"}"${logCount ? ` e o seu histórico (${logCount} registo${logCount === 1 ? "" : "s"} de páginas)` : ""}?`;
      if (!window.confirm(msg)) return;
      state.books = state.books.filter((x) => x.id !== btn.dataset.id);
      state.readingLogs = (state.readingLogs || []).filter((l) => !l || l.book_id !== btn.dataset.id);
      actions.commitState("Livro e histórico removidos");
    }
  };
}

/**
 * Corrige o histórico de páginas de um livro quando a página atual é baixada manualmente.
 * Sem isto, a reconciliação do sync (`reconcileBooksFromReadingLogs`) voltaria a subir a página.
 * - Registos que começam em/após `newPage` são removidos;
 * - Registos que atravessam `newPage` são cortados (end_page = newPage).
 */
export function correctReadingLogsForBook(readingLogs, bookId, newPage) {
  const target = Math.max(0, Number(newPage) || 0);
  const out = [];
  (readingLogs || []).forEach((log) => {
    if (!log || log.book_id !== bookId) {
      out.push(log);
      return;
    }
    const start = Number(log.start_page) || 0;
    const end = Number(log.end_page) || 0;
    if (end <= target) {
      out.push(log);
      return;
    }
    if (start >= target) return; // registo totalmente acima da nova página -> remove
    const pages = target - start;
    if (pages <= 0) return;
    out.push(Object.assign({}, log, { end_page: target, pages_read: pages, updated_at: Date.now() }));
  });
  return out;
}

const SHELF_LABELS = { reading: "A Ler", want: "Quero Ler", finished: "Lidos" };

/** Folha Editar Livro: título, autor, páginas, página atual, estante, datas, ISBN, capa + histórico */
export function showEditBookSheet(bookId, ctx) {
  const { uiState, openSheet, closeSheet, commitState } = ctx;
  const getBook = () => (ctx.state.books || []).find((b) => b.id === bookId);
  if (!getBook()) return;

  function renderPanel(panel) {
    const state = ctx.state;
    const book = getBook();
    if (!book) return closeSheet();
    const logs = (state.readingLogs || [])
      .filter((l) => l && l.book_id === book.id)
      .slice()
      .sort((a, b) => `${b.date} ${b.time || ""}`.localeCompare(`${a.date} ${a.time || ""}`));
    const status = book.status || "reading";

    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Editar Livro</h2>
        <button class="icon-btn" style="width:44px;height:44px;" data-act="close" aria-label="Fechar">${icon("close", 18)}</button>
      </div>

      <div class="field">
        <label for="ed-title">Título</label>
        <input id="ed-title" type="text" value="${esc(book.title)}" />
      </div>
      <div class="field">
        <label for="ed-author">Autor</label>
        <input id="ed-author" type="text" value="${esc(book.author || "")}" placeholder="Autor" />
      </div>

      <div class="field">
        <label>Estante</label>
        <div class="segmented" role="radiogroup">
          ${["want", "reading", "finished"].map((s) => `
            <button class="seg-btn ${status === s ? "active" : ""}" data-ed-status="${s}" data-accent="reading" type="button">${SHELF_LABELS[s]}</button>
          `).join("")}
        </div>
      </div>

      <div class="field-grid-2">
        <div class="field">
          <label for="ed-current">Página atual</label>
          <input id="ed-current" type="number" inputmode="numeric" min="0" value="${Number(book.current_page || 0)}" />
        </div>
        <div class="field">
          <label for="ed-total">Total de páginas</label>
          <input id="ed-total" type="number" inputmode="numeric" min="1" value="${Number(book.total_pages || 0)}" />
        </div>
      </div>
      <div id="ed-hint" class="status-box" style="display:none;"></div>

      <div class="field-grid-2">
        <div class="field">
          <label for="ed-started">Comecei em</label>
          <input id="ed-started" type="date" value="${esc(book.started_date || "")}" />
        </div>
        <div class="field">
          <label for="ed-finished">Terminei em</label>
          <input id="ed-finished" type="date" value="${esc(book.finished_date || "")}" />
        </div>
      </div>

      <div class="field-grid-2">
        <div class="field">
          <label for="ed-isbn">ISBN</label>
          <input id="ed-isbn" type="text" value="${esc(book.isbn || "")}" placeholder="978..." />
        </div>
        <div class="field">
          <label for="ed-cover">Capa (URL)</label>
          <input id="ed-cover" type="url" value="${esc(book.cover_url || "")}" placeholder="https://..." />
        </div>
      </div>

      <button class="btn btn-solid" style="--accent:var(--c-reading)" data-act="save">${icon("check", 16)} Guardar Alterações</button>

      <div class="field">
        <label>Histórico de páginas (${logs.length})</label>
        ${logs.length > 0 ? `
          <div class="list-stack">
            ${logs.map((l) => `
              <div class="log-item">
                <div class="sub-banner-info">
                  <div class="sub-banner-title tabular">+${Number(l.pages_read || 0)} pág. · ${Number(l.start_page || 0)} → ${Number(l.end_page || 0)}</div>
                  <div class="sub-banner-meta tabular">${esc(l.date)}${l.time ? ` · ${esc(l.time)}` : ""}${l.duration_sec ? ` · ${Math.round(Number(l.duration_sec) / 60)} min` : ""}</div>
                </div>
                <button class="icon-btn" style="width:44px;height:44px;" data-act="del-log" data-log-id="${esc(l.id)}" aria-label="Apagar registo">${icon("trash", 15)}</button>
              </div>
            `).join("")}
          </div>
        ` : `<div class="empty-state">Sem registos de páginas neste livro.</div>`}
      </div>
    `;

    let pickedStatus = status;
    const curInp = panel.querySelector("#ed-current");
    const totInp = panel.querySelector("#ed-total");
    const hint = panel.querySelector("#ed-hint");

    function updateHint() {
      const cur = Math.max(0, Number(curInp.value) || 0);
      const prev = Number(book.current_page) || 0;
      const affected = logs.filter((l) => (Number(l.end_page) || 0) > cur).length;
      if (cur < prev && affected > 0) {
        hint.style.display = "block";
        hint.className = "status-box";
        hint.textContent = `Ao baixar para a pág. ${cur}, ${affected} registo${affected === 1 ? "" : "s"} do histórico acima desta página ${affected === 1 ? "será corrigido" : "serão corrigidos"}.`;
      } else {
        hint.style.display = "none";
      }
    }
    curInp.oninput = updateHint;

    panel.onclick = (e) => {
      const stBtn = e.target.closest("[data-ed-status]");
      if (stBtn) {
        pickedStatus = stBtn.dataset.edStatus;
        panel.querySelectorAll("[data-ed-status]").forEach((b) => b.classList.toggle("active", b === stBtn));
        if (pickedStatus === "finished" && Number(totInp.value) > 0) {
          curInp.value = String(Number(totInp.value));
          if (!panel.querySelector("#ed-finished").value) panel.querySelector("#ed-finished").value = todayIso();
        }
        if (pickedStatus === "reading" && !panel.querySelector("#ed-started").value) {
          panel.querySelector("#ed-started").value = todayIso();
        }
        updateHint();
        return;
      }
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "close") return closeSheet();

      if (act === "del-log") {
        const logId = btn.dataset.logId;
        if (!window.confirm("Apagar este registo de páginas?")) return;
        ctx.state.readingLogs = (ctx.state.readingLogs || []).filter((l) => !l || l.id !== logId);
        commitState("Registo apagado");
        renderPanel(panel);
        return;
      }

      if (act === "save") {
        const liveBook = getBook();
        if (!liveBook) return closeSheet();
        const title = panel.querySelector("#ed-title").value.trim();
        if (!title) {
          panel.querySelector("#ed-title").focus();
          return;
        }
        const total = Math.max(1, Number(totInp.value) || Number(liveBook.total_pages) || 1);
        const current = Math.min(total, Math.max(0, Number(curInp.value) || 0));
        const prevPage = Number(liveBook.current_page) || 0;

        if (current < prevPage) {
          ctx.state.readingLogs = correctReadingLogsForBook(ctx.state.readingLogs, liveBook.id, current);
        }

        liveBook.title = title;
        liveBook.author = panel.querySelector("#ed-author").value.trim();
        liveBook.total_pages = total;
        liveBook.current_page = current;
        liveBook.status = pickedStatus;
        liveBook.isbn = panel.querySelector("#ed-isbn").value.trim();
        liveBook.cover_url = sanitizeCoverUrl(panel.querySelector("#ed-cover").value.trim());
        liveBook.started_date = panel.querySelector("#ed-started").value || (pickedStatus === "reading" ? todayIso() : liveBook.started_date || null);
        liveBook.finished_date = pickedStatus === "finished"
          ? (panel.querySelector("#ed-finished").value || todayIso())
          : (panel.querySelector("#ed-finished").value || null);
        liveBook.updated_at = Date.now();

        if (uiState) uiState.readingSubTab = pickedStatus;
        closeSheet();
        commitState("Livro atualizado");
      }
    };
  }

  openSheet((panel) => renderPanel(panel));
}

/** Folha Adicionar Livro com Cascata Google Books + Open Library + Edição Manual */
export function showAddBookSheet(ctx) {
  const { uiState, openSheet, closeSheet, commitState } = ctx;
  const defaultShelf = ["reading", "want", "finished"].includes(uiState?.readingSubTab) ? uiState.readingSubTab : "reading";
  let searchResults = [];

  openSheet((panel) => {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Adicionar Livro</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close">${icon("close", 18)}</button>
      </div>

      <div class="field">
        <label for="book-search">Pesquisar por título, autor ou ISBN (Google Books / Open Library)</label>
        <div style="display:flex;gap:8px;">
          <input id="book-search" type="search" placeholder="Ex.: Hábitos Atómicos ou 978989..." />
          <button class="btn btn-accent" style="flex:0 0 auto;--accent:var(--c-reading);--accent-tint:var(--c-reading-tint);--accent-border:var(--c-reading-border);" data-act="search">${icon("search", 16)}</button>
        </div>
      </div>

      <div id="book-search-results" class="list-stack"></div>

      <div class="field">
        <label for="bk-title">Título</label>
        <input id="bk-title" type="text" placeholder="Nome do livro" />
      </div>
      <div class="field-grid-2">
        <div class="field">
          <label for="bk-author">Autor</label>
          <input id="bk-author" type="text" placeholder="Autor" />
        </div>
        <div class="field">
          <label for="bk-pages">Total de páginas</label>
          <input id="bk-pages" type="number" inputmode="numeric" min="1" placeholder="Ex.: 320" />
        </div>
      </div>
      <div class="field-grid-2">
        <div class="field">
          <label for="bk-status">Estante</label>
          <select id="bk-status">
            <option value="reading" ${defaultShelf === "reading" ? "selected" : ""}>A Ler</option>
            <option value="want" ${defaultShelf === "want" ? "selected" : ""}>Quero Ler</option>
            <option value="finished" ${defaultShelf === "finished" ? "selected" : ""}>Concluído</option>
          </select>
        </div>
        <div class="field">
          <label for="bk-isbn">ISBN (opcional)</label>
          <input id="bk-isbn" type="text" placeholder="978..." />
        </div>
      </div>
      <input id="bk-cover" type="hidden" value="" />

      <button class="btn btn-solid" style="--accent:var(--c-reading)" data-act="save-book">
        ${icon("check", 16)} Guardar na Estante
      </button>
    `;

    async function doSearch() {
      const q = panel.querySelector("#book-search").value.trim();
      const resBox = panel.querySelector("#book-search-results");
      if (!q) return;
      resBox.innerHTML = `<div class="status-box">A pesquisar catálogo gratuito...</div>`;
      const { results } = await searchBooksOnline(q);
      searchResults = results;
      if (results.length === 0) {
        resBox.innerHTML = `<div class="status-box">Nenhum resultado online. Preenche manualmente abaixo em 1 toque.</div>`;
        return;
      }
      resBox.innerHTML = results.map((r, idx) => `
        <button class="log-item" style="text-align:left;width:100%;" data-pick="${idx}">
          <div style="display:flex;gap:10px;align-items:center;min-width:0;">
            ${r.cover_url ? `<img src="${esc(r.cover_url)}" alt="" style="width:36px;height:52px;object-fit:cover;border-radius:6px;flex-shrink:0;" />` : `<div style="width:36px;height:52px;border-radius:6px;background:var(--bg-card);display:flex;align-items:center;justify-content:center;color:var(--c-reading);flex-shrink:0;">${icon("book", 16)}</div>`}
            <div class="sub-banner-info">
              <div class="sub-banner-title">${esc(r.title)}</div>
              <div class="sub-banner-meta">${esc(r.author || "Autor")} ${r.total_pages ? `· ${r.total_pages} pág.` : ""}</div>
            </div>
          </div>
          <span class="synergy-badge" style="--accent:var(--c-reading);--accent-tint:var(--c-reading-tint);">Usar</span>
        </button>
      `).join("");
    }

    panel.querySelector("#book-search").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        doSearch();
      }
    };

    panel.onclick = (e) => {
      const pick = e.target.closest("[data-pick]");
      if (pick) {
        const chosen = searchResults[Number(pick.dataset.pick)];
        if (chosen) {
          panel.querySelector("#bk-title").value = chosen.title || "";
          panel.querySelector("#bk-author").value = chosen.author || "";
          if (chosen.total_pages) panel.querySelector("#bk-pages").value = String(chosen.total_pages);
          panel.querySelector("#bk-isbn").value = chosen.isbn || "";
          panel.querySelector("#bk-cover").value = sanitizeCoverUrl(chosen.cover_url || "");
          panel.querySelector("#book-search-results").innerHTML = `<div class="status-box ok">Campos preenchidos — podes ajustar o total de páginas se necessário.</div>`;
        }
        return;
      }
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      if (btn.dataset.act === "close") return closeSheet();
      if (btn.dataset.act === "search") return doSearch();
      if (btn.dataset.act === "save-book") {
        const title = panel.querySelector("#bk-title").value.trim();
        if (!title) return;
        const status = panel.querySelector("#bk-status").value;
        const totalPages = Math.max(1, Number(panel.querySelector("#bk-pages").value) || 200);
        if (!Array.isArray(ctx.state.books)) ctx.state.books = [];
        ctx.state.books.push({
          id: newId("bk"),
          title,
          author: panel.querySelector("#bk-author").value.trim(),
          isbn: panel.querySelector("#bk-isbn").value.trim(),
          cover_url: sanitizeCoverUrl(panel.querySelector("#bk-cover").value),
          total_pages: totalPages,
          current_page: status === "finished" ? totalPages : 0,
          status,
          started_date: status === "reading" ? todayIso() : null,
          finished_date: status === "finished" ? todayIso() : null,
          notes: [],
          updated_at: Date.now()
        });
        // Mostra logo a estante onde o livro foi guardado (antes ficava escondido noutra aba)
        if (uiState) uiState.readingSubTab = status;
        closeSheet();
        commitState(`Livro adicionado a ${status === "want" ? "Quero Ler" : status === "finished" ? "Lidos" : "A Ler"}`);
      }
    };
  });
}

/** Folha Atualizar Página Atual (2 toques) */
export function showUpdatePageSheet(bookId, ctx) {
  const { openSheet, closeSheet, commitState } = ctx;
  const getBook = () => (ctx.state.books || []).find((b) => b.id === bookId);
  const book = getBook();
  if (!book) return;

  openSheet((panel) => {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Atualizar Leitura</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close">${icon("close", 18)}</button>
      </div>
      <div class="sub-banner-meta">${esc(book.title)} · Página atual: <strong class="tabular">${Number(book.current_page || 0)} / ${Number(book.total_pages || 0)}</strong></div>
      <div class="field">
        <label for="new-page">Estou na página:</label>
        <input id="new-page" type="number" inputmode="numeric" min="0" max="${Number(book.total_pages || 9999)}" value="${Number(book.current_page || 0)}" />
      </div>
      <div id="delta-preview" class="status-box tabular">+0 páginas lidas nesta sessão</div>
      <button class="btn btn-solid" style="--accent:var(--c-reading)" data-act="save">${icon("check", 16)} Guardar Progresso</button>
    `;

    const inp = panel.querySelector("#new-page");
    const preview = panel.querySelector("#delta-preview");
    setTimeout(() => { inp.focus(); inp.select(); }, 60);

    inp.oninput = () => {
      const val = Number(inp.value) || 0;
      const prev = Number(book.current_page) || 0;
      if (val < prev) {
        preview.textContent = `Correção: volta à pág. ${val} (histórico acima desta página é ajustado)`;
      } else {
        preview.textContent = `+${val - prev} páginas lidas nesta atualização`;
      }
    };

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      if (btn.dataset.act === "close") return closeSheet();
      if (btn.dataset.act === "save") {
        const liveState = ctx.state;
        const liveBook = getBook();
        if (!liveBook) return closeSheet();
        const startPage = Number(liveBook.current_page) || 0;
        const total = Number(liveBook.total_pages) || 0;
        const endPage = Math.max(0, total > 0 ? Math.min(total, Number(inp.value) || 0) : (Number(inp.value) || 0));
        const delta = Math.max(0, endPage - startPage);

        if (endPage < startPage) {
          // Correção para baixo: ajusta histórico para o sync não voltar a subir a página
          liveState.readingLogs = correctReadingLogsForBook(liveState.readingLogs, liveBook.id, endPage);
          if (liveBook.status === "finished" && total > 0 && endPage < total) {
            liveBook.status = "reading";
            liveBook.finished_date = null;
          }
        }

        liveBook.current_page = endPage;
        if (total > 0 && endPage >= total) {
          liveBook.status = "finished";
          liveBook.finished_date = todayIso();
        }
        liveBook.updated_at = Date.now();

        if (delta > 0) {
          if (!Array.isArray(liveState.readingLogs)) liveState.readingLogs = [];
          liveState.readingLogs.push({
            id: newId("rl"),
            date: todayIso(),
            time: nowTimeHM(),
            book_id: liveBook.id,
            pages_read: delta,
            start_page: startPage,
            end_page: endPage,
            duration_sec: 0,
            mode: "pages",
            updated_at: Date.now()
          });
        }
        closeSheet();
        commitState(delta > 0 ? `+${delta} páginas registadas!` : endPage < startPage ? `Página corrigida para ${endPage}` : "Página atualizada");
      }
    };
  });
}

/** Folha Cronómetro de Sessão de Leitura */
export function showReadingTimerSheet(bookId, ctx) {
  const { openSheet, closeSheet, commitState } = ctx;
  const getBook = () => (ctx.state.books || []).find((b) => b.id === bookId);
  const book = getBook();
  if (!book) return;

  let accumulatedSec = 0;
  let resumedAtMs = Date.now();
  let running = true;
  let timerId = null;

  function getElapsedSec() {
    return running
      ? accumulatedSec + Math.max(0, Math.floor((Date.now() - resumedAtMs) / 1000))
      : accumulatedSec;
  }

  function stop() {
    if (running) {
      accumulatedSec = getElapsedSec();
    }
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    running = false;
  }

  openSheet((panel) => {
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Sessão de Leitura</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close">${icon("close", 18)}</button>
      </div>
      <div class="card card-reading" style="text-align:center;align-items:center;">
        <div class="exercise-name">${esc(book.title)}</div>
        <div class="timer-digits tabular" id="read-timer-val" style="font-size:44px;--accent:var(--c-reading);">00:00</div>
        <button class="btn btn-sm" id="read-toggle-btn" data-act="toggle">Pausar</button>
      </div>
      <div class="field">
        <label for="timer-end-page">Página onde terminaste (opcional)</label>
        <input id="timer-end-page" type="number" inputmode="numeric" value="${Number(book.current_page || 0)}" />
      </div>
      <button class="btn btn-solid" style="--accent:var(--c-reading)" data-act="finish">${icon("check", 16)} Terminar e Guardar</button>
    `;

    timerId = setInterval(() => {
      if (!running) return;
      const el = panel.querySelector("#read-timer-val");
      if (el) el.textContent = formatClockMMSS(getElapsedSec());
    }, 500);

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      if (btn.dataset.act === "close") {
        stop();
        closeSheet();
      } else if (btn.dataset.act === "toggle") {
        if (running) {
          accumulatedSec = getElapsedSec();
          running = false;
        } else {
          resumedAtMs = Date.now();
          running = true;
        }
        panel.querySelector("#read-toggle-btn").textContent = running ? "Pausar" : "Retomar";
      } else if (btn.dataset.act === "finish") {
        const finalElapsed = getElapsedSec();
        stop();
        const liveState = ctx.state;
        const liveBook = getBook();
        if (!liveBook) return closeSheet();
        const startPage = Number(liveBook.current_page) || 0;
        const endPage = Math.max(startPage, Number(panel.querySelector("#timer-end-page").value) || startPage);
        const delta = Math.max(0, endPage - startPage);
        const total = Number(liveBook.total_pages) || 0;
        liveBook.current_page = total > 0 ? Math.min(total, endPage) : endPage;
        if (total > 0 && liveBook.current_page >= total) {
          liveBook.status = "finished";
          liveBook.finished_date = todayIso();
        }
        liveBook.updated_at = Date.now();
        if (!Array.isArray(liveState.readingLogs)) liveState.readingLogs = [];
        liveState.readingLogs.push({
          id: newId("rl"),
          date: todayIso(),
          time: nowTimeHM(),
          book_id: liveBook.id,
          pages_read: delta,
          start_page: startPage,
          end_page: liveBook.current_page,
          duration_sec: Math.max(60, finalElapsed),
          mode: "timer",
          updated_at: Date.now()
        });
        closeSheet();
        commitState("Sessão de leitura guardada!");
      }
    };
  }, () => stop());
}

/** Folha Notas e Citações do Livro */
export function showBookNotesSheet(bookId, ctx) {
  const { openSheet, closeSheet, commitState } = ctx;
  const getBook = () => (ctx.state.books || []).find((b) => b.id === bookId);
  if (!getBook()) return;

  function renderPanel(panel) {
    const book = getBook();
    if (!book) return closeSheet();
    const notes = Array.isArray(book.notes) ? book.notes.slice().reverse() : [];
    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Notas — ${esc(book.title)}</h2>
        <button class="icon-btn" style="width:38px;height:38px;" data-act="close">${icon("close", 18)}</button>
      </div>
      <div class="field-grid-2">
        <div class="field">
          <label for="note-page">Página</label>
          <input id="note-page" type="number" inputmode="numeric" value="${Number(book.current_page || 0)}" />
        </div>
        <div class="field" style="justify-content:flex-end;">
          <button class="btn btn-solid" style="--accent:var(--c-reading)" data-act="add-note">${icon("plus", 15)} Guardar Nota</button>
        </div>
      </div>
      <div class="field">
        <label for="note-text">Ideia ou citação</label>
        <textarea id="note-text" rows="3" placeholder="Escreve uma frase ou apontamento rápido..."></textarea>
      </div>
      <div class="list-stack">
        ${notes.length > 0 ? notes.map((n) => `
          <div class="log-item" style="align-items:flex-start;">
            <div class="sub-banner-info">
              <div class="sub-banner-meta tabular" style="color:var(--c-reading);font-weight:700;">Pág. ${Number(n.page || 0)}</div>
              <div style="font-size:14px;color:var(--text-primary);margin-top:2px;">${esc(n.text)}</div>
            </div>
          </div>
        `).join("") : `<div class="empty-state">Ainda sem notas guardadas neste livro.</div>`}
      </div>
    `;

    panel.onclick = (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      if (btn.dataset.act === "close") return closeSheet();
      if (btn.dataset.act === "add-note") {
        const liveBook = getBook();
        if (!liveBook) return closeSheet();
        const text = panel.querySelector("#note-text").value.trim();
        if (!text) return;
        if (!Array.isArray(liveBook.notes)) liveBook.notes = [];
        liveBook.notes.push({
          id: newId("nt"),
          page: Math.max(0, Number(panel.querySelector("#note-page").value) || 0),
          text,
          created_at: new Date().toISOString()
        });
        liveBook.updated_at = Date.now();
        commitState("Nota guardada");
        renderPanel(panel);
      }
    };
  }

  openSheet((panel) => renderPanel(panel));
}
