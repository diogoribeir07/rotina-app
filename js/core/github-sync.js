/**
 * github-sync.js — Sincronização bidirecional 24/7 com repositório privado do GitHub.
 * - Merge LWW por id + `updated_at` com relógio lógico híbrido e `tombstones` (TTL 365 dias).
 * - Reconciliação segura de `books.current_page` a partir das `readingLogs`.
 * - Controlo otimista por SHA com re-tentativa automática em conflito 409/422.
 */

import { APP_ID, COLLECTIONS, SNAPSHOT_VERSION } from "./schema.js";

const TOMBSTONE_TTL_MS = 365 * 24 * 60 * 60 * 1000;
const API = "https://api.github.com";

export function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(stableStringify).join(",") + "]";
  return (
    "{" +
    Object.keys(value)
      .sort()
      .filter((k) => value[k] !== undefined)
      .map((k) => JSON.stringify(k) + ":" + stableStringify(value[k]))
      .join(",") +
    "}"
  );
}

export function entitySig(entity) {
  const copy = {};
  Object.keys(entity || {}).forEach((k) => {
    if (k !== "updated_at") copy[k] = entity[k];
  });
  return stableStringify(copy);
}

function emptyCollectionMap() {
  const out = {};
  COLLECTIONS.forEach((c) => {
    out[c] = {};
  });
  return out;
}

export function newMeta(repoKey = "") {
  return {
    repoKey,
    initialized: false,
    maxStamp: 0,
    settingsSig: "",
    seen: emptyCollectionMap(),
    tombstones: emptyCollectionMap()
  };
}

export function normalizeMeta(meta, repoKey = "") {
  if (!meta || typeof meta !== "object" || (repoKey && meta.repoKey && meta.repoKey !== repoKey)) {
    return newMeta(repoKey);
  }
  const out = newMeta(repoKey || meta.repoKey || "");
  out.initialized = !!meta.initialized;
  out.maxStamp = Number(meta.maxStamp) || 0;
  out.settingsSig = String(meta.settingsSig || "");
  COLLECTIONS.forEach((c) => {
    out.seen[c] = Object.assign({}, (meta.seen || {})[c]);
    out.tombstones[c] = Object.assign({}, (meta.tombstones || {})[c]);
  });
  return out;
}

export function maxStamp(snapshot) {
  let max = 0;
  if (!snapshot || typeof snapshot !== "object") return max;
  const sStamp = Number(snapshot.settings_updated_at) || 0;
  if (sStamp > max) max = sStamp;

  COLLECTIONS.forEach((col) => {
    (snapshot[col] || []).forEach((e) => {
      const v = Number(e && e.updated_at) || 0;
      if (v > max) max = v;
    });
    const tombs = (snapshot.tombstones || {})[col] || {};
    Object.keys(tombs).forEach((id) => {
      const v = Number(tombs[id]) || 0;
      if (v > max) max = v;
    });
  });
  return max;
}

export function stampLocalChanges(data, meta, now = Date.now()) {
  let changed = false;
  const clock = Math.max(now, (Number(meta.maxStamp) || 0) + 1);

  const curSettingsSig = stableStringify(data.settings || {});
  if (!meta.initialized) {
    meta.settingsSig = curSettingsSig;
    if (data.settings_updated_at === undefined || data.settings_updated_at === null) {
      data.settings_updated_at = 0;
    }
  } else if (meta.settingsSig !== curSettingsSig) {
    data.settings_updated_at = clock;
    meta.settingsSig = curSettingsSig;
    changed = true;
  }

  COLLECTIONS.forEach((col) => {
    const seen = meta.seen[col];
    const present = new Set();
    (data[col] || []).forEach((e) => {
      if (!e || e.id === undefined || e.id === null) return;
      const id = String(e.id);
      present.add(id);
      const sig = entitySig(e);
      if (!meta.initialized) {
        seen[id] = sig;
        if (e.updated_at === undefined || e.updated_at === null) e.updated_at = 0;
        return;
      }
      if (seen[id] !== sig) {
        e.updated_at = clock;
        seen[id] = sig;
        changed = true;
      }
    });
    if (meta.initialized) {
      Object.keys(seen).forEach((id) => {
        if (!present.has(id)) {
          delete seen[id];
          meta.tombstones[col][id] = clock;
          changed = true;
        }
      });
    }
  });

  if (changed) meta.maxStamp = clock;
  meta.initialized = true;
  return changed;
}

