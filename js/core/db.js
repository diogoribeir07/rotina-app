/**
 * db.js — Persistência Offline-First em IndexedDB com espelho de segurança e configuração Cloud local.
 * As credenciais do GitHub (PAT) ficam EXCLUSIVAMENTE em localStorage no dispositivo.
 */

import { normalizeState } from "./schema.js";

const DB_NAME = "rotina_pessoal_v1";
const DB_VERSION = 1;
const STORE_NAME = "kv";
const STATE_KEY = "app_state";
const META_KEY = "sync_meta";
const CLOUD_CFG_LS_KEY = "rotina_cloud_cfg_v1";
const MIRROR_LS_KEY = "rotina_state_mirror_v1";

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponível"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Erro ao abrir IndexedDB"));
  });
}

async function idbGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbSet(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function requestPersistentStorage() {
  try {
    if (navigator?.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch (_) {
    // Silencioso em browsers sem suporte
  }
  return false;
}

export async function loadAppState() {
  try {
    const stored = await idbGet(STATE_KEY);
    if (stored) return normalizeState(stored);
  } catch (_) {
    // Fallback abaixo
  }
  try {
    const raw = localStorage.getItem(MIRROR_LS_KEY);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch (_) {
    // Novo estado
  }
  return normalizeState(null);
}

export async function saveAppState(state) {
  const clean = normalizeState(state);
  try {
    await idbSet(STATE_KEY, clean);
  } catch (_) {
    // Continua com espelho localStorage
  }
  try {
    localStorage.setItem(MIRROR_LS_KEY, JSON.stringify(clean));
  } catch (_) {
    // Quota localStorage opcional
  }
  return clean;
}

export async function loadSyncMeta() {
  try {
    const meta = await idbGet(META_KEY);
    if (meta) return meta;
  } catch (_) {
    // Ignora
  }
  return null;
}

export async function saveSyncMeta(meta) {
  try {
    await idbSet(META_KEY, meta);
  } catch (_) {
    // Ignora
  }
}

export function loadCloudConfig() {
  const defaults = {
    github_owner: "",
    github_repo: "",
    github_branch: "main",
    github_path: "data/rotina.json",
    github_token: "",
    device_name: /iPhone|iPad/i.test(navigator?.userAgent || "") ? "iPhone" : "Web"
  };
  try {
    const raw = localStorage.getItem(CLOUD_CFG_LS_KEY);
    if (!raw) return defaults;
    return Object.assign(defaults, JSON.parse(raw));
  } catch (_) {
    return defaults;
  }
}

export function saveCloudConfig(cfg) {
  const clean = {
    github_owner: String(cfg.github_owner || "").trim(),
    github_repo: String(cfg.github_repo || "").trim(),
    github_branch: String(cfg.github_branch || "main").trim() || "main",
    github_path: String(cfg.github_path || "data/rotina.json").trim().replace(/^\/+/, "") || "data/rotina.json",
    github_token: String(cfg.github_token || "").trim(),
    device_name: String(cfg.device_name || "iPhone").trim() || "iPhone"
  };
  localStorage.setItem(CLOUD_CFG_LS_KEY, JSON.stringify(clean));
  return clean;
}
