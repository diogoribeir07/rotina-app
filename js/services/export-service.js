/**
 * export-service.js — Exportação e importação local de backup JSON (soberania total dos dados).
 */

import { APP_ID, SNAPSHOT_VERSION, normalizeState, todayIso } from "../core/schema.js";

export function exportStateAsJson(state) {
  const payload = {
    app: APP_ID,
    version: SNAPSHOT_VERSION,
    exported_at: new Date().toISOString(),
    data: state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rotina-ativa-backup-${todayIso()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedBackup(rawText) {
  const parsed = JSON.parse(rawText);
  const candidate = parsed && parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
  if (!candidate || typeof candidate !== "object") {
    throw new Error("Ficheiro JSON inválido.");
  }
  return normalizeState(candidate);
}