export function markAllSeen(data, meta) {
  meta.settingsSig = stableStringify(data.settings || {});
  COLLECTIONS.forEach((col) => {
    meta.seen[col] = {};
    (data[col] || []).forEach((e) => {
      if (e && e.id !== undefined && e.id !== null) {
        meta.seen[col][String(e.id)] = entitySig(e);
      }
    });
  });
  meta.initialized = true;
}

export function buildSnapshot(data, meta, deviceName = "") {
  const snap = {
    app: APP_ID,
    version: SNAPSHOT_VERSION,
    updated_at: new Date().toISOString(),
    updated_by: deviceName || "",
    settings: data.settings || {},
    settings_updated_at: Number(data.settings_updated_at) || 0,
    tombstones: {}
  };
  COLLECTIONS.forEach((col) => {
    snap[col] = (data[col] || []).filter((e) => e && e.id !== undefined && e.id !== null);
    snap.tombstones[col] = Object.assign({}, (meta.tombstones || {})[col]);
  });
  return snap;
}

/** Reconcilia progresso de leitura para não regredir páginas entre dispositivos. */
export function reconcileBooksFromReadingLogs(books, readingLogs) {
  const maxPageByBook = new Map();
  (readingLogs || []).forEach((log) => {
    if (!log || !log.book_id) return;
    const endP = Number(log.end_page) || 0;
    if (endP > (maxPageByBook.get(log.book_id) || 0)) {
      maxPageByBook.set(log.book_id, endP);
    }
  });

  return (books || []).map((book) => {
    if (!book || book.status !== "reading") return book;
    const loggedMax = maxPageByBook.get(book.id) || 0;
    const current = Number(book.current_page) || 0;
    const total = Number(book.total_pages) || 0;
    if (loggedMax > current) {
      const clamped = total > 0 ? Math.min(loggedMax, total) : loggedMax;
      return Object.assign({}, book, { current_page: clamped });
    }
    return book;
  });
}

export function mergeSnapshots(local, remote, now = Date.now()) {
  local = local || {};
  remote = remote || {};
  const out = {
    app: APP_ID,
    version: SNAPSHOT_VERSION,
    tombstones: {}
  };

  const lSetTs = Number(local.settings_updated_at) || 0;
  const rSetTs = Number(remote.settings_updated_at) || 0;
  if (local.settings && remote.settings) {
    if (lSetTs > rSetTs) {
      out.settings = local.settings;
      out.settings_updated_at = lSetTs;
    } else {
      out.settings = remote.settings;
      out.settings_updated_at = rSetTs;
    }
  } else if (remote.settings) {
    out.settings = remote.settings;
    out.settings_updated_at = rSetTs;
  } else {
    out.settings = local.settings || {};
    out.settings_updated_at = lSetTs;
  }

  const stamp = (e) => Number(e && e.updated_at) || 0;

  COLLECTIONS.forEach((col) => {
    const tomb = {};
    [(local.tombstones || {})[col] || {}, (remote.tombstones || {})[col] || {}].forEach((src) => {
      Object.keys(src).forEach((id) => {
        tomb[id] = Math.max(tomb[id] || 0, Number(src[id]) || 0);
      });
    });

    const map = new Map();
    (remote[col] || []).forEach((e) => {
      if (e && e.id !== undefined && e.id !== null) map.set(String(e.id), e);
    });
    (local[col] || []).forEach((e) => {
      if (!e || e.id === undefined || e.id === null) return;
      const key = String(e.id);
      const current = map.get(key);
      if (!current || stamp(e) > stamp(current)) map.set(key, e);
    });

    const items = [];
    map.forEach((entity, key) => {
      if (tomb[key] !== undefined && tomb[key] >= stamp(entity)) return;
      items.push(entity);
      if (tomb[key] !== undefined) delete tomb[key];
    });

    Object.keys(tomb).forEach((id) => {
      if (tomb[id] > 0 && now - tomb[id] > TOMBSTONE_TTL_MS) delete tomb[id];
    });

    out[col] = items;
    out.tombstones[col] = tomb;
  });

  out.books = reconcileBooksFromReadingLogs(out.books, out.readingLogs);
  return out;
}

