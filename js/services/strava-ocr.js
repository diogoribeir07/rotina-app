/**
 * strava-ocr.js — Pipeline OCR 100% client-side para prints do Strava (PT/EN).
 * - Carregamento lazy de Tesseract.js v6 (0 KB no arranque da PWA).
 * - Pré-processamento em <canvas> (~1280px, grayscale, inversão automática de Dark Mode).
 * - Libertação rigorosa do worker (`worker.terminate()`) e do canvas em `finally` para iOS WebKit.
 */

const TESSERACT_CDN_ESM = "https://cdn.jsdelivr.net/npm/tesseract.js@6/dist/tesseract.esm.min.js";

function toFloat(numStr) {
  const n = parseFloat(String(numStr || "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function parseHmsToSec(str) {
  const s = String(str || "").trim().toLowerCase();
  const hmsText = s.match(/(?:(\d{1,2})\s*h\s*)?(\d{1,3})\s*m(?:\s*(\d{1,2})\s*s)?/);
  if (hmsText) {
    return (Number(hmsText[1] || 0) * 3600) + (Number(hmsText[2] || 0) * 60) + Number(hmsText[3] || 0);
  }
  const hmsColon = s.match(/\b(\d{1,2}):(\d{2}):(\d{2})\b/);
  if (hmsColon) {
    return Number(hmsColon[1]) * 3600 + Number(hmsColon[2]) * 60 + Number(hmsColon[3]);
  }
  const msColon = s.match(/\b(\d{1,3}):(\d{2})\b/);
  if (msColon) {
    return Number(msColon[1]) * 60 + Number(msColon[2]);
  }
  return 0;
}

/**
 * Parser puro (testável sem rede nem imagem) para texto extraído de capturas do Strava em PT-PT, PT-BR e EN.
 */
export function parseStravaRunText(rawText) {
  const text = String(rawText || "")
    .replace(/\r/g, "\n")
    .replace(/[|]/g, " ")
    .replace(/[“”"]/g, "'");

  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const flat = lines.join(" ");

  let distance_km = 0;
  let pace_sec_per_km = 0;
  let duration_sec = 0;
  let elevation_m = 0;

  // 1. Distância (ex.: "5,42 km", "10.05km", ou valor próximo de Distância/Distance)
  const distKmMatches = [...flat.matchAll(/(\d{1,3}[.,]\d{1,2})\s*km\b/gi)];
  for (const m of distKmMatches) {
    const idx = m.index || 0;
    const before = flat.slice(Math.max(0, idx - 6), idx);
    if (!before.includes("/")) {
      const val = toFloat(m[1]);
      if (val >= 0.3 && val <= 150) {
        distance_km = Math.round(val * 100) / 100;
        break;
      }
    }
  }
  if (!distance_km) {
    const labeledDist = flat.match(/(?:dist[aâ]ncia|distance)[^\d]{0,18}(\d{1,3}[.,]\d{1,2})/i);
    if (labeledDist) {
      const val = toFloat(labeledDist[1]);
      if (val >= 0.3 && val <= 150) distance_km = Math.round(val * 100) / 100;
    }
  }

  // 2. Pace / Ritmo médio (ex.: "5:28 /km", "5'28/km", "05:28 / km")
  const paceWithUnit = flat.match(/\b(\d{1,2})\s*[:'’]\s*(\d{2})\s*(?:\/|por)\s*km\b/i);
  if (paceWithUnit) {
    const mins = Number(paceWithUnit[1]);
    const secs = Number(paceWithUnit[2]);
    if (mins >= 2 && mins <= 15 && secs < 60) {
      pace_sec_per_km = mins * 60 + secs;
    }
  }
  if (!pace_sec_per_km) {
    const labeledPace = flat.match(/(?:ritmo(?:\s+m[eé]dio)?|avg\s*pace|pace)[^\d]{0,20}(\d{1,2})\s*[:'’]\s*(\d{2})/i);
    if (labeledPace) {
      const mins = Number(labeledPace[1]);
      const secs = Number(labeledPace[2]);
      if (mins >= 2 && mins <= 15 && secs < 60) {
        pace_sec_per_km = mins * 60 + secs;
      }
    }
  }

  // 3. Tempo em Movimento (ex.: "29m 38s", "1h 04m", "00:29:38", "29:38")
  const timeTextMatch = flat.match(/\b(\d{1,2}\s*h\s*\d{1,2}\s*m(?:\s*\d{1,2}\s*s)?|\d{1,3}\s*m\s*\d{1,2}\s*s)\b/i);
  if (timeTextMatch) {
    duration_sec = parseHmsToSec(timeTextMatch[1]);
  }
  if (!duration_sec) {
    const labeledTime = flat.match(/(?:tempo(?:\s+em\s+movimento)?|moving\s*time|time|dura[cç][aã]o)[^\d]{0,24}(\d{1,2}:\d{2}:\d{2}|\d{1,3}:\d{2}|\d{1,2}\s*h\s*\d{1,2}\s*m|\d{1,3}\s*m\s*\d{1,2}\s*s)/i);
    if (labeledTime) {
      duration_sec = parseHmsToSec(labeledTime[1]);
    }
  }
  if (!duration_sec) {
    const hmsFallback = flat.match(/\b(\d{1,2}:\d{2}:\d{2})\b/);
    if (hmsFallback) {
      duration_sec = parseHmsToSec(hmsFallback[1]);
    } else {
      // Procura MM:SS que NÃO seja o pace já detetado nem hora do relógio
      const colonMatches = [...flat.matchAll(/\b(\d{1,3}):(\d{2})\b/g)];
      for (const cm of colonMatches) {
        const after = flat.slice((cm.index || 0) + cm[0].length, (cm.index || 0) + cm[0].length + 6);
        if (/^\s*\//.test(after)) continue; // É pace (/km)
        const sec = Number(cm[1]) * 60 + Number(cm[2]);
        if (sec === pace_sec_per_km) continue;
        if (distance_km > 0 && pace_sec_per_km > 0) {
          const expected = distance_km * pace_sec_per_km;
          if (Math.abs(sec - expected) <= expected * 0.12) {
            duration_sec = sec;
            break;
          }
        } else if (sec >= 180 && sec <= 18000) {
          duration_sec = sec;
          break;
        }
      }
    }
  }

  // 4. Elevação (ex.: "Ganho de elev. 45 m", "Elev Gain 120m")
  const labeledElev = flat.match(/(?:ganho\s+de\s+elev\.?|eleva[cç][aã]o|elev\.?\s*gain|elevation|desn[ií]vel)[^\d]{0,20}(\d{1,4})\s*m\b/i);
  if (labeledElev) {
    elevation_m = Number(labeledElev[1]) || 0;
  } else {
    // Procura linha específica com elevação acima ou abaixo de "XX m"
    for (let i = 0; i < lines.length; i++) {
      if (/(?:ganho\s+de\s+elev|eleva[cç][aã]o|elev\s*gain|elevation)/i.test(lines[i])) {
        const neighbor = `${lines[i - 1] || ""} ${lines[i]} ${lines[i + 1] || ""}`;
        const mVal = neighbor.match(/\b(\d{1,4})\s*m\b/i);
        if (mVal) {
          elevation_m = Number(mVal[1]) || 0;
          break;
        }
      }
    }
  }

  // 5. Reconciliação matemática (se faltou Tempo ou Pace, calcula automaticamente)
  if (distance_km > 0 && duration_sec > 0 && !pace_sec_per_km) {
    pace_sec_per_km = Math.round(duration_sec / distance_km);
  } else if (distance_km > 0 && pace_sec_per_km > 0 && !duration_sec) {
    duration_sec = Math.round(distance_km * pace_sec_per_km);
  } else if (duration_sec > 0 && pace_sec_per_km > 0 && !distance_km) {
    distance_km = Math.round((duration_sec / pace_sec_per_km) * 100) / 100;
  }

  const hits = [distance_km > 0, duration_sec > 0, pace_sec_per_km > 0].filter(Boolean).length;
  const confidence = hits === 3 ? "high" : hits >= 1 ? "medium" : "low";

  return {
    distance_km,
    duration_sec,
    pace_sec_per_km,
    elevation_m,
    confidence,
    rawText: text
  };
}

/** Redimensiona e otimiza contraste/inversão num canvas leve para evitar OOM no Safari iOS */
export async function preprocessImageForOcr(file, maxDim = 1280) {
  let bitmap = null;
  let objectUrl = null;
  let imgSource = null;
  let srcW = 0;
  let srcH = 0;

  try {
    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
      imgSource = bitmap;
      srcW = bitmap.width;
      srcH = bitmap.height;
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Não foi possível ler a imagem."));
        el.src = objectUrl;
      });
      imgSource = img;
      srcW = img.naturalWidth || img.width;
      srcH = img.naturalHeight || img.height;
    }

    const scale = Math.min(1, maxDim / Math.max(srcW, srcH, 1));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(imgSource, 0, 0, dstW, dstH);

    // Grayscale + deteção de Dark Mode + aumento de contraste
    const imgData = ctx.getImageData(0, 0, dstW, dstH);
    const data = imgData.data;
    let lumaSum = 0;
    const pixelCount = dstW * dstH;
    const lumas = new Uint8Array(pixelCount);

    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const y = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      lumas[p] = y;
      lumaSum += y;
    }

    const isDarkBg = (lumaSum / Math.max(1, pixelCount)) < 115;
    const contrast = 1.35;

    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      let v = isDarkBg ? 255 - lumas[p] : lumas[p];
      v = Math.round((v - 128) * contrast + 128);
      if (v < 0) v = 0;
      if (v > 255) v = 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  } finally {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Lê imagem da área de transferência (Safari iOS 16+ / Desktop).
 * IMPORTANTE: Invocar diretamente dentro do handler síncrono de `click` para preservar
 * o Transient User Activation exigido pelo WebKit.
 */
export function startClipboardImageRead() {
  if (!navigator?.clipboard?.read) {
    return Promise.reject(new Error("Área de transferência direta indisponível neste navegador."));
  }
  const readPromise = navigator.clipboard.read();
  return readPromise.then(async (items) => {
    for (const item of items) {
      const imgType = (item.types || []).find((t) => t.startsWith("image/"));
      if (imgType) {
        return await item.getType(imgType);
      }
    }
    throw new Error("Nenhuma imagem copiada na área de transferência.");
  });
}

/** Extrai imagem de um evento nativo `paste` (menu Colar do iOS ou Ctrl+V) */
export function extractImageFromPasteEvent(event) {
  const items = event?.clipboardData?.items;
  if (!items) return null;
  for (const item of items) {
    if (item.type && item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return null;
}

/**
 * Executa OCR completo sobre um print do Strava usando Tesseract.js v6 lazy-loaded.
 */
export async function extractRunFromScreenshot(file, onProgress = () => {}) {
  onProgress({ status: "A preparar imagem...", progress: 0.1 });
  const canvas = await preprocessImageForOcr(file, 1280);
  let worker = null;

  try {
    onProgress({ status: "A carregar motor OCR...", progress: 0.25 });
    const mod = await import(TESSERACT_CDN_ESM);
    const createWorker = mod.createWorker || (mod.default && mod.default.createWorker);
    if (!createWorker) {
      throw new Error("Motor Tesseract.js indisponível.");
    }

    worker = await createWorker(["por", "eng"], 1, {
      logger: (m) => {
        if (m && m.status === "recognizing text") {
          onProgress({ status: "A ler métricas do Strava...", progress: 0.4 + (m.progress || 0) * 0.55 });
        }
      }
    });

    await worker.setParameters({
      user_defined_dpi: "300",
      preserve_interword_spaces: "1"
    });

    const { data } = await worker.recognize(canvas);
    onProgress({ status: "A extrair valores...", progress: 0.98 });
    return parseStravaRunText(data?.text || "");
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch (_) {
        // Garante cleanup silencioso
      }
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}
