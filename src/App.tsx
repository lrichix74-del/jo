import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Calendar,
  Shirt,
  User,
  Sparkles,
  Settings,
  Plus,
  Camera,
  Image as ImageIcon,
  Trash2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  Bell,
  BellOff,
  Download,
  Upload,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Scissors,
  Eraser,
  Paintbrush,
  Undo2,
  Wand2,
  Layers,
  Edit3,
  RefreshCw,
  Smartphone,
  AlertCircle,
  CalendarPlus,
  ArrowUp,
  ArrowDown,
  Maximize2,
} from 'lucide-react';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

type TabId = 'oggi' | 'armadio' | 'sagoma' | 'outfit' | 'impostazioni';

type Category =
  | 'Sopra'
  | 'Sotto'
  | 'Vestiti interi'
  | 'Scarpe'
  | 'Accessori/Borse';

type Season = 'Tutte' | 'Primavera' | 'Estate' | 'Autunno' | 'Inverno';

type ReminderOffset = 'none' | '0' | '15' | '30' | '60' | '120';

interface Garment {
  id: string;
  name: string;
  category: Category;
  season: Season;
  imageDataUrl: string;
  originalDataUrl?: string;
  createdAt: number;
}

interface PlacedItem {
  id: string;
  garmentId: string;
  x: number; // % 0..100
  y: number; // % 0..100
  widthPct: number; // % of stage width
  scale: number;
  rotation: number; // deg
  zIndex: number;
}

interface SavedOutfit {
  id: string;
  name: string;
  items: PlacedItem[];
  previewDataUrl: string;
  backgroundType: 'silhouette' | 'photo';
  backgroundPhotoUrl?: string;
  createdAt: number;
}

interface TaskItem {
  id: string;
  title: string;
  time?: string; // HH:MM
  done: boolean;
  reminderOffset: ReminderOffset;
  notified?: boolean;
}

interface DayPlan {
  dateKey: string; // YYYY-MM-DD
  outfitId?: string;
  tasks: TaskItem[];
}

interface AppSettings {
  id: 'main';
  customPhotoUrl?: string;
  silhouetteMode: 'silhouette' | 'photo';
}

const CATEGORIES: Category[] = [
  'Sopra',
  'Sotto',
  'Vestiti interi',
  'Scarpe',
  'Accessori/Borse',
];

const SEASONS: Season[] = [
  'Tutte',
  'Primavera',
  'Estate',
  'Autunno',
  'Inverno',
];

const REMINDER_OPTIONS: { value: ReminderOffset; label: string }[] = [
  { value: 'none', label: 'Nessun avviso' },
  { value: '0', label: "All'orario esatto" },
  { value: '15', label: '15 minuti prima' },
  { value: '30', label: '30 minuti prima' },
  { value: '60', label: '1 ora prima' },
  { value: '120', label: '2 ore prima' },
];

const TERESA_GREETINGS = [
  'Come vuole vestirsi oggi il mio amore?',
  'Buongiorno Teresa, scegliamo il look di oggi.',
  'Ogni dettaglio fa la differenza. Cosa mettiamo oggi?',
  'Il tuo spazio, senza fretta. Buona giornata, Teresa.',
  'Pronta per oggi? Ecco il tuo guardaroba.',
];

const STAGE_WIDTH = 300;
const STAGE_HEIGHT = 460;

// ============================================================================
// REALISTIC A-STANCE FEMALE SILHOUETTE SVG (natural parted legs for pants)
// ============================================================================

const REALISTIC_SILHOUETTE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 460" width="300" height="460">
  <defs>
    <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EFE7DC"/>
      <stop offset="55%" stop-color="#EBE1D3"/>
      <stop offset="100%" stop-color="#E5D9C8"/>
    </linearGradient>
    <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#C8B9A6" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#C8B9A6" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Soft floor shadow -->
  <ellipse cx="150" cy="442" rx="74" ry="8" fill="url(#floorShadow)"/>

  <!-- Head -->
  <ellipse cx="150" cy="43" rx="18" ry="22.5" fill="url(#bodyGrad)" stroke="#C6B7A4" stroke-width="1.4"/>

  <!-- Realistic standing female body with natural A-stance parted legs -->
  <path
    d="M 142 64
       C 142 71, 140 77, 134 80
       C 124 83, 112 85, 106 91
       C 99 98, 95 113, 91 136
       C 87 161, 82 189, 78 214
       C 76 226, 75 235, 79 239
       C 83 242, 88 238, 90 228
       C 94 208, 100 176, 105 151
       C 108 138, 111 124, 113 118
       C 115 130, 117 146, 119 158
       C 120 167, 119 175, 115 184
       C 108 197, 100 212, 99 229
       C 98 244, 100 264, 103 288
       C 106 311, 109 331, 109 343
       C 109 354, 104 374, 101 395
       C 98 412, 98 424, 96 430
       C 92 435, 84 438, 84 442
       C 84 445, 95 446, 106 445
       C 113 444, 117 440, 118 432
       C 119 422, 122 406, 126 388
       C 130 370, 132 354, 133 343
       C 135 326, 140 296, 145 268
       C 147 257, 148.5 251, 150 251
       C 151.5 251, 153 257, 155 268
       C 160 296, 165 326, 167 343
       C 168 354, 170 370, 174 388
       C 178 406, 181 422, 182 432
       C 183 440, 187 444, 194 445
       C 205 446, 216 445, 216 442
       C 216 438, 208 435, 204 430
       C 202 424, 202 412, 199 395
       C 196 374, 191 354, 191 343
       C 191 331, 194 311, 197 288
       C 200 264, 202 244, 201 229
       C 200 212, 192 197, 185 184
       C 181 175, 180 167, 181 158
       C 183 146, 185 130, 187 118
       C 189 124, 192 138, 195 151
       C 200 176, 206 208, 210 228
       C 212 238, 217 242, 221 239
       C 225 235, 224 226, 222 214
       C 218 189, 213 161, 209 136
       C 205 113, 201 98, 194 91
       C 188 85, 176 83, 166 80
       C 160 77, 158 71, 158 64
       Z"
    fill="url(#bodyGrad)"
    stroke="#C6B7A4"
    stroke-width="1.4"
    stroke-linejoin="round"
  />

  <!-- Subtle minimal anatomical guides -->
  <path d="M 134 91 Q 150 96 166 91" fill="none" stroke="#CBBCA8" stroke-width="1" stroke-linecap="round" opacity="0.7"/>
  <path d="M 124 174 Q 150 179 176 174" fill="none" stroke="#CBBCA8" stroke-width="0.9" stroke-dasharray="3 3" stroke-linecap="round" opacity="0.6"/>
  <line x1="150" y1="88" x2="150" y2="246" stroke="#CBBCA8" stroke-width="0.7" stroke-dasharray="2 5" opacity="0.45"/>
</svg>`;

const SILHOUETTE_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  REALISTIC_SILHOUETTE_SVG
)}`;

// ============================================================================
// DATE HELPERS (REAL DEVICE DATE ONLY — NO HARDCODED DATES)
// ============================================================================

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayKey(): string {
  return toDateKey(new Date());
}