export function canonical(snapshot) {
  const view = {
    settings: snapshot.settings || {},
    settings_updated_at: Number(snapshot.settings_updated_at) || 0,
    tombstones: {}
  };
  COLLECTIONS.forEach((col) => {
    view[col] = (snapshot[col] || [])
      .slice()
      .sort((a, b) => (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0));
    view.tombstones[col] = (snapshot.tombstones || {})[col] || {};
  });
  return stableStringify(view);
}

export function sameContent(a, b) {
  if (!a || !b) return false;
  return canonical(a) === canonical(b);
}

export function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function fromBase64(b64) {
  const bin = atob(String(b64).replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function makeError(message, status, extra) {
  const err = new Error(message);
  err.status = status;
  if (extra) Object.assign(err, extra);
  return err;
}

function explain(status, fallback) {
  if (status === 401) return "Token inválido ou expirado. Gera um novo token no GitHub.";
  if (status === 403) return "Sem permissão. O token precisa de 'Contents: Read and write' neste repositório.";
  if (status === 404) return "Repositório não encontrado. Verifica utilizador, repositório e permissões.";
  return fallback || `Erro do GitHub (${status}).`;
}

export class GitHubStore {
  constructor(cfg) {
    this.owner = String(cfg.github_owner || "").trim();
    this.repo = String(cfg.github_repo || "").trim();
    this.branch = String(cfg.github_branch || "main").trim() || "main";
    this.path = String(cfg.github_path || "data/rotina.json").trim().replace(/^\/+/, "");
    this.token = String(cfg.github_token || "").trim();
  }

  isConfigured() {
    return !!(this.owner && this.repo && this.token);
  }

  repoKey() {
    return `${this.owner}/${this.repo}@${this.branch}:${this.path}`;
  }

  _repoUrl() {
    return `${API}/repos/${encodeURIComponent(this.owner)}/${encodeURIComponent(this.repo)}`;
  }

  _contentsUrl(withRef) {
    const p = this.path.split("/").map(encodeURIComponent).join("/");
    return `${this._repoUrl()}/contents/${p}` + (withRef ? `?ref=${encodeURIComponent(this.branch)}` : "");
  }

  async _request(method, url, body, accept) {
    const headers = {
      Authorization: `Bearer ${this.token}`,
      Accept: accept || "application/vnd.github+json"
    };
    const opts = { method, headers, cache: "no-store" };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    try {
      return await fetch(url, opts);
    } catch (_) {
      throw makeError("Sem ligação à internet.", 0, { offline: true });
    }
  }

  async testConnection() {
    const res = await this._request("GET", this._repoUrl());
    if (!res.ok) throw makeError(explain(res.status), res.status);
    const info = await res.json();
    return {
      ok: true,
      isPrivate: !!info.private,
      canWrite: !!(info.permissions && (info.permissions.push || info.permissions.admin)),
      fullName: info.full_name
    };
  }

  async read() {
    const res = await this._request("GET", this._contentsUrl(true));
    if (res.status === 404) {
      await this.testConnection();
      return { snapshot: null, sha: null };
    }
    if (!res.ok) throw makeError(explain(res.status), res.status);
    const info = await res.json();
    let text;
    if (info.content && info.encoding === "base64") {
      text = fromBase64(info.content);
    } else {
      const raw = await this._request("GET", this._contentsUrl(true), undefined, "application/vnd.github.raw+json");
      if (!raw.ok) throw makeError(explain(raw.status), raw.status);
      text = await raw.text();
    }
    try {
      return { snapshot: JSON.parse(text), sha: info.sha };
    } catch (_) {
      throw makeError("O ficheiro na cloud está corrompido.", 0);
    }
  }

  async write(snapshot, sha, message) {
    const body = {
      message: message || "Sync Rotina Ativa",
      content: toBase64(JSON.stringify(snapshot, null, 1)),
      branch: this.branch
    };
    if (sha) body.sha = sha;
    const res = await this._request("PUT", this._contentsUrl(false), body);
    if (res.status === 409 || res.status === 422) {
      throw makeError("Conflito de versão na cloud.", res.status, { conflict: true });
    }
    if (!res.ok) throw makeError(explain(res.status), res.status);
    const info = await res.json();
    return { sha: info.content && info.content.sha };
  }
}

/** Ciclo completo de sincronização com retry automático em conflito de SHA */
export async function syncWithGitHub({ store, state, meta, deviceName = "iPhone", now = Date.now(), maxRetries = 3 }) {
  const normMeta = normalizeMeta(meta, store.repoKey());
  stampLocalChanges(state, normMeta, now);

  let attempt = 0;
  while (attempt < maxRetries) {
    attempt += 1;
    const localSnap = buildSnapshot(state, normMeta, deviceName);
    const { snapshot: remoteSnap, sha } = await store.read();

    const merged = remoteSnap ? mergeSnapshots(localSnap, remoteSnap, now) : localSnap;
    const needPush = !remoteSnap || !sameContent(merged, remoteSnap);

    // Aplicar estado merged localmente
    const nextState = {
      settings: merged.settings || state.settings,
      settings_updated_at: Number(merged.settings_updated_at) || 0
    };
    COLLECTIONS.forEach((col) => {
      nextState[col] = merged[col] || [];
    });

    normMeta.tombstones = merged.tombstones || normMeta.tombstones;
    normMeta.maxStamp = Math.max(normMeta.maxStamp, maxStamp(merged));
    markAllSeen(nextState, normMeta);

    if (!needPush) {
      return { state: nextState, meta: normMeta, pushed: false, pulled: !sameContent(localSnap, merged) };
    }

    const pushSnap = buildSnapshot(nextState, normMeta, deviceName);
    try {
      await store.write(pushSnap, sha, `Sync Rotina (${deviceName})`);
      return { state: nextState, meta: normMeta, pushed: true, pulled: !!remoteSnap && !sameContent(localSnap, merged) };
    } catch (err) {
      if (err && err.conflict && attempt < maxRetries) {
        state = nextState;
        continue;
      }
      throw err;
    }
  }
  throw new Error("Não foi possível resolver conflito após várias tentativas.");
}

/**
 * Sobrescreve diretamente o ficheiro remoto com o estado local (para limpezas/correções manuais).
 * Gera tombstones para todos os IDs que existiam na cloud e foram removidos localmente,
 * impedindo que outros dispositivos voltem a ressuscitar registos antigos.
 */
export async function forcePushToGitHub({ store, state, meta, deviceName = "iPhone", now = Date.now() }) {
  const normMeta = normalizeMeta(meta, store.repoKey());
  const { snapshot: remoteSnap, sha } = await store.read();
  const clock = Math.max(now, (Number(normMeta.maxStamp) || 0) + 1, maxStamp(remoteSnap) + 1);

  COLLECTIONS.forEach((col) => {
    const localIds = new Set((state[col] || []).filter((e) => e && e.id != null).map((e) => String(e.id)));
    if (remoteSnap && Array.isArray(remoteSnap[col])) {
      remoteSnap[col].forEach((re) => {
        if (re && re.id != null && !localIds.has(String(re.id))) {
          normMeta.tombstones[col][String(re.id)] = clock;
        }
      });
    }
  });

  state.settings_updated_at = clock;
  normMeta.maxStamp = clock;
  markAllSeen(state, normMeta);
  const pushSnap = buildSnapshot(state, normMeta, deviceName);
  await store.write(pushSnap, sha, `Correção manual (${deviceName})`);
  return { state, meta: normMeta, pushed: true };
}