function getTomorrowKey(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateKey(d);
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatItalianDate(key: string): string {
  const d = parseDateKey(key);
  const formatted = d.toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted
    .split(' ')
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

function formatMonthYear(year: number, monthIndex: number): string {
  const d = new Date(year, monthIndex, 1);
  const str = d.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatShortDate(key: string): string {
  const d = parseDateKey(key);
  const day = d.getDate();
  const mon = d.toLocaleDateString('it-IT', { month: 'short' }).replace('.', '');
  return `${day} ${mon.charAt(0).toUpperCase() + mon.slice(1)}`;
}

function getShortWeekday(key: string): string {
  const d = parseDateKey(key);
  const w = d.toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '');
  return w.charAt(0).toUpperCase() + w.slice(1, 3);
}

function getUpcomingDays(startKey: string, count = 7): string[] {
  const base = parseDateKey(startKey);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    out.push(toDateKey(d));
  }
  return out;
}

// Native mobile PWA notification helper (uses ServiceWorkerRegistration.showNotification on Android/iOS)
async function sendSystemNotification(
  title: string,
  body: string,
  tag = 'rt-reminder'
): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body,
    icon: './icon-192.png',
    badge: './icon-192.png',
    vibrate: [200, 100, 200],
    tag,
    renotify: true,
    requireInteraction: true,
    data: { url: './' },
  };

  try {
    if ('serviceWorker' in navigator) {
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        try {
          reg = await navigator.serviceWorker.register('./sw.js');
        } catch {
          // Ignore registration error
        }
      }
      const readyReg = reg || (await navigator.serviceWorker.ready);
      if (readyReg && typeof readyReg.showNotification === 'function') {
        await readyReg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fallback below
  }

  try {
    new Notification(title, {
      body,
      icon: './icon-192.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

function getGreetingForToday(todayKey: string): string {
  // Always feels warm and personal without being over the top
  const d = parseDateKey(todayKey);
  const dayOfYear = Math.floor(
    (d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000
  );
  // Make the signature phrase appear most often on even days or rotate gracefully
  if (dayOfYear % 2 === 0) return TERESA_GREETINGS[0];
  return TERESA_GREETINGS[(dayOfYear % (TERESA_GREETINGS.length - 1)) + 1];
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

// ============================================================================
// INDEXEDDB LOCAL STORAGE LAYER (100% LOCAL, ZERO SERVERS)
// ============================================================================

const DB_NAME = 'RT_Armadio_DB';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('garments')) {
        db.createObjectStore('garments', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('outfits')) {
        db.createObjectStore('outfits', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('dayPlans')) {
        db.createObjectStore('dayPlans', { keyPath: 'dateKey' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbClearAll(): Promise<void> {
  const db = await openDB();
  const stores = ['garments', 'outfits', 'dayPlans', 'settings'];
  await Promise.all(
    stores.map(
      (s) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(s, 'readwrite');
          tx.objectStore(s).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        })
    )
  );
}

// ============================================================================
// IMAGE PROCESSING, BACKGROUND REMOVAL & COMPOSITING
// ============================================================================

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

async function compressFileToDataUrl(file: File, maxDim = 820): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = await loadImage(rawUrl);
  let { naturalWidth: w, naturalHeight: h } = img;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/png');
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
  const binary = atob(parts[1]);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

// Smart local border flood-fill background remover fallback (handles uneven lighting better than flat color key)
async function localSmartRemoveBg(imageDataUrl: string): Promise<string> {
  const img = await loadImage(imageDataUrl);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample border pixels every ~12px to build representative background samples
  const samples: [number, number, number][] = [];
  const stepX = Math.max(4, Math.floor(w / 16));
  const stepY = Math.max(4, Math.floor(h / 16));
  for (let x = 0; x < w; x += stepX) {
    const iTop = x * 4;
    const iBot = ((h - 1) * w + x) * 4;
    samples.push([data[iTop], data[iTop + 1], data[iTop + 2]]);
    samples.push([data[iBot], data[iBot + 1], data[iBot + 2]]);
  }
  for (let y = 0; y < h; y += stepY) {
    const iLeft = y * w * 4;
    const iRight = (y * w + (w - 1)) * 4;
    samples.push([data[iLeft], data[iLeft + 1], data[iLeft + 2]]);
    samples.push([data[iRight], data[iRight + 1], data[iRight + 2]]);
  }

  const colorDist = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) => {
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
  };

  const minBgDist = (idx4: number) => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    let best = 999;
    for (let s = 0; s < samples.length; s++) {
      const d = colorDist(r, g, b, samples[s][0], samples[s][1], samples[s][2]);
      if (d < best) best = d;
    }
    return best;
  };

  const threshold = 34;
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const tryPush = (px: number, py: number) => {
    const p = py * w + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (minBgDist(p * 4) <= threshold) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const cur4 = cur * 4;
    const cr = data[cur4];
    const cg = data[cur4 + 1];
    const cb = data[cur4 + 2];

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const nb = neighbors[k];
      if (nb < 0 || visited[nb]) continue;
      visited[nb] = 1;
      const nb4 = nb * 4;
      const dLocal = colorDist(cr, cg, cb, data[nb4], data[nb4 + 1], data[nb4 + 2]);
      const dGlobal = minBgDist(nb4);
      if (dGlobal <= threshold || (dLocal <= 14 && dGlobal <= threshold + 16)) {
        isBg[nb] = 1;
        queue[tail++] = nb;
      }
    }
  }

  // Apply alpha + soft 1px feathering on boundary
  for (let i = 0; i < w * h; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (!isBg[p]) {
        const bgNeighbors =
          isBg[p - 1] + isBg[p + 1] + isBg[p - w] + isBg[p + w];
        if (bgNeighbors >= 2) {
          data[p * 4 + 3] = Math.round(data[p * 4 + 3] * 0.55);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

async function autoRemoveBackground(originalDataUrl: string): Promise<{
  resultDataUrl: string;
  usedFallback: boolean;
}> {
  try {
    const mod: any = await import('@imgly/background-removal');
    const removeBgFn = mod.removeBackground || mod.default;
    if (typeof removeBgFn !== 'function') {
      throw new Error('Funzione removeBackground non disponibile');
    }
    const inputBlob = dataUrlToBlob(originalDataUrl);
    const outBlob: Blob = await removeBgFn(inputBlob);
    const outUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(outBlob);
    });
    return { resultDataUrl: outUrl, usedFallback: false };
  } catch {
    const fallbackUrl = await localSmartRemoveBg(originalDataUrl);
    return { resultDataUrl: fallbackUrl, usedFallback: true };
  }
}

function trimTransparentCanvas(sourceCanvas: HTMLCanvasElement, padding = 10): string {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = imgData[(y * w + x) * 4 + 3];
      if (alpha > 15) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) {
    return sourceCanvas.toDataURL('image/png');
  }

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(w - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(h - cropY, maxY - minY + 1 + padding * 2);

  const out = document.createElement('canvas');
  out.width = Math.max(1, cropW);
  out.height = Math.max(1, cropH);
  const outCtx = out.getContext('2d')!;
  outCtx.drawImage(sourceCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return out.toDataURL('image/png');
}

// Render composite outfit preview INCLUDING silhouette SVG or custom photo underneath!
async function renderOutfitComposite(
  placedItems: PlacedItem[],
  garmentsMap: Map<string, Garment>,
  backgroundType: 'silhouette' | 'photo',
  customPhotoUrl?: string
): Promise<string> {
  const W = STAGE_WIDTH * 2; // 600
  const H = STAGE_HEIGHT * 2; // 920
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Warm cream backdrop
  ctx.fillStyle = '#F7F3EC';
  ctx.fillRect(0, 0, W, H);

  // 1. Always draw either custom photo OR realistic A-stance silhouette underneath!
  if (backgroundType === 'photo' && customPhotoUrl) {
    try {
      const bgImg = await loadImage(customPhotoUrl);
      // CSS object-cover math
      const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      const canvasRatio = W / H;
      let sx = 0;
      let sy = 0;
      let sw = bgImg.naturalWidth;
      let sh = bgImg.naturalHeight;
      if (imgRatio > canvasRatio) {
        sw = bgImg.naturalHeight * canvasRatio;
        sx = (bgImg.naturalWidth - sw) / 2;
      } else {
        sh = bgImg.naturalWidth / canvasRatio;
        sy = (bgImg.naturalHeight - sh) / 2;
      }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
    } catch {
      // Fallback to silhouette if custom photo fails
      const silImg = await loadImage(SILHOUETTE_DATA_URL);
      ctx.drawImage(silImg, 0, 0, W, H);
    }
  } else {
    try {
      const silImg = await loadImage(SILHOUETTE_DATA_URL);
      ctx.drawImage(silImg, 0, 0, W, H);
    } catch {
      // Ignore
    }
  }

  // 2. Draw garments in exact zIndex order with matching transform math
  const ordered = [...placedItems].sort((a, b) => a.zIndex - b.zIndex);
  for (const item of ordered) {
    const g = garmentsMap.get(item.garmentId);
    if (!g) continue;
    try {
      const img = await loadImage(g.imageDataUrl);
      const drawW = (item.widthPct / 100) * W;
      const drawH = drawW * (img.naturalHeight / Math.max(1, img.naturalWidth));

      ctx.save();
      ctx.translate((item.x / 100) * W, (item.y / 100) * H);
      ctx.scale(item.scale, item.scale);
      ctx.rotate((item.rotation * Math.PI) / 180);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    } catch {
      // Skip broken garment
    }
  }

  return canvas.toDataURL('image/png');
}

// Default placement coordinates tailored to the realistic A-stance silhouette
function getDefaultPlacement(category: Category, existingCount: number): Omit<PlacedItem, 'id' | 'garmentId'> {
  const baseZ = existingCount + 10;
  switch (category) {
    case 'Sopra':
      return { x: 50, y: 31, widthPct: 45, scale: 1, rotation: 0, zIndex: baseZ + 20 };
    case 'Sotto':
      return { x: 50, y: 63, widthPct: 50, scale: 1, rotation: 0, zIndex: baseZ + 10 };
    case 'Vestiti interi':
      return { x: 50, y: 46, widthPct: 49, scale: 1, rotation: 0, zIndex: baseZ + 15 };
    case 'Scarpe':
      return { x: 50, y: 92, widthPct: 36, scale: 1, rotation: 0, zIndex: baseZ + 5 };
    case 'Accessori/Borse':
      return { x: 76, y: 50, widthPct: 26, scale: 1, rotation: 0, zIndex: baseZ + 30 };
    default:
      return { x: 50, y: 50, widthPct: 44, scale: 1, rotation: 0, zIndex: baseZ };
  }
}

// ============================================================================
// NOTIFICATIONS & ICS CALENDAR EXPORT
// ============================================================================

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18); // A5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // Ignore audio error
  }
}

function downloadTaskIcs(dateKey: string, task: TaskItem) {
  const [y, m, d] = dateKey.split('-');
  const [hh, mm] = (task.time || '09:00').split(':');
  const startStr = `${y}${m}${d}T${hh || '09'}${mm || '00'}00`;
  const endHour = String((Number(hh || '9') + 1) % 24).padStart(2, '0');
  const endStr = `${y}${m}${d}T${endHour}${mm || '00'}00`;

  const offsetMin = task.reminderOffset === 'none' ? 15 : Number(task.reminderOffset);
  const triggerStr = offsetMin === 0 ? 'PT0M' : `-PT${offsetMin}M`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RWT//Il Guardaroba di Teresa//IT',
    'BEGIN:VEVENT',
    `UID:${task.id}@rt-armadio`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${task.title.replace(/[,;\n]/g, ' ')}`,
    'DESCRIPTION:Promemoria creato da R🤍T',
    'BEGIN:VALARM',
    `TRIGGER:${triggerStr}`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${task.title.replace(/[,;\n]/g, ' ')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `promemoria-${dateKey}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// MANUAL CUTOUT EDITOR MODAL (LASSO + ERASER + RESTORE + UNDO)
// ============================================================================

type CutoutTool = 'lasso' | 'erase' | 'restore';

interface CutoutEditorModalProps {
  initialOriginalUrl: string;
  initialCutoutUrl: string;
  initialName?: string;
  initialCategory?: Category;
  initialSeason?: Season;
  isEditingExisting?: boolean;
  onCancel: () => void;
  onSave: (payload: {
    name: string;
    category: Category;
    season: Season;
    imageDataUrl: string;
    originalDataUrl: string;
  }) => void;
}

const CutoutEditorModal: React.FC<CutoutEditorModalProps> = ({
  initialOriginalUrl,
  initialCutoutUrl,
  initialName = '',
  initialCategory = 'Sopra',
  initialSeason = 'Tutte',
  isEditingExisting = false,
  onCancel,
  onSave,
}) => {
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<Category>(initialCategory);
  const [season, setSeason] = useState<Season>(initialSeason);

  const [tool, setTool] = useState<CutoutTool>('lasso');
  const [brushSize, setBrushSize] = useState(26);
  const [processing, setProcessing] = useState(false);
  const [hint, setHint] = useState(
    'Traccia col dito attorno al vestito: tutto il resto verrà cancellato.'
  );
  const [canUndo, setCanUndo] = useState(false);

  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lassoPointsRef = useRef<{ x: number; y: number }[]>([]);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  // Initialize canvases once images load
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [origImg, cutImg] = await Promise.all([
          loadImage(initialOriginalUrl),
          loadImage(initialCutoutUrl),
        ]);
        if (!mounted) return;

        const w = origImg.naturalWidth;
        const h = origImg.naturalHeight;

        const origCanvas = document.createElement('canvas');
        origCanvas.width = w;
        origCanvas.height = h;
        origCanvas.getContext('2d')!.drawImage(origImg, 0, 0, w, h);
        origCanvasRef.current = origCanvas;

        const workCanvas = workCanvasRef.current;
        const overlayCanvas = overlayCanvasRef.current;
        if (workCanvas && overlayCanvas) {
          workCanvas.width = w;
          workCanvas.height = h;
          overlayCanvas.width = w;
          overlayCanvas.height = h;
          const ctx = workCanvas.getContext('2d')!;
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(cutImg, 0, 0, w, h);
          historyRef.current = [];
          setCanUndo(false);
        }
      } catch {
        // Ignore load error
      }
    })();
    return () => {
      mounted = false;
    };
  }, [initialOriginalUrl, initialCutoutUrl]);

  const pushHistory = () => {
    const wc = workCanvasRef.current;
    if (!wc) return;
    const ctx = wc.getContext('2d')!;
    const snap = ctx.getImageData(0, 0, wc.width, wc.height);
    historyRef.current.push(snap);
    if (historyRef.current.length > 15) {
      historyRef.current.shift();
    }
    setCanUndo(historyRef.current.length > 0);
  };

  const handleUndo = () => {
    const wc = workCanvasRef.current;
    if (!wc || historyRef.current.length === 0) return;
    const prev = historyRef.current.pop()!;
    wc.getContext('2d')!.putImageData(prev, 0, 0);
    setCanUndo(historyRef.current.length > 0);
    setHint('Ultimo passaggio annullato.');
  };

  const handleRestoreFullPhoto = () => {
    const wc = workCanvasRef.current;
    const oc = origCanvasRef.current;
    if (!wc || !oc) return;
    pushHistory();
    const ctx = wc.getContext('2d')!;
    ctx.clearRect(0, 0, wc.width, wc.height);
    ctx.drawImage(oc, 0, 0);
    setHint('Foto intera ripristinata. Usa "Traccia capo" per ritagliarla a mano.');
  };

  const handleRerunAuto = async () => {
    const wc = workCanvasRef.current;
    if (!wc) return;
    setProcessing(true);
    try {
      const { resultDataUrl, usedFallback } = await autoRemoveBackground(initialOriginalUrl);
      const img = await loadImage(resultDataUrl);
      pushHistory();
      const ctx = wc.getContext('2d')!;
      ctx.clearRect(0, 0, wc.width, wc.height);
      ctx.drawImage(img, 0, 0, wc.width, wc.height);
      setHint(
        usedFallback
          ? 'Scontorno rapido completato. Rifinisci i bordi con Traccia capo o Gomma.'
          : 'Scontorno automatico applicato. Puoi rifinire i dettagli col dito.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = overlayCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const drawBrushStroke = (
    from: { x: number; y: number },
    to: { x: number; y: number },
    mode: 'erase' | 'restore'
  ) => {
    const wc = workCanvasRef.current;
    const oc = origCanvasRef.current;
    if (!wc || !oc) return;
    const ctx = wc.getContext('2d')!;
    const radius = Math.max(6, (brushSize / 320) * wc.width);

    if (mode === 'erase') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = radius * 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    } else {
      // Paint pixels back from original canvas smoothly along segment
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / Math.max(2, radius * 0.35)));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = from.x + dx * t;
        const py = from.y + dy * t;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(oc, 0, 0);
        ctx.restore();
      }
    }
  };

  const renderLassoOverlay = (points: { x: number; y: number }[]) => {
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d')!;
    ctx.clearRect(0, 0, ov.width, ov.height);
    if (points.length < 2) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 30, 28, 0.14)';
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(4, ov.width * 0.008);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = '#1F1E1C';
    ctx.lineWidth = Math.max(2, ov.width * 0.0045);
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.restore();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    drawingRef.current = true;

    if (tool === 'lasso') {
      lassoPointsRef.current = [pt];
      renderLassoOverlay([pt]);
    } else {
      pushHistory();
      lastPtRef.current = pt;
      drawBrushStroke(pt, pt, tool);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const pt = getCanvasPoint(e);

    if (tool === 'lasso') {
      const pts = lassoPointsRef.current;
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 4) {
        pts.push(pt);
        renderLassoOverlay(pts);
      }
    } else {
      if (lastPtRef.current) {
        drawBrushStroke(lastPtRef.current, pt, tool);
      }
      lastPtRef.current = pt;
    }
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;

    if (tool === 'lasso') {
      const pts = lassoPointsRef.current;
      const ov = overlayCanvasRef.current;
      const wc = workCanvasRef.current;
      if (ov) {
        ov.getContext('2d')!.clearRect(0, 0, ov.width, ov.height);
      }
      if (wc && pts.length >= 4) {
        pushHistory();
        const mask = document.createElement('canvas');
        mask.width = wc.width;
        mask.height = wc.height;
        const mCtx = mask.getContext('2d')!;
        mCtx.beginPath();
        mCtx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          mCtx.lineTo(pts[i].x, pts[i].y);
        }
        mCtx.closePath();
        mCtx.fillStyle = '#000';
        mCtx.fill();

        const wCtx = wc.getContext('2d')!;
        wCtx.save();
        wCtx.globalCompositeOperation = 'destination-in';
        wCtx.drawImage(mask, 0, 0);
        wCtx.restore();
        setHint('Perfetto! Tutto ciò che era fuori dal contorno è stato rimosso.');
      }
      lassoPointsRef.current = [];
    } else {
      lastPtRef.current = null;
    }
  };

  const handleConfirmSave = () => {
    const wc = workCanvasRef.current;
    if (!wc) return;
    const trimmed = trimTransparentCanvas(wc, 10);
    onSave({
      name: name.trim() || `${category} #${Math.floor(Math.random() * 90 + 10)}`,
      category,
      season,
      imageDataUrl: trimmed,
      originalDataUrl: initialOriginalUrl,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1F1E1C]/60 backdrop-blur-sm flex items-end sm:items-center justify-center">
      <div className="w-full max-w-md max-h-[94dvh] bg-[#FAF7F2] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#E5DCCF]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#FFFEFB] border-b border-[#EAE2D6] flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#1F1E1C]">
              {isEditingExisting ? 'Rifinisci capo' : 'Nuovo capo'}
            </h3>
            <p className="text-[11px] text-[#7D756A]">
              Ritaglio automatico + rifinitura manuale
            </p>
          </div>
          <button
            onClick={onCancel}
            className="w-9 h-9 rounded-full bg-[#F3EDE3] flex items-center justify-center text-[#1F1E1C]"
            aria-label="Chiudi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body scrollable */}
        <div className="overflow-y-auto px-4 py-3 space-y-3.5" style={{ touchAction: 'pan-y' }}>
          {/* Canvas Editor Box */}
          <div className="relative rounded-2xl overflow-hidden border border-[#DFD5C5] checkerboard flex items-center justify-center h-[270px] bg-[#F4EFE6]">
            <canvas
              ref={workCanvasRef}
              className="max-w-full max-h-full object-contain pointer-events-none select-none"
            />
            <canvas
              ref={overlayCanvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              style={{ touchAction: 'none' }}
              className="absolute inset-0 w-full h-full object-contain cursor-crosshair"
            />
            {processing && (
              <div className="absolute inset-0 bg-[#FAF7F2]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-[#1F1E1C]" />
                <span className="text-xs font-medium text-[#1F1E1C]">
                  Rimozione sfondo in corso...
                </span>
              </div>
            )}
          </div>

          {/* Helper text */}
          <p className="text-[11px] text-[#6B6359] text-center leading-snug px-1">
            {hint}
          </p>

          {/* Main 3 Manual Tools */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setTool('lasso');
                setHint('Traccia col dito il contorno del vestito: il resto si cancella.');
              }}
              className={`py-2 px-2 rounded-xl text-xs font-medium flex flex-col items-center gap-1 border transition ${
                tool === 'lasso'
                  ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C]'
                  : 'bg-[#FFFEFB] text-[#1F1E1C] border-[#E5DCCF]'
              }`}
            >
              <Scissors className="w-4 h-4" />
              <span>Traccia capo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTool('erase');
                setHint('Passa il dito sui bordi di sfondo rimasti per cancellarli.');
              }}
              className={`py-2 px-2 rounded-xl text-xs font-medium flex flex-col items-center gap-1 border transition ${
                tool === 'erase'
                  ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C]'
                  : 'bg-[#FFFEFB] text-[#1F1E1C] border-[#E5DCCF]'
              }`}
            >
              <Eraser className="w-4 h-4" />
              <span>Gomma</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTool('restore');
                setHint('Passa il dito sulle parti del capo che vuoi far riapparire.');
              }}
              className={`py-2 px-2 rounded-xl text-xs font-medium flex flex-col items-center gap-1 border transition ${
                tool === 'restore'
                  ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C]'
                  : 'bg-[#FFFEFB] text-[#1F1E1C] border-[#E5DCCF]'
              }`}
            >
              <Paintbrush className="w-4 h-4" />
              <span>Ripristina</span>
            </button>
          </div>

          {/* Brush size slider for erase/restore */}
          {tool !== 'lasso' && (
            <div className="bg-[#FFFEFB] border border-[#E7DFD2] rounded-xl px-3.5 py-2 flex items-center gap-3">
              <span className="text-[11px] font-medium text-[#6B6359] shrink-0">
                Pennello
              </span>
              <input
                type="range"
                min={10}
                max={64}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full accent-[#1F1E1C]"
              />
              <span className="text-[11px] text-[#1F1E1C] w-7 text-right font-mono">
                {brushSize}
              </span>
            </div>
          )}

          {/* Secondary Utility Actions */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="flex-1 py-2 rounded-xl bg-[#FFFEFB] border border-[#E5DCCF] text-[11px] font-medium text-[#1F1E1C] flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Annulla
            </button>
            <button
              type="button"
              onClick={handleRerunAuto}
              disabled={processing}
              className="flex-1 py-2 rounded-xl bg-[#FFFEFB] border border-[#E5DCCF] text-[11px] font-medium text-[#1F1E1C] flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Rifai auto
            </button>
            <button
              type="button"
              onClick={handleRestoreFullPhoto}
              className="flex-1 py-2 rounded-xl bg-[#FFFEFB] border border-[#E5DCCF] text-[11px] font-medium text-[#1F1E1C] flex items-center justify-center gap-1.5"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Foto intera
            </button>
          </div>

          {/* Metadata Form */}
          <div className="space-y-2.5 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-[#6B6359] mb-1">
                Nome del capo
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Es. Jeans larghi, Maglione crema..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFEFB] border border-[#E2D9CB] text-sm text-[#1F1E1C] focus:outline-none focus:border-[#1F1E1C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#6B6359] mb-1">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FFFEFB] border border-[#E2D9CB] text-xs text-[#1F1E1C] focus:outline-none focus:border-[#1F1E1C]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B6359] mb-1">
                  Stagione
                </label>
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value as Season)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FFFEFB] border border-[#E2D9CB] text-xs text-[#1F1E1C] focus:outline-none focus:border-[#1F1E1C]"
                >
                  {SEASONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-4 py-3 bg-[#FFFEFB] border-t border-[#EAE2D6] flex gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-3 rounded-xl bg-[#F3EDE3] text-xs font-medium text-[#1F1E1C]"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={handleConfirmSave}
            disabled={processing}
            className="flex-1 py-3 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {isEditingExisting ? 'Salva modifiche' : "Salva nell'Armadio"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN APPLICATION: R🤍T
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('oggi');
  const [todayKey, setTodayKey] = useState<string>(getTodayKey);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getTodayKey);

  // Core persisted data
  const [garments, setGarments] = useState<Garment[]>([]);
  const [outfits, setOutfits] = useState<SavedOutfit[]>([]);
  const [dayPlans, setDayPlans] = useState<Record<string, DayPlan>>({});
  const [settings, setSettings] = useState<AppSettings>({
    id: 'main',
    silhouetteMode: 'silhouette',
  });
  const [isLoaded, setIsLoaded] = useState(false);

  // UI feedback & notifications
  const [toast, setToast] = useState<string | null>(null);
  const [activeReminderBanner, setActiveReminderBanner] = useState<{
    title: string;
    time?: string;
  } | null>(null);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [notifPermission, setNotifPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Oggi section state
  const [showCalendar, setShowCalendar] = useState(false);
  const [calViewDate, setCalViewDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('');
  const [newTaskReminder, setNewTaskReminder] = useState<ReminderOffset>('60');
  const [showOutfitPickerModal, setShowOutfitPickerModal] = useState(false);

  // Armadio section state
  const [filterCat, setFilterCat] = useState<string>('Tutti');
  const [filterSeason, setFilterSeason] = useState<string>('Tutte');
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [cutoutModalData, setCutoutModalData] = useState<{
    editingId?: string;
    originalUrl: string;
    cutoutUrl: string;
    name?: string;
    category?: Category;
    season?: Season;
  } | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Sagoma section state
  const [placedItems, setPlacedItems] = useState<PlacedItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [sagomaFilterCat, setSagomaFilterCat] = useState<string>('Tutti');
  const [editingOutfitId, setEditingOutfitId] = useState<string | null>(null);
  const [showSaveOutfitModal, setShowSaveOutfitModal] = useState(false);
  const [outfitNameInput, setOutfitNameInput] = useState('');
  const [isSavingOutfit, setIsSavingOutfit] = useState(false);
  const customPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Smooth touch gesture refs for Sagoma stage
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    itemId: string;
    mode: 'drag' | 'pinch';
    rect: DOMRect;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origScale: number;
    origRotation: number;
    startDist: number;
    startAngle: number;
    startMidX: number;
    startMidY: number;
  } | null>(null);

  // Outfit section state
  const [assignDateModalOutfitId, setAssignDateModalOutfitId] = useState<string | null>(null);
  const [assignDateInput, setAssignDateInput] = useState<string>(getTodayKey);

  // Settings section state
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Capture PWA beforeinstallprompt event
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Cleanup past dayPlans (dateKey < current real today) while preserving garments & outfits
  const runDateRolloverAndCleanup = useCallback(async () => {
    const currentToday = getTodayKey();
    setTodayKey(currentToday);
    setSelectedDateKey((prev) => (prev < currentToday ? currentToday : prev));

    try {
      const allPlans = await dbGetAll<DayPlan>('dayPlans');
      const kept: Record<string, DayPlan> = {};
      for (const p of allPlans) {
        if (p.dateKey < currentToday) {
          await dbDelete('dayPlans', p.dateKey);
        } else {
          kept[p.dateKey] = p;
        }
      }
      setDayPlans(kept);
    } catch {
      // Ignore DB error
    }
  }, []);

  // Initial load from IndexedDB + automatic cleanup
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedGarments, loadedOutfits, loadedPlans, loadedSettings] =
          await Promise.all([
            dbGetAll<Garment>('garments'),
            dbGetAll<SavedOutfit>('outfits'),
            dbGetAll<DayPlan>('dayPlans'),
            dbGetAll<AppSettings>('settings'),
          ]);

        if (!active) return;

        const currentToday = getTodayKey();
        const keptPlans: Record<string, DayPlan> = {};
        for (const p of loadedPlans) {
          if (p.dateKey < currentToday) {
            await dbDelete('dayPlans', p.dateKey);
          } else {
            keptPlans[p.dateKey] = p;
          }
        }

        setGarments(loadedGarments.sort((a, b) => b.createdAt - a.createdAt));
        setOutfits(loadedOutfits.sort((a, b) => b.createdAt - a.createdAt));
        setDayPlans(keptPlans);
        if (loadedSettings.length > 0) {
          setSettings(loadedSettings[0]);
        }
      } finally {
        if (active) setIsLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Automatic midnight rollover timer + visibilitychange check
  useEffect(() => {
    let timerId: number;
    const scheduleNextMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        2
      );
      const ms = Math.max(1000, nextMidnight.getTime() - now.getTime());
      timerId = window.setTimeout(() => {
        runDateRolloverAndCleanup();
        scheduleNextMidnight();
      }, ms);
    };

    scheduleNextMidnight();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        const nowKey = getTodayKey();
        if (nowKey !== todayKey) {
          runDateRolloverAndCleanup();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [todayKey, runDateRolloverAndCleanup]);

  // Sync today's upcoming reminders with the Service Worker so background notifications fire properly
  useEffect(() => {
    if (!isLoaded || !('serviceWorker' in navigator)) return;
    const plan = dayPlans[todayKey];
    const now = new Date();
    const reminders = (plan?.tasks || [])
      .filter((t) => !t.done && !t.notified && t.time && t.reminderOffset !== 'none')
      .map((t) => {
        const [hh, mm] = (t.time || '').split(':').map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
        const triggerAt = target.getTime() - Number(t.reminderOffset) * 60 * 1000;
        const offsetLabel =
          t.reminderOffset === '0'
            ? `Alle ${t.time}`
            : `Tra ${t.reminderOffset} min (alle ${t.time})`;
        return {
          id: t.id,
          triggerAt,
          body: `${t.title} — ${offsetLabel}`,
        };
      })
      .filter(Boolean);

    navigator.serviceWorker.ready
      .then((reg) => {
        reg.active?.postMessage({ type: 'SYNC_REMINDERS', reminders });
      })
      .catch(() => {});
  }, [dayPlans, todayKey, isLoaded]);

  // Live reminder notification engine (checks today's tasks every 10s + on tab resume)
  useEffect(() => {
    if (!isLoaded) return;
    const checkReminders = () => {
      const now = new Date();
      const currentKey = toDateKey(now);
      const plan = dayPlans[currentKey];
      if (!plan || plan.tasks.length === 0) return;

      let changed = false;
      const updatedTasks = plan.tasks.map((task) => {
        if (
          task.done ||
          task.notified ||
          !task.time ||
          task.reminderOffset === 'none'
        ) {
          return task;
        }
        const [hh, mm] = task.time.split(':').map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) return task;

        const targetTime = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hh,
          mm,
          0
        );
        const leadMs = Number(task.reminderOffset) * 60 * 1000;
        const triggerTime = targetTime.getTime() - leadMs;

        // Fire if we're within [triggerTime, targetTime + 15 min]
        if (now.getTime() >= triggerTime && now.getTime() <= targetTime.getTime() + 900000) {
          changed = true;
          playGentleChime();
          setActiveReminderBanner({ title: task.title, time: task.time });

          const offsetLabel =
            task.reminderOffset === '0'
              ? `Alle ${task.time}`
              : `Tra ${task.reminderOffset} min (alle ${task.time})`;
          sendSystemNotification(
            'R🤍T · Promemoria',
            `${task.title} — ${offsetLabel}`,
            `rt-task-${task.id}`
          ).catch(() => {});

          return { ...task, notified: true };
        }
        return task;
      });

      if (changed) {
        const nextPlan: DayPlan = { ...plan, tasks: updatedTasks };
        setDayPlans((prev) => ({ ...prev, [currentKey]: nextPlan }));
        dbPut('dayPlans', nextPlan).catch(() => {});
      }
    };

    checkReminders();
    const interval = window.setInterval(checkReminders, 10000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkReminders();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [dayPlans, isLoaded]);

  const garmentsMap = useMemo(() => {
    const m = new Map<string, Garment>();
    garments.forEach((g) => m.set(g.id, g));
    return m;
  }, [garments]);

  const outfitsMap = useMemo(() => {
    const m = new Map<string, SavedOutfit>();
    outfits.forEach((o) => m.set(o.id, o));
    return m;
  }, [outfits]);

  const tomorrowKey = useMemo(() => getTomorrowKey(), [todayKey]);

  const currentPlan: DayPlan = dayPlans[selectedDateKey] || {
    dateKey: selectedDateKey,
    tasks: [],
  };

  const assignedOutfit = currentPlan.outfitId
    ? outfitsMap.get(currentPlan.outfitId)
    : undefined;

  // ============================================================================
  // DAY PLAN & TASK HANDLERS
  // ============================================================================

  const saveDayPlan = async (plan: DayPlan) => {
    setDayPlans((prev) => ({ ...prev, [plan.dateKey]: plan }));
    await dbPut('dayPlans', plan);
  };

  const assignOutfitToDate = async (dateKey: string, outfitId?: string) => {
    const existing = dayPlans[dateKey] || { dateKey, tasks: [] };
    await saveDayPlan({ ...existing, outfitId });
    if (outfitId) {
      const label =
        dateKey === todayKey
          ? 'Oggi'
          : dateKey === tomorrowKey
          ? 'Domani'
          : formatItalianDate(dateKey);
      showToast(`Outfit assegnato a ${label}`);
    } else {
      showToast('Outfit rimosso dal giorno');
    }
  };

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (typeof Notification === 'undefined') {
      showToast('Notifiche browser non supportate: usa il tasto Calendario (.ics).');
      return false;
    }
    if (Notification.permission === 'granted') {
      setNotifPermission('granted');
      return true;
    }
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
      return res === 'granted';
    } catch {
      return false;
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;

    if (newTaskTime && newTaskReminder !== 'none' && notifPermission === 'default') {
      await requestNotificationPermission();
    }

    const newTask: TaskItem = {
      id: uid(),
      title,
      time: newTaskTime || undefined,
      done: false,
      reminderOffset: newTaskTime ? newTaskReminder : 'none',
      notified: false,
    };

    const nextPlan: DayPlan = {
      ...currentPlan,
      dateKey: selectedDateKey,
      tasks: [...currentPlan.tasks, newTask].sort((a, b) =>
        (a.time || '99:99').localeCompare(b.time || '99:99')
      ),
    };
    await saveDayPlan(nextPlan);
    setNewTaskTitle('');
    setNewTaskTime('');
    showToast('Impegno aggiunto');
  };

  const handleToggleTask = async (taskId: string) => {
    const nextTasks = currentPlan.tasks.map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );
    await saveDayPlan({ ...currentPlan, dateKey: selectedDateKey, tasks: nextTasks });
  };

  const handleDeleteTask = async (taskId: string) => {
    const nextTasks = currentPlan.tasks.filter((t) => t.id !== taskId);
    await saveDayPlan({ ...currentPlan, dateKey: selectedDateKey, tasks: nextTasks });
  };

  // ============================================================================
  // ARMADIO HANDLERS (UPLOAD + AUTO BG REMOVAL + MANUAL CUTOUT)
  // ============================================================================

  const handleGarmentFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setShowAddSheet(false);
    setIsRemovingBg(true);
    try {
      const compressedUrl = await compressFileToDataUrl(file, 840);
      const { resultDataUrl } = await autoRemoveBackground(compressedUrl);
      setCutoutModalData({
        originalUrl: compressedUrl,
        cutoutUrl: resultDataUrl,
        name: '',
        category: 'Sopra',
        season: 'Tutte',
      });
    } catch {
      showToast('Errore durante il caricamento della foto.');
    } finally {
      setIsRemovingBg(false);
    }
  };

  const handleSaveGarment = async (payload: {
    name: string;
    category: Category;
    season: Season;
    imageDataUrl: string;
    originalDataUrl: string;
  }) => {
    if (cutoutModalData?.editingId) {
      const existing = garmentsMap.get(cutoutModalData.editingId);
      const updated: Garment = {
        id: cutoutModalData.editingId,
        name: payload.name,
        category: payload.category,
        season: payload.season,
        imageDataUrl: payload.imageDataUrl,
        originalDataUrl: payload.originalDataUrl,
        createdAt: existing?.createdAt || Date.now(),
      };
      await dbPut('garments', updated);
      setGarments((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      showToast('Capo aggiornato');
    } else {
      const created: Garment = {
        id: uid(),
        name: payload.name,
        category: payload.category,
        season: payload.season,
        imageDataUrl: payload.imageDataUrl,
        originalDataUrl: payload.originalDataUrl,
        createdAt: Date.now(),
      };
      await dbPut('garments', created);
      setGarments((prev) => [created, ...prev]);
      showToast('Capo aggiunto all’Armadio');
    }
    setCutoutModalData(null);
  };

  const handleDeleteGarment = async (id: string) => {
    await dbDelete('garments', id);
    setGarments((prev) => prev.filter((g) => g.id !== id));
    setPlacedItems((prev) => prev.filter((p) => p.garmentId !== id));
    showToast('Capo eliminato');
  };

  const filteredGarments = useMemo(() => {
    return garments.filter((g) => {
      const catOk = filterCat === 'Tutti' || g.category === filterCat;
      const seaOk =
        filterSeason === 'Tutte' || g.season === 'Tutte' || g.season === filterSeason;
      return catOk && seaOk;
    });
  }, [garments, filterCat, filterSeason]);

  // ============================================================================
  // SAGOMA HANDLERS (SMOOTH TOUCH DRAG/PINCH/ROTATE + COMPOSITE SAVE)
  // ============================================================================

  const updateSettings = async (patch: Partial<AppSettings>) => {
    const next: AppSettings = { ...settings, ...patch, id: 'main' };
    setSettings(next);
    await dbPut('settings', next);
  };

  const handleCustomPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await compressFileToDataUrl(file, 960);
      await updateSettings({ customPhotoUrl: url, silhouetteMode: 'photo' });
      showToast('Foto personale impostata');
    } catch {
      showToast('Impossibile caricare la foto');
    }
  };

  const handlePlaceGarment = (garment: Garment) => {
    const defaults = getDefaultPlacement(garment.category, placedItems.length);
    const newItem: PlacedItem = {
      id: uid(),
      garmentId: garment.id,
      ...defaults,
    };
    setPlacedItems((prev) => [...prev, newItem]);
    setSelectedItemId(newItem.id);
  };

  const updatePlacedItem = useCallback(
    (itemId: string, updater: (item: PlacedItem) => PlacedItem) => {
      setPlacedItems((prev) => prev.map((it) => (it.id === itemId ? updater(it) : it)));
    },
    []
  );

  const selectedPlacedItem = useMemo(
    () => placedItems.find((it) => it.id === selectedItemId) || null,
    [placedItems, selectedItemId]
  );

  const onGarmentPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    item: PlacedItem
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    setSelectedItemId(item.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const rect = stage.getBoundingClientRect();
    const pts = Array.from(activePointersRef.current.values());

    if (pts.length === 1) {
      gestureRef.current = {
        itemId: item.id,
        mode: 'drag',
        rect,
        startClientX: pts[0].x,
        startClientY: pts[0].y,
        origX: item.x,
        origY: item.y,
        origScale: item.scale,
        origRotation: item.rotation,
        startDist: 1,
        startAngle: 0,
        startMidX: pts[0].x,
        startMidY: pts[0].y,
      };
    } else if (pts.length >= 2) {
      const [p1, p2] = pts;
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;

      gestureRef.current = {
        itemId: item.id,
        mode: 'pinch',
        rect,
        startClientX: midX,
        startClientY: midY,
        origX: item.x,
        origY: item.y,
        origScale: item.scale,
        origRotation: item.rotation,
        startDist: dist,
        startAngle: angle,
        startMidX: midX,
        startMidY: midY,
      };
    }
  };

  const onGarmentPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || !activePointersRef.current.has(e.pointerId)) return;
    e.stopPropagation();
    e.preventDefault();

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = Array.from(activePointersRef.current.values());

    if (g.mode === 'drag' && pts.length === 1) {
      const dxPct = ((pts[0].x - g.startClientX) / g.rect.width) * 100;
      const dyPct = ((pts[0].y - g.startClientY) / g.rect.height) * 100;
      const nx = Math.min(96, Math.max(4, g.origX + dxPct));
      const ny = Math.min(96, Math.max(4, g.origY + dyPct));

      updatePlacedItem(g.itemId, (it) => ({ ...it, x: nx, y: ny }));
    } else if (pts.length >= 2) {
      const [p1, p2] = pts;
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;

      const nextScale = Math.min(2.6, Math.max(0.32, g.origScale * (dist / g.startDist)));
      const nextRot = g.origRotation + (angle - g.startAngle);
      const dxPct = ((midX - g.startMidX) / g.rect.width) * 100;
      const dyPct = ((midY - g.startMidY) / g.rect.height) * 100;
      const nx = Math.min(96, Math.max(4, g.origX + dxPct));
      const ny = Math.min(96, Math.max(4, g.origY + dyPct));

      updatePlacedItem(g.itemId, (it) => ({
        ...it,
        x: nx,
        y: ny,
        scale: nextScale,
        rotation: nextRot,
      }));
    }
  };

  const onGarmentPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    const pts = Array.from(activePointersRef.current.values());
    const g = gestureRef.current;

    if (pts.length === 0) {
      gestureRef.current = null;
    } else if (pts.length === 1 && g && stageRef.current) {
      // Smoothly transition from 2-finger pinch back to 1-finger drag without jumping
      const currentItem = placedItems.find((it) => it.id === g.itemId);
      if (currentItem) {
        gestureRef.current = {
          ...g,
          mode: 'drag',
          rect: stageRef.current.getBoundingClientRect(),
          startClientX: pts[0].x,
          startClientY: pts[0].y,
          origX: currentItem.x,
          origY: currentItem.y,
          origScale: currentItem.scale,
          origRotation: currentItem.rotation,
        };
      }
    }
  };

  const handleOpenSaveOutfit = () => {
    if (placedItems.length === 0) {
      showToast('Aggiungi almeno un capo sulla sagoma');
      return;
    }
    const existing = editingOutfitId ? outfitsMap.get(editingOutfitId) : undefined;
    setOutfitNameInput(existing?.name || '');
    setShowSaveOutfitModal(true);
  };

  const handleConfirmSaveOutfit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (placedItems.length === 0) return;
    setIsSavingOutfit(true);
    try {
      const bgMode: 'silhouette' | 'photo' =
        settings.silhouetteMode === 'photo' && settings.customPhotoUrl
          ? 'photo'
          : 'silhouette';

      const previewDataUrl = await renderOutfitComposite(
        placedItems,
        garmentsMap,
        bgMode,
        settings.customPhotoUrl
      );

      const outfitId = editingOutfitId || uid();
      const existing = editingOutfitId ? outfitsMap.get(editingOutfitId) : undefined;
      const saved: SavedOutfit = {
        id: outfitId,
        name:
          outfitNameInput.trim() ||
          `Look ${outfits.length + 1}`,
        items: placedItems,
        previewDataUrl,
        backgroundType: bgMode,
        backgroundPhotoUrl: bgMode === 'photo' ? settings.customPhotoUrl : undefined,
        createdAt: existing?.createdAt || Date.now(),
      };

      await dbPut('outfits', saved);
      setOutfits((prev) => {
        const exists = prev.some((o) => o.id === saved.id);
        return exists
          ? prev.map((o) => (o.id === saved.id ? saved : o))
          : [saved, ...prev];
      });
      setShowSaveOutfitModal(false);
      setEditingOutfitId(null);
      setOutfitNameInput('');
      showToast('Outfit salvato nella libreria');
      setActiveTab('outfit');
    } catch {
      showToast('Errore nel salvataggio dell’outfit');
    } finally {
      setIsSavingOutfit(false);
    }
  };

  const handleEditOutfitInSagoma = (outfit: SavedOutfit) => {
    setPlacedItems(outfit.items);
    setEditingOutfitId(outfit.id);
    setSelectedItemId(outfit.items[0]?.id || null);
    if (outfit.backgroundType === 'photo' && outfit.backgroundPhotoUrl) {
      updateSettings({
        silhouetteMode: 'photo',
        customPhotoUrl: outfit.backgroundPhotoUrl,
      });
    } else {
      updateSettings({ silhouetteMode: 'silhouette' });
    }
    setActiveTab('sagoma');
    showToast(`Modifica di "${outfit.name}"`);
  };

  const handleDeleteOutfit = async (id: string) => {
    await dbDelete('outfits', id);
    setOutfits((prev) => prev.filter((o) => o.id !== id));
    // Unlink from any day plan referencing it
    for (const plan of Object.values(dayPlans)) {
      if (plan.outfitId === id) {
        await saveDayPlan({ ...plan, outfitId: undefined });
      }
    }
    showToast('Outfit eliminato');
  };

  // ============================================================================
  // BACKUP & SETTINGS HANDLERS
  // ============================================================================

  const handleExportBackup = () => {
    const backup = {
      app: 'R🤍T',
      version: 2,
      exportedAt: new Date().toISOString(),
      garments,
      outfits,
      dayPlans: Object.values(dayPlans),
      settings,
    };
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RT-backup-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup scaricato');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data.garments) || !Array.isArray(data.outfits)) {
        showToast('File di backup non valido');
        return;
      }

      await dbClearAll();
      for (const g of data.garments) await dbPut('garments', g);
      for (const o of data.outfits) await dbPut('outfits', o);

      const currentToday = getTodayKey();
      const restoredPlans: Record<string, DayPlan> = {};
      if (Array.isArray(data.dayPlans)) {
        for (const p of data.dayPlans) {
          if (p.dateKey >= currentToday) {
            await dbPut('dayPlans', p);
            restoredPlans[p.dateKey] = p;
          }
        }
      }
      if (data.settings) {
        const s: AppSettings = { ...data.settings, id: 'main' };
        await dbPut('settings', s);
        setSettings(s);
      }

      setGarments(data.garments.sort((a: Garment, b: Garment) => b.createdAt - a.createdAt));
      setOutfits(data.outfits.sort((a: SavedOutfit, b: SavedOutfit) => b.createdAt - a.createdAt));
      setDayPlans(restoredPlans);
      showToast('Backup ripristinato con successo');
    } catch {
      showToast('Impossibile leggere il file di backup');
    }
  };

  const handleResetAllData = async () => {
    await dbClearAll();
    setGarments([]);
    setOutfits([]);
    setDayPlans({});
    setPlacedItems([]);
    setEditingOutfitId(null);
    setSettings({ id: 'main', silhouetteMode: 'silhouette' });
    setConfirmReset(false);
    showToast('Tutti i dati sono stati azzerati');
  };

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('Installazione di R🤍T avviata!');
      setDeferredInstallPrompt(null);
    }
  };

  // ============================================================================
  // CALENDAR GRID COMPUTATION
  // ============================================================================

  const calendarDays = useMemo(() => {
    const { year, month } = calViewDate;
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toDateKey(new Date(year, month, d)));
    }
    return cells;
  }, [calViewDate]);

  const sagomaFilteredGarments = useMemo(() => {
    if (sagomaFilterCat === 'Tutti') return garments;
    return garments.filter((g) => g.category === sagomaFilterCat);
  }, [garments, sagomaFilterCat]);

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="min-h-[100dvh] bg-[#FAF7F2] text-[#1F1E1C] flex flex-col max-w-md mx-auto relative shadow-[0_0_60px_rgba(31,30,28,0.06)]">
      {/* Top Minimal Brand Header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#EAE2D6] px-5 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-[22px] leading-none font-semibold tracking-tight text-[#1F1E1C]">
            R🤍T
          </h1>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A8073] mt-0.5">
            Per Teresa
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block px-2.5 py-1 rounded-full bg-[#F1EAE0] text-[10px] font-medium text-[#5C544B]">
            {activeTab === 'oggi' && 'Oggi & Planner'}
            {activeTab === 'armadio' && `${garments.length} capi`}
            {activeTab === 'sagoma' && 'Camerino'}
            {activeTab === 'outfit' && `${outfits.length} look`}
            {activeTab === 'impostazioni' && 'Impostazioni'}
          </span>
        </div>
      </header>

      {/* Active In-App Reminder Banner */}
      {activeReminderBanner && (
        <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-[#1F1E1C] text-[#FAF7F2] shadow-lg flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="w-4 h-4 text-[#DFCBB0] shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#C7B9A5]">
                Promemoria {activeReminderBanner.time ? `· ${activeReminderBanner.time}` : ''}
              </p>
              <p className="text-sm font-medium truncate">
                {activeReminderBanner.title}
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveReminderBanner(null)}
            className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main
        className="flex-1 px-4 pt-4 pb-28 overflow-y-auto"
        style={{ touchAction: 'pan-y' }}
      >
        {/* ================================================================
            TAB 1: OGGI (HOME, PLANNER, CALENDARIO & PROMEMORIA — UNIFIED)
           ================================================================ */}
        {activeTab === 'oggi' && (() => {
          const weekDays = getUpcomingDays(todayKey, 7);
          const pendingTasksCount = currentPlan.tasks.filter((t) => !t.done).length;
          const isBeyondWeek = !weekDays.includes(selectedDateKey);

          return (
            <div className="space-y-4">
              {/* 1. Clean Editorial Header (no clunky box) + Integrated 7-Day Strip */}
              <section className="space-y-3.5 pt-0.5">
                <div className="flex items-start justify-between gap-3 px-0.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#1F1E1C]" />
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A7F72]">
                        {selectedDateKey === todayKey
                          ? 'Oggi'
                          : selectedDateKey === tomorrowKey
                          ? 'Domani'
                          : 'In programma'}
                      </p>
                    </div>
                    <h2 className="font-serif text-[27px] font-semibold text-[#1F1E1C] leading-[1.15] mt-1">
                      {formatItalianDate(selectedDateKey)}
                    </h2>
                    <p className="text-[13px] text-[#756C61] mt-1 font-serif italic">
                      {selectedDateKey === todayKey
                        ? getGreetingForToday(todayKey)
                        : 'Organizza il look e i tuoi impegni con calma.'}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowCalendar((s) => !s)}
                    title="Apri calendario mensile"
                    className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 transition ${
                      showCalendar || isBeyondWeek
                        ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C] shadow-sm'
                        : 'bg-[#FFFEFB] text-[#1F1E1C] border-[#E6DDD0]'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                  </button>
                </div>

                {/* Seamless 7-Day Quick Selector Strip */}
                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((dKey, i) => {
                    const active = dKey === selectedDateKey;
                    const plan = dayPlans[dKey];
                    const hasOutfit = Boolean(plan?.outfitId);
                    const hasTasks = Boolean(plan && plan.tasks.some((t) => !t.done));
                    const dayNum = Number(dKey.split('-')[2]);

                    return (
                      <button
                        key={dKey}
                        onClick={() => {
                          setSelectedDateKey(dKey);
                          setShowCalendar(false);
                        }}
                        className={`py-2.5 rounded-2xl flex flex-col items-center justify-center transition border ${
                          active
                            ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C] shadow-[0_6px_16px_rgba(31,30,28,0.16)] scale-[1.02]'
                            : 'bg-[#FFFEFB] text-[#1F1E1C] border-[#EAE2D6] hover:border-[#D4C7B4]'
                        }`}
                      >
                        <span
                          className={`text-[9px] uppercase tracking-wider font-medium ${
                            active ? 'text-[#CFC4B4]' : 'text-[#8E8375]'
                          }`}
                        >
                          {i === 0 ? 'Oggi' : getShortWeekday(dKey)}
                        </span>
                        <span className="text-[14px] font-semibold mt-0.5 leading-none">
                          {dayNum}
                        </span>
                        <div className="flex items-center gap-0.5 mt-1.5 h-1.5">
                          {hasOutfit && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                active ? 'bg-[#E7D8C2]' : 'bg-[#1F1E1C]'
                              }`}
                            />
                          )}
                          {hasTasks && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                active ? 'bg-[#A69886]' : 'bg-[#C4B299]'
                              }`}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Expandable Monthly Calendar (when user wants a date further ahead) */}
                {showCalendar && (
                  <div className="bg-[#FFFEFB] rounded-3xl p-4 border border-[#EAE2D6] shadow-[0_4px_20px_rgba(31,30,28,0.05)]">
                    <div className="flex items-center justify-between mb-3">
                      <button
                        onClick={() =>
                          setCalViewDate((prev) =>
                            prev.month === 0
                              ? { year: prev.year - 1, month: 11 }
                              : { year: prev.year, month: prev.month - 1 }
                          )
                        }
                        className="w-8 h-8 rounded-full bg-[#F4EFE6] flex items-center justify-center"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="font-serif text-sm font-semibold">
                        {formatMonthYear(calViewDate.year, calViewDate.month)}
                      </span>
                      <button
                        onClick={() =>
                          setCalViewDate((prev) =>
                            prev.month === 11
                              ? { year: prev.year + 1, month: 0 }
                              : { year: prev.year, month: prev.month + 1 }
                          )
                        }
                        className="w-8 h-8 rounded-full bg-[#F4EFE6] flex items-center justify-center"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[#8E8375] font-medium mb-1.5">
                      {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((d, idx) => (
                        <div key={idx}>{d}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map((key, idx) => {
                        if (!key) return <div key={`e-${idx}`} />;
                        const isPast = key < todayKey;
                        const isSelected = key === selectedDateKey;
                        const isTodayCell = key === todayKey;
                        const plan = dayPlans[key];
                        const hasData = Boolean(
                          plan && (plan.outfitId || plan.tasks.length > 0)
                        );
                        const dayNum = Number(key.split('-')[2]);

                        return (
                          <button
                            key={key}
                            disabled={isPast}
                            onClick={() => {
                              setSelectedDateKey(key);
                              setShowCalendar(false);
                            }}
                            className={`relative h-9 rounded-xl text-xs font-medium flex flex-col items-center justify-center transition ${
                              isPast
                                ? 'text-[#C9C1B5] cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#1F1E1C] text-[#FAF7F2]'
                                : isTodayCell
                                ? 'bg-[#EFE7DA] text-[#1F1E1C] font-semibold'
                                : 'hover:bg-[#F3EDE3] text-[#1F1E1C]'
                            }`}
                          >
                            <span>{dayNum}</span>
                            {hasData && !isPast && (
                              <span
                                className={`w-1 h-1 rounded-full mt-0.5 ${
                                  isSelected ? 'bg-[#E5D4BD]' : 'bg-[#8E7C66]'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* 2. UNIFIED DAILY CARD: Look del Giorno + Programma & Promemoria */}
              <section className="bg-[#FFFEFB] rounded-[28px] border border-[#EAE2D6] shadow-[0_6px_26px_rgba(31,30,28,0.04)] overflow-hidden">
                {/* UPPER HALF: Look del giorno */}
                <div className="p-4 pb-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#8E7C66]" />
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7D7265]">
                        Look del giorno
                      </h3>
                    </div>
                    {assignedOutfit && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setShowOutfitPickerModal(true)}
                          className="px-2.5 py-1 rounded-full bg-[#F5EFE6] text-[11px] font-medium text-[#1F1E1C]"
                        >
                          Cambia
                        </button>
                        <button
                          onClick={() => assignOutfitToDate(selectedDateKey, undefined)}
                          className="w-6 h-6 rounded-full bg-[#F5EFE6] flex items-center justify-center text-[#7D756A]"
                          aria-label="Rimuovi outfit"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {assignedOutfit ? (
                    <div className="flex gap-4 items-center">
                      <div className="w-[104px] h-[152px] rounded-2xl overflow-hidden bg-[#F7F3EC] border border-[#E7DFD2] shrink-0 shadow-sm">
                        <img
                          src={assignedOutfit.previewDataUrl}
                          alt={assignedOutfit.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-1">
                        <div>
                          <p className="font-serif text-[21px] font-semibold text-[#1F1E1C] leading-tight">
                            {assignedOutfit.name}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F5EFE6] text-[10px] font-medium text-[#6B6155]">
                              {assignedOutfit.items.length}{' '}
                              {assignedOutfit.items.length === 1 ? 'capo' : 'capi'}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F5EFE6] text-[10px] font-medium text-[#6B6155]">
                              {assignedOutfit.backgroundType === 'photo'
                                ? 'Su tua foto'
                                : 'Su sagoma'}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleEditOutfitInSagoma(assignedOutfit)}
                          className="mt-3 self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD0] text-xs font-medium text-[#1F1E1C]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Modifica su Sagoma
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#FAF7F2] border border-[#EDE5D9] p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-serif text-[15px] font-semibold text-[#1F1E1C]">
                          Ancora nessun look
                        </p>
                        <p className="text-[11px] text-[#857A6D] mt-0.5">
                          Scegline uno salvato o crealo ora
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setShowOutfitPickerModal(true)}
                          className="px-3 py-2 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-[11px] font-medium"
                        >
                          Scegli
                        </button>
                        <button
                          onClick={() => setActiveTab('sagoma')}
                          className="px-3 py-2 rounded-xl bg-[#EAE1D3] text-[#1F1E1C] text-[11px] font-medium"
                        >
                          Crea
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* SEAMLESS DIVIDER */}
                <div className="border-t border-[#EFE8DC] mx-4" />

                {/* LOWER HALF: Impegni & Promemoria collegati alla giornata */}
                <div className="p-4 pt-4 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#8E7C66]" />
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7D7265]">
                        Programma & Promemoria
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5EFE6] text-[10px] font-semibold text-[#5E554B]">
                      {currentPlan.tasks.length === 0
                        ? 'Libera'
                        : pendingTasksCount === 0
                        ? 'Tutto fatto'
                        : `${pendingTasksCount} da fare`}
                    </span>
                  </div>

                  {/* Notification quick-enable pill if not yet granted */}
                  {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
                    <div className="px-3 py-2 rounded-2xl bg-[#F7F1E7] border border-[#E7DCCB] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Bell className="w-3.5 h-3.5 text-[#6B5D4D] shrink-0" />
                        <p className="text-[11px] text-[#5C5246] truncate">
                          Attiva le notifiche per gli avvisi sul telefono
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await requestNotificationPermission();
                          if (ok) {
                            await sendSystemNotification(
                              'R🤍T · Notifiche attive',
                              'Perfetto! Riceverai i promemoria direttamente sul telefono.',
                              'rt-welcome-notif'
                            );
                            showToast('Notifiche attivate!');
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#1F1E1C] text-[#FAF7F2] text-[10px] font-semibold shrink-0"
                      >
                        Attiva
                      </button>
                    </div>
                  )}

                  {/* Timeline Task List */}
                  {currentPlan.tasks.length === 0 ? (
                    <p className="text-xs text-[#978D80] text-center py-2">
                      Nessun impegno segnato per questa giornata.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {currentPlan.tasks.map((task) => {
                        const offsetObj = REMINDER_OPTIONS.find(
                          (o) => o.value === task.reminderOffset
                        );
                        return (
                          <li
                            key={task.id}
                            className={`p-3 rounded-2xl border flex items-start gap-2.5 transition ${
                              task.done
                                ? 'bg-[#FAF7F2]/60 border-[#F0E9DD]'
                                : 'bg-[#FAF7F2] border-[#EAE1D3]'
                            }`}
                          >
                            <button
                              onClick={() => handleToggleTask(task.id)}
                              className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition ${
                                task.done
                                  ? 'bg-[#1F1E1C] border-[#1F1E1C] text-[#FAF7F2]'
                                  : 'bg-white border-[#C5B7A3]'
                              }`}
                              aria-label="Segna completato"
                            >
                              {task.done && <Check className="w-3 h-3" />}
                            </button>
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-[13.5px] leading-snug ${
                                  task.done
                                    ? 'line-through text-[#9E9487]'
                                    : 'text-[#1F1E1C] font-medium'
                                }`}
                              >
                                {task.title}
                              </p>
                              {(task.time || task.reminderOffset !== 'none') && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  {task.time && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFEFB] border border-[#E8DFD1] text-[10px] font-semibold text-[#1F1E1C]">
                                      <Clock className="w-2.5 h-2.5 text-[#8A7D6D]" />
                                      {task.time}
                                    </span>
                                  )}
                                  {task.time && task.reminderOffset !== 'none' && (
                                    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#EFE7DA] text-[#5B5246]">
                                      <Bell className="w-2.5 h-2.5" />
                                      {offsetObj?.label}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {task.time && (
                                <button
                                  onClick={() => downloadTaskIcs(selectedDateKey, task)}
                                  title="Aggiungi sveglia al Calendario del telefono (.ics)"
                                  className="px-2 py-1.5 rounded-xl bg-[#EFE8DC] text-[#4E463C] flex items-center gap-1 text-[10px] font-medium"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteTask(task.id)}
                                title="Elimina impegno"
                                className="p-1.5 rounded-xl text-[#9E9386] hover:text-[#1F1E1C]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {/* Sleek Inline Quick-Add Composer */}
                  <form
                    onSubmit={handleAddTask}
                    className="pt-1 space-y-2"
                  >
                    <div className="flex items-center gap-2 bg-[#FAF7F2] border border-[#E5DCCF] rounded-2xl p-1.5 pl-3.5 focus-within:border-[#1F1E1C] transition">
                      <input
                        type="text"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Aggiungi impegno o promemoria..."
                        className="flex-1 bg-transparent text-[13px] text-[#1F1E1C] placeholder:text-[#9A9083] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!newTaskTitle.trim()}
                        className="w-9 h-9 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] flex items-center justify-center shrink-0 disabled:opacity-35 transition"
                        aria-label="Aggiungi impegno"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl px-2.5 py-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#8E8375] mr-1.5 shrink-0" />
                        <input
                          type="time"
                          value={newTaskTime}
                          onChange={(e) => setNewTaskTime(e.target.value)}
                          className="bg-transparent text-xs text-[#1F1E1C] focus:outline-none w-[74px]"
                        />
                      </div>
                      <select
                        value={newTaskReminder}
                        onChange={(e) => setNewTaskReminder(e.target.value as ReminderOffset)}
                        disabled={!newTaskTime}
                        className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] text-[11px] text-[#1F1E1C] disabled:opacity-45 focus:outline-none"
                      >
                        {REMINDER_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </form>
                </div>
              </section>
            </div>
          );
        })()}

        {/* ================================================================
            TAB 2: ARMADIO (CATALOGO + SCONTORNO AUTOMATICO & MANUALE)
           ================================================================ */}
        {activeTab === 'armadio' && (
          <div className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1F1E1C]">
                  Il tuo Armadio
                </h2>
                <p className="text-xs text-[#7D756A]">
                  Tocca + per fotografare un capo e scontornarlo subito
                </p>
              </div>
            </div>

            {/* Category Filters */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {['Tutti', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCat(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition ${
                    filterCat === cat
                      ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C]'
                      : 'bg-[#FFFEFB] text-[#5E564C] border-[#E5DCCF]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Season Filters */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {SEASONS.map((sea) => (
                <button
                  key={sea}
                  onClick={() => setFilterSeason(sea)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition ${
                    filterSeason === sea
                      ? 'bg-[#DFD2BE] text-[#1F1E1C]'
                      : 'bg-[#F3EDE3] text-[#7D756A]'
                  }`}
                >
                  {sea}
                </button>
              ))}
            </div>

            {/* Garments Grid */}
            {filteredGarments.length === 0 ? (
              <div className="bg-[#FFFEFB] rounded-3xl border border-dashed border-[#DDD2C2] p-8 text-center space-y-3 mt-4">
                <div className="w-12 h-12 rounded-2xl bg-[#F4EFE6] mx-auto flex items-center justify-center text-[#7D756A]">
                  <Shirt className="w-6 h-6" />
                </div>
                <p className="font-serif text-lg font-medium text-[#1F1E1C]">
                  {garments.length === 0
                    ? 'L’armadio è ancora vuoto'
                    : 'Nessun capo in questa selezione'}
                </p>
                <p className="text-xs text-[#7D756A]">
                  Aggiungi una foto: lo sfondo viene rimosso automaticamente e puoi rifinirlo col dito.
                </p>
                <button
                  onClick={() => setShowAddSheet(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Aggiungi il primo capo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredGarments.map((g) => (
                  <div
                    key={g.id}
                    className="bg-[#FFFEFB] rounded-2xl border border-[#EAE2D6] overflow-hidden shadow-[0_2px_10px_rgba(31,30,28,0.03)] flex flex-col"
                  >
                    <div className="relative h-40 bg-[#F6F1E9] p-3 flex items-center justify-center">
                      <img
                        src={g.imageDataUrl}
                        alt={g.name}
                        className="max-w-full max-h-full object-contain drop-shadow-sm"
                      />
                      <div className="absolute top-2 right-2 flex gap-1">
                        <button
                          onClick={() =>
                            setCutoutModalData({
                              editingId: g.id,
                              originalUrl: g.originalDataUrl || g.imageDataUrl,
                              cutoutUrl: g.imageDataUrl,
                              name: g.name,
                              category: g.category,
                              season: g.season,
                            })
                          }
                          title="Rifinisci ritaglio"
                          className="w-7 h-7 rounded-full bg-[#FFFEFB]/90 border border-[#E5DCCF] flex items-center justify-center text-[#1F1E1C]"
                        >
                          <Scissors className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteGarment(g.id)}
                          title="Elimina capo"
                          className="w-7 h-7 rounded-full bg-[#FFFEFB]/90 border border-[#E5DCCF] flex items-center justify-center text-[#8A7D6D]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="p-2.5 border-t border-[#F0E9DD]">
                      <p className="text-xs font-semibold text-[#1F1E1C] truncate">
                        {g.name}
                      </p>
                      <p className="text-[10px] text-[#8A8073] mt-0.5">
                        {g.category} · {g.season}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Floating '+' Button */}
            <button
              onClick={() => setShowAddSheet(true)}
              className="fixed bottom-24 right-5 z-30 w-14 h-14 rounded-full bg-[#1F1E1C] text-[#FAF7F2] shadow-xl flex items-center justify-center active:scale-95 transition"
              aria-label="Aggiungi capo"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* ================================================================
            TAB 3: SAGOMA (CAMERINO VIRTUALE INTERATTIVO)
           ================================================================ */}
        {activeTab === 'sagoma' && (
          <div className="space-y-3.5">
            {/* Switch Sagoma / Foto Personale */}
            <div className="bg-[#FFFEFB] p-1.5 rounded-2xl border border-[#EAE2D6] flex gap-1.5">
              <button
                onClick={() => updateSettings({ silhouetteMode: 'silhouette' })}
                className={`flex-1 py-2 rounded-xl text-xs font-medium transition ${
                  settings.silhouetteMode === 'silhouette'
                    ? 'bg-[#1F1E1C] text-[#FAF7F2]'
                    : 'text-[#6B6359]'
                }`}
              >
                Sagoma standard
              </button>
              <button
                onClick={() => {
                  if (settings.customPhotoUrl) {
                    updateSettings({ silhouetteMode: 'photo' });
                  } else {
                    customPhotoInputRef.current?.click();
                  }
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-medium transition ${
                  settings.silhouetteMode === 'photo'
                    ? 'bg-[#1F1E1C] text-[#FAF7F2]'
                    : 'text-[#6B6359]'
                }`}
              >
                {settings.customPhotoUrl ? 'La tua foto' : '+ Carica tua foto'}
              </button>
              {settings.customPhotoUrl && (
                <button
                  onClick={() => customPhotoInputRef.current?.click()}
                  title="Cambia foto"
                  className="px-2.5 py-2 rounded-xl bg-[#F3EDE3] text-[#1F1E1C] text-xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Interactive Fitting Stage — isolated touch-action: none ONLY here */}
            <div className="flex justify-center">
              <div
                ref={stageRef}
                onPointerDown={() => setSelectedItemId(null)}
                style={{
                  width: 268,
                  height: Math.round((268 * STAGE_HEIGHT) / STAGE_WIDTH), // 411px exact ratio
                  touchAction: 'none',
                }}
                className="relative rounded-3xl overflow-hidden bg-[#F7F3EC] border border-[#E4DACB] shadow-inner select-none"
              >
                {/* Background: Custom photo OR Realistic A-stance Silhouette */}
                {settings.silhouetteMode === 'photo' && settings.customPhotoUrl ? (
                  <img
                    src={settings.customPhotoUrl}
                    alt="Sfondo personale"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                  />
                ) : (
                  <img
                    src={SILHOUETTE_DATA_URL}
                    alt="Sagoma"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                  />
                )}

                {/* Placed Garment Layers */}
                {[...placedItems]
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((item) => {
                    const garment = garmentsMap.get(item.garmentId);
                    if (!garment) return null;
                    const isSelected = item.id === selectedItemId;

                    return (
                      <div
                        key={item.id}
                        onPointerDown={(e) => onGarmentPointerDown(e, item)}
                        onPointerMove={onGarmentPointerMove}
                        onPointerUp={onGarmentPointerUp}
                        onPointerCancel={onGarmentPointerUp}
                        style={{
                          left: `${item.x}%`,
                          top: `${item.y}%`,
                          width: `${item.widthPct}%`,
                          zIndex: item.zIndex,
                          transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${item.rotation}deg)`,
                          touchAction: 'none',
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing ${
                          isSelected
                            ? 'ring-1 ring-[#1F1E1C]/60 ring-offset-1 ring-offset-transparent rounded-lg'
                            : ''
                        }`}
                      >
                        <img
                          src={garment.imageDataUrl}
                          alt={garment.name}
                          draggable={false}
                          className="w-full h-auto block pointer-events-none select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.12)]"
                        />
                      </div>
                    );
                  })}

                {placedItems.length === 0 && (
                  <div className="absolute bottom-3 inset-x-3 bg-[#FFFEFB]/85 backdrop-blur-sm rounded-xl px-3 py-1.5 text-center pointer-events-none">
                    <p className="text-[11px] text-[#6E655A]">
                      Tocca un capo qui sotto per provarlo
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Precision Adjustment Bar for Selected Garment */}
            {selectedPlacedItem && (
              <div className="bg-[#FFFEFB] rounded-2xl border border-[#EAE2D6] p-2.5 flex items-center justify-between gap-1">
                <button
                  onClick={() =>
                    updatePlacedItem(selectedPlacedItem.id, (it) => ({
                      ...it,
                      scale: Math.max(0.32, +(it.scale - 0.1).toFixed(2)),
                    }))
                  }
                  className="p-2 rounded-xl bg-[#F4EFE6] text-[#1F1E1C]"
                  title="Rimpicciolisci"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    updatePlacedItem(selectedPlacedItem.id, (it) => ({
                      ...it,
                      scale: Math.min(2.6, +(it.scale + 0.1).toFixed(2)),
                    }))
                  }
                  className="p-2 rounded-xl bg-[#F4EFE6] text-[#1F1E1C]"
                  title="Ingrandisci"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    updatePlacedItem(selectedPlacedItem.id, (it) => ({
                      ...it,
                      rotation: it.rotation - 6,
                    }))
                  }
                  className="p-2 rounded-xl bg-[#F4EFE6] text-[#1F1E1C]"
                  title="Ruota a sinistra"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    updatePlacedItem(selectedPlacedItem.id, (it) => ({
                      ...it,
                      rotation: it.rotation + 6,
                    }))
                  }
                  className="p-2 rounded-xl bg-[#F4EFE6] text-[#1F1E1C]"
                  title="Ruota a destra"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    updatePlacedItem(selectedPlacedItem.id, (it) => ({
                      ...it,
                      zIndex: it.zIndex + 5,
                    }))
                  }
                  className="p-2 rounded-xl bg-[#F4EFE6] text-[#1F1E1C]"
                  title="Porta davanti"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    updatePlacedItem(selectedPlacedItem.id, (it) => ({
                      ...it,
                      zIndex: Math.max(1, it.zIndex - 5),
                    }))
                  }
                  className="p-2 rounded-xl bg-[#F4EFE6] text-[#1F1E1C]"
                  title="Porta dietro"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setPlacedItems((prev) =>
                      prev.filter((it) => it.id !== selectedPlacedItem.id)
                    );
                    setSelectedItemId(null);
                  }}
                  className="p-2 rounded-xl bg-[#F8E7E5] text-[#8E3B33]"
                  title="Rimuovi dalla sagoma"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Main Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleOpenSaveOutfit}
                className="flex-1 py-3 rounded-2xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                {editingOutfitId ? 'Aggiorna outfit' : 'Salva questo outfit'}
              </button>
              <button
                onClick={() => {
                  setPlacedItems([]);
                  setSelectedItemId(null);
                  setEditingOutfitId(null);
                }}
                className="px-4 py-3 rounded-2xl bg-[#EFE8DC] text-[#1F1E1C] text-xs font-medium"
              >
                Svuota
              </button>
            </div>

            {/* Wardrobe Selector Drawer — easy to scroll and tap */}
            <section className="bg-[#FFFEFB] rounded-3xl border border-[#EAE2D6] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold text-[#1F1E1C]">
                  Scegli dall’Armadio
                </h3>
                <span className="text-[11px] text-[#8A8073]">
                  Tocca per indossare
                </span>
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {['Tutti', ...CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSagomaFilterCat(cat)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap border ${
                      sagomaFilterCat === cat
                        ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C]'
                        : 'bg-[#FAF7F2] text-[#665E54] border-[#E7DFD2]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {sagomaFilteredGarments.length === 0 ? (
                <div className="text-center py-5 space-y-2">
                  <p className="text-xs text-[#8A8073]">
                    Nessun capo disponibile in questa categoria.
                  </p>
                  <button
                    onClick={() => setActiveTab('armadio')}
                    className="text-xs font-medium underline text-[#1F1E1C]"
                  >
                    Vai all’Armadio per aggiungerne uno
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {sagomaFilteredGarments.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handlePlaceGarment(g)}
                      className="rounded-2xl bg-[#FAF7F2] border border-[#EAE2D6] p-2 flex flex-col items-center gap-1.5 active:scale-95 transition"
                    >
                      <div className="w-full h-20 flex items-center justify-center">
                        <img
                          src={g.imageDataUrl}
                          alt={g.name}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <span className="text-[10px] font-medium text-[#1F1E1C] truncate w-full text-center">
                        {g.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================
            TAB 4: OUTFIT (BACHECA LOOK SALVATI CON SAGOMA/FOTO SEMPRE VISIBILE)
           ================================================================ */}
        {activeTab === 'outfit' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1F1E1C]">
                I tuoi Look
              </h2>
              <p className="text-xs text-[#7D756A]">
                Assegna un outfit a Oggi, Domani o a qualsiasi data
              </p>
            </div>

            {outfits.length === 0 ? (
              <div className="bg-[#FFFEFB] rounded-3xl border border-dashed border-[#DDD2C2] p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F4EFE6] mx-auto flex items-center justify-center text-[#7D756A]">
                  <Sparkles className="w-6 h-6" />
                </div>
                <p className="font-serif text-lg font-medium text-[#1F1E1C]">
                  Nessun outfit salvato
                </p>
                <p className="text-xs text-[#7D756A]">
                  Apri la Sagoma, abbina i tuoi capi e salva i look che ti piacciono di più.
                </p>
                <button
                  onClick={() => setActiveTab('sagoma')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-medium"
                >
                  Vai alla Sagoma
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {outfits.map((outfit) => {
                  const isAssignedToday = dayPlans[todayKey]?.outfitId === outfit.id;
                  const isAssignedTomorrow = dayPlans[tomorrowKey]?.outfitId === outfit.id;
                  const otherAssignedDates = Object.values(dayPlans)
                    .filter((p) => p.outfitId === outfit.id && p.dateKey > tomorrowKey)
                    .map((p) => p.dateKey)
                    .sort();
                  const hasOtherDates = otherAssignedDates.length > 0;

                  return (
                    <div
                      key={outfit.id}
                      className="bg-[#FFFEFB] rounded-3xl border border-[#EAE2D6] overflow-hidden shadow-[0_2px_14px_rgba(31,30,28,0.03)]"
                    >
                      <div className="flex gap-3.5 p-3.5">
                        <div className="w-28 h-44 rounded-2xl overflow-hidden bg-[#F7F3EC] border border-[#E7DFD2] shrink-0">
                          <img
                            src={outfit.previewDataUrl}
                            alt={outfit.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-serif text-lg font-semibold text-[#1F1E1C] leading-tight">
                                {outfit.name}
                              </h3>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  onClick={() => handleEditOutfitInSagoma(outfit)}
                                  title="Modifica"
                                  className="w-8 h-8 rounded-xl bg-[#F4EFE6] flex items-center justify-center text-[#1F1E1C]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteOutfit(outfit.id)}
                                  title="Elimina"
                                  className="w-8 h-8 rounded-xl bg-[#F4EFE6] flex items-center justify-center text-[#8A7D6D]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-[11px] text-[#8A8073] mt-1">
                              {outfit.items.length}{' '}
                              {outfit.items.length === 1 ? 'capo' : 'capi'} ·{' '}
                              {outfit.backgroundType === 'photo'
                                ? 'Su tua foto'
                                : 'Su sagoma'}
                            </p>
                          </div>

                          <div className="space-y-1.5 pt-2">
                            <p className="text-[10px] uppercase tracking-wider text-[#8E8375]">
                              Indossa / Pianifica
                            </p>
                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                onClick={() =>
                                  assignOutfitToDate(
                                    todayKey,
                                    isAssignedToday ? undefined : outfit.id
                                  )
                                }
                                className={`py-2 rounded-xl text-[11px] font-medium border flex items-center justify-center gap-1 transition ${
                                  isAssignedToday
                                    ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C] shadow-sm'
                                    : 'bg-[#F7F3EC] text-[#1F1E1C] border-[#E5DCCF]'
                                }`}
                              >
                                {isAssignedToday && <Check className="w-3 h-3 shrink-0" />}
                                <span>Oggi</span>
                              </button>
                              <button
                                onClick={() =>
                                  assignOutfitToDate(
                                    tomorrowKey,
                                    isAssignedTomorrow ? undefined : outfit.id
                                  )
                                }
                                className={`py-2 rounded-xl text-[11px] font-medium border flex items-center justify-center gap-1 transition ${
                                  isAssignedTomorrow
                                    ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C] shadow-sm'
                                    : 'bg-[#F7F3EC] text-[#1F1E1C] border-[#E5DCCF]'
                                }`}
                              >
                                {isAssignedTomorrow && <Check className="w-3 h-3 shrink-0" />}
                                <span>Domani</span>
                              </button>
                              <button
                                onClick={() => {
                                  setAssignDateInput(
                                    otherAssignedDates[0] || tomorrowKey
                                  );
                                  setAssignDateModalOutfitId(outfit.id);
                                }}
                                className={`py-2 px-1 rounded-xl text-[11px] font-medium border flex items-center justify-center gap-1 transition truncate ${
                                  hasOtherDates
                                    ? 'bg-[#1F1E1C] text-[#FAF7F2] border-[#1F1E1C] shadow-sm'
                                    : 'bg-[#F7F3EC] text-[#1F1E1C] border-[#E5DCCF]'
                                }`}
                              >
                                {hasOtherDates && <Check className="w-3 h-3 shrink-0" />}
                                <span className="truncate">
                                  {otherAssignedDates.length === 1
                                    ? formatShortDate(otherAssignedDates[0])
                                    : otherAssignedDates.length > 1
                                    ? `${otherAssignedDates.length} date`
                                    : 'Data...'}
                                </span>
                              </button>
                            </div>

                            {hasOtherDates && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {otherAssignedDates.map((dk) => (
                                  <button
                                    key={dk}
                                    onClick={() => assignOutfitToDate(dk, undefined)}
                                    title="Tocca per rimuovere da questa data"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFE7DA] text-[10px] font-medium text-[#4F473E]"
                                  >
                                    <span>{formatShortDate(dk)}</span>
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 5: IMPOSTAZIONI & BACKUP
           ================================================================ */}
        {activeTab === 'impostazioni' && (
          <div className="space-y-4">
            {/* Private Edition Dedication Card */}
            <section className="bg-[#1F1E1C] text-[#FAF7F2] rounded-3xl p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-serif text-2xl font-semibold">R🤍T</span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#C8B9A6] border border-[#443F39] px-2.5 py-1 rounded-full">
                  Edizione Privata
                </span>
              </div>
              <p className="text-xs text-[#DFD5C7] leading-relaxed pt-1">
                Pensata e realizzata su misura per Teresa. Tutti i capi, gli outfit e gli impegni restano salvati esclusivamente sul tuo telefono, senza account né server esterni.
              </p>
            </section>

            {/* PWA Install & Notifications */}
            <section className="bg-[#FFFEFB] rounded-3xl p-4 border border-[#EAE2D6] space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F4EFE6] flex items-center justify-center text-[#1F1E1C]">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-base font-semibold">
                    App & Notifiche
                  </h3>
                  <p className="text-[11px] text-[#7D756A]">
                    Installazione nella schermata Home e promemoria
                  </p>
                </div>
              </div>

              {deferredInstallPrompt && (
                <button
                  onClick={handleInstallPwa}
                  className="w-full py-2.5 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-semibold"
                >
                  Installa R🤍T sul telefono
                </button>
              )}

              <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#EDE5D9] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {notifPermission === 'granted' ? (
                    <Bell className="w-4 h-4 text-[#1F1E1C]" />
                  ) : (
                    <BellOff className="w-4 h-4 text-[#8E8375]" />
                  )}
                  <div>
                    <p className="text-xs font-medium text-[#1F1E1C]">
                      Notifiche promemoria
                    </p>
                    <p className="text-[10px] text-[#7D756A]">
                      {notifPermission === 'granted'
                        ? 'Attive su questo dispositivo'
                        : notifPermission === 'denied'
                        ? 'Bloccate dal browser (usa tasto .ics)'
                        : 'Tocca per abilitarle'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    const ok = await requestNotificationPermission();
                    if (ok) {
                      playGentleChime();
                      const sent = await sendSystemNotification(
                        'R🤍T · Test Notifica',
                        'Perfetto! Le notifiche sul telefono funzionano.',
                        `rt-test-${Date.now()}`
                      );
                      showToast(
                        sent
                          ? 'Notifica inviata al telefono!'
                          : 'Permesso attivo (apri l’app installata per la barra notifiche)'
                      );
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#EFE8DC] text-[#1F1E1C] text-[11px] font-medium"
                >
                  {notifPermission === 'granted' ? 'Testa' : 'Attiva'}
                </button>
              </div>
            </section>

            {/* Backup & Restore */}
            <section className="bg-[#FFFEFB] rounded-3xl p-4 border border-[#EAE2D6] space-y-3">
              <div>
                <h3 className="font-serif text-base font-semibold">
                  Backup e Ripristino
                </h3>
                <p className="text-[11px] text-[#7D756A]">
                  Salva una copia di sicurezza (.json) di armadio, look e promemoria.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={handleExportBackup}
                  className="py-3 px-3 rounded-2xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Esporta Backup
                </button>
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="py-3 px-3 rounded-2xl bg-[#EFE8DC] text-[#1F1E1C] text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  Importa Backup
                </button>
              </div>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </section>

            {/* Danger Zone: Reset */}
            <section className="bg-[#FFFEFB] rounded-3xl p-4 border border-[#EAE2D6] space-y-3">
              <div className="flex items-center gap-2 text-[#8E3B33]">
                <AlertCircle className="w-4 h-4" />
                <h3 className="font-serif text-base font-semibold">
                  Reset dati locali
                </h3>
              </div>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="w-full py-2.5 rounded-xl bg-[#FAF0EE] text-[#8E3B33] text-xs font-medium border border-[#F0D5D0]"
                >
                  Cancella tutti i dati
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#6B6359]">
                    Sei sicura? Eliminerà tutti i capi, gli outfit e gli impegni salvati su questo telefono.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-2.5 rounded-xl bg-[#F3EDE3] text-xs font-medium"
                    >
                      Annulla
                    </button>
                    <button
                      onClick={handleResetAllData}
                      className="flex-1 py-2.5 rounded-xl bg-[#8E3B33] text-white text-xs font-semibold"
                    >
                      Conferma reset
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* ====================================================================
          HIDDEN FILE INPUTS
         ==================================================================== */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleGarmentFileSelected}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleGarmentFileSelected}
        className="hidden"
      />
      <input
        ref={customPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={handleCustomPhotoUpload}
        className="hidden"
      />

      {/* ====================================================================
          BOTTOM FIXED NAVIGATION (5 TABS — ZERO 404)
         ==================================================================== */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-[#FFFEFB]/95 backdrop-blur-md border-t border-[#EAE2D6] px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 gap-1">
          {(
            [
              { id: 'oggi', label: 'Oggi', Icon: Calendar },
              { id: 'armadio', label: 'Armadio', Icon: Shirt },
              { id: 'sagoma', label: 'Sagoma', Icon: User },
              { id: 'outfit', label: 'Outfit', Icon: Sparkles },
              { id: 'impostazioni', label: 'Opzioni', Icon: Settings },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
                  active ? 'text-[#1F1E1C]' : 'text-[#9B9184]'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition ${
                    active ? 'bg-[#EFE7DA]' : ''
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.2 : 1.7} />
                </div>
                <span
                  className={`text-[10px] mt-0.5 ${
                    active ? 'font-semibold' : 'font-normal'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ====================================================================
          MODALS & OVERLAYS
         ==================================================================== */}

      {/* Add Garment Source Sheet */}
      {showAddSheet && (
        <div
          onClick={() => setShowAddSheet(false)}
          className="fixed inset-0 z-50 bg-[#1F1E1C]/50 backdrop-blur-sm flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FFFEFB] rounded-t-3xl p-5 pb-8 space-y-3 border-t border-[#EAE2D6]"
          >
            <div className="w-10 h-1 bg-[#DED4C6] rounded-full mx-auto mb-2" />
            <h3 className="font-serif text-xl font-semibold text-center">
              Aggiungi un capo
            </h3>
            <p className="text-xs text-[#7D756A] text-center">
              Lo sfondo verrà rimosso automaticamente e potrai rifinirlo col dito.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="py-4 rounded-2xl bg-[#1F1E1C] text-[#FAF7F2] flex flex-col items-center gap-2 text-xs font-medium"
              >
                <Camera className="w-5 h-5" />
                Scatta una foto
              </button>
              <button
                onClick={() => galleryInputRef.current?.click()}
                className="py-4 rounded-2xl bg-[#F3EDE3] text-[#1F1E1C] flex flex-col items-center gap-2 text-xs font-medium"
              >
                <ImageIcon className="w-5 h-5" />
                Scegli dalla galleria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto Background Removal Loading Overlay */}
      {isRemovingBg && (
        <div className="fixed inset-0 z-50 bg-[#1F1E1C]/65 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-[#FFFEFB] rounded-3xl p-6 max-w-xs w-full text-center space-y-3 shadow-2xl border border-[#EAE2D6]">
            <RefreshCw className="w-8 h-8 animate-spin text-[#1F1E1C] mx-auto" />
            <h4 className="font-serif text-lg font-semibold">
              Rimozione sfondo in corso...
            </h4>
            <p className="text-xs text-[#7D756A]">
              Un attimo di pazienza: subito dopo potrai anche rifinire i dettagli a mano.
            </p>
          </div>
        </div>
      )}

      {/* Manual Cutout & Garment Editor Modal */}
      {cutoutModalData && (
        <CutoutEditorModal
          initialOriginalUrl={cutoutModalData.originalUrl}
          initialCutoutUrl={cutoutModalData.cutoutUrl}
          initialName={cutoutModalData.name}
          initialCategory={cutoutModalData.category}
          initialSeason={cutoutModalData.season}
          isEditingExisting={Boolean(cutoutModalData.editingId)}
          onCancel={() => setCutoutModalData(null)}
          onSave={handleSaveGarment}
        />
      )}

      {/* Save Outfit Name Modal */}
      {showSaveOutfitModal && (
        <div className="fixed inset-0 z-50 bg-[#1F1E1C]/55 backdrop-blur-sm flex items-center justify-center p-5">
          <form
            onSubmit={handleConfirmSaveOutfit}
            className="w-full max-w-sm bg-[#FFFEFB] rounded-3xl p-5 space-y-4 border border-[#EAE2D6] shadow-2xl"
          >
            <div>
              <h3 className="font-serif text-xl font-semibold">
                {editingOutfitId ? 'Aggiorna questo outfit' : 'Salva questo outfit'}
              </h3>
              <p className="text-xs text-[#7D756A] mt-0.5">
                Verrà salvato con la {settings.silhouetteMode === 'photo' && settings.customPhotoUrl ? 'tua foto' : 'sagoma'} sempre visibile sotto ai capi.
              </p>
            </div>
            <input
              type="text"
              autoFocus
              value={outfitNameInput}
              onChange={(e) => setOutfitNameInput(e.target.value)}
              placeholder="Es. Cena fuori, Casual comodo, Università..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E2D9CB] text-sm focus:outline-none focus:border-[#1F1E1C]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowSaveOutfitModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#F3EDE3] text-xs font-medium"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={isSavingOutfit}
                className="flex-1 py-2.5 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-semibold disabled:opacity-50"
              >
                {isSavingOutfit ? 'Salvataggio...' : 'Salva look'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pick Outfit for Selected Date Modal (from Oggi) */}
      {showOutfitPickerModal && (
        <div
          onClick={() => setShowOutfitPickerModal(false)}
          className="fixed inset-0 z-50 bg-[#1F1E1C]/55 backdrop-blur-sm flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[78dvh] bg-[#FAF7F2] rounded-t-3xl p-5 flex flex-col border-t border-[#EAE2D6]"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif text-lg font-semibold">
                Scegli un outfit per {formatItalianDate(selectedDateKey)}
              </h3>
              <button
                onClick={() => setShowOutfitPickerModal(false)}
                className="w-8 h-8 rounded-full bg-[#EFE8DC] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {outfits.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-[#7D756A]">
                  Non hai ancora salvato nessun outfit.
                </p>
                <button
                  onClick={() => {
                    setShowOutfitPickerModal(false);
                    setActiveTab('sagoma');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-medium"
                >
                  Crealo ora su Sagoma
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 overflow-y-auto pb-4">
                {outfits.map((o) => (
                  <button
                    key={o.id}
                    onClick={async () => {
                      await assignOutfitToDate(selectedDateKey, o.id);
                      setShowOutfitPickerModal(false);
                    }}
                    className="bg-[#FFFEFB] rounded-2xl border border-[#EAE2D6] overflow-hidden text-left active:scale-95 transition"
                  >
                    <div className="h-44 bg-[#F7F3EC]">
                      <img
                        src={o.previewDataUrl}
                        alt={o.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="p-2.5 text-xs font-semibold truncate">{o.name}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assign Outfit to Specific Date Modal (from Outfit tab) */}
      {assignDateModalOutfitId && (
        <div className="fixed inset-0 z-50 bg-[#1F1E1C]/55 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="w-full max-w-xs bg-[#FFFEFB] rounded-3xl p-5 space-y-4 border border-[#EAE2D6] shadow-2xl">
            <h3 className="font-serif text-lg font-semibold">
              Scegli la data
            </h3>
            <input
              type="date"
              min={todayKey}
              value={assignDateInput}
              onChange={(e) => setAssignDateInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E2D9CB] text-sm focus:outline-none focus:border-[#1F1E1C]"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setAssignDateModalOutfitId(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#F3EDE3] text-xs font-medium"
              >
                Annulla
              </button>
              <button
                onClick={async () => {
                  if (assignDateInput >= todayKey) {
                    await assignOutfitToDate(assignDateInput, assignDateModalOutfitId);
                    setAssignDateModalOutfitId(null);
                  } else {
                    showToast('Seleziona oggi o una data futura');
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#1F1E1C] text-[#FAF7F2] text-xs font-semibold"
              >
                Assegna
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#1F1E1C] text-[#FAF7F2] px-4 py-2 rounded-full text-xs font-medium shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
