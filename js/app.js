(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const els = {
    app: $('app'),
    fileInput: $('fileInput'),
    fileInputEmpty: $('fileInputEmpty'),
    canvas: $('editorCanvas'),
    dropZone: $('dropZone'),
    emptyState: $('emptyState'),
    toast: $('toast'),
    statusText: $('statusText'),
    modeChip: $('modeChip'),
    imageChip: $('imageChip'),
    zoomChip: $('zoomChip'),
    maskChip: $('maskChip'),
    sizeMetric: $('sizeMetric'),
    fileMetric: $('fileMetric'),
    historyMetric: $('historyMetric'),
    sensitivityRange: $('sensitivityRange'),
    sensitivityValue: $('sensitivityValue'),
    brushSizeRange: $('brushSizeRange'),
    brushSizeValue: $('brushSizeValue'),
    strengthRange: $('strengthRange'),
    strengthValue: $('strengthValue'),
    autoSelectBtn: $('autoSelectBtn'),
    selectCursorBtn: $('selectCursorBtn'),
    expandMaskBtn: $('expandMaskBtn'),
    smoothMaskBtn: $('smoothMaskBtn'),
    clearMaskBtn: $('clearMaskBtn'),
    applyEraseBtn: $('applyEraseBtn'),
    undoBtn: $('undoBtn'),
    redoBtn: $('redoBtn'),
    fitBtn: $('fitBtn'),
    actualBtn: $('actualBtn'),
    compareBtn: $('compareBtn'),
    savePngBtn: $('savePngBtn'),
    saveJpgBtn: $('saveJpgBtn'),
    resetBtn: $('resetBtn'),
    themeBtn: $('themeBtn'),
    copyBtn: $('copyBtn'),
    openFolderHintBtn: $('openFolderHintBtn'),
    toolButtons: [...document.querySelectorAll('.tool-btn')],
  };

  const ctx = els.canvas.getContext('2d', { alpha: false });

  const state = {
    fileName: '',
    hasImage: false,
    tool: 'mask',
    imageW: 0,
    imageH: 0,
    scale: 1,
    minScale: 0.05,
    maxScale: 18,
    offsetX: 0,
    offsetY: 0,
    dpr: Math.max(1, window.devicePixelRatio || 1),
    canvasW: 0,
    canvasH: 0,
    brushSize: 34,
    strength: 0.86,
    sensitivity: 52,
    isPointerDown: false,
    isPanning: false,
    lastScreen: { x: 0, y: 0 },
    cursorScreen: { x: -9999, y: -9999 },
    cursorImage: { x: 0, y: 0 },
    lastPaintImage: null,
    spaceDown: false,
    compareOriginal: false,
    cloneSource: null,
    cloneAnchor: null,
    history: [],
    future: [],
    maxHistory: 18,
    maskPixels: 0,
  };

  const workCanvas = document.createElement('canvas');
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  const originalCanvas = document.createElement('canvas');
  const originalCtx = originalCanvas.getContext('2d', { willReadFrequently: true });
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

  function setStatus(message) {
    els.statusText.textContent = message;
  }

  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(() => els.toast.classList.remove('show'), 2300);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createEmptyImageData(w, h) {
    return new ImageData(new Uint8ClampedArray(w * h * 4), w, h);
  }

  function resizeWorkingCanvases(w, h) {
    [workCanvas, originalCanvas, maskCanvas].forEach((c) => {
      c.width = w;
      c.height = h;
    });
    maskCtx.clearRect(0, 0, w, h);
  }

  function resizeCanvas() {
    const rect = els.canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.floor(rect.width));
    const nextH = Math.max(1, Math.floor(rect.height));
    state.dpr = Math.max(1, window.devicePixelRatio || 1);

    if (state.canvasW !== nextW || state.canvasH !== nextH || els.canvas.width !== nextW * state.dpr) {
      state.canvasW = nextW;
      state.canvasH = nextH;
      els.canvas.width = Math.floor(nextW * state.dpr);
      els.canvas.height = Math.floor(nextH * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      if (state.hasImage) fitImage(false);
      render();
    }
  }

  function fitImage(showToast = true) {
    if (!state.hasImage || !state.canvasW || !state.canvasH) return;
    const margin = 82;
    const sx = (state.canvasW - margin) / state.imageW;
    const sy = (state.canvasH - margin) / state.imageH;
    state.scale = clamp(Math.min(sx, sy), state.minScale, state.maxScale);
    state.offsetX = (state.canvasW - state.imageW * state.scale) / 2;
    state.offsetY = (state.canvasH - state.imageH * state.scale) / 2;
    updateChips();
    render();
    if (showToast) toast('Imagen ajustada al área de edición');
  }

  function setActualSize() {
    if (!state.hasImage) return;
    const img = screenToImage(state.canvasW / 2, state.canvasH / 2);
    state.scale = 1;
    state.offsetX = state.canvasW / 2 - img.x * state.scale;
    state.offsetY = state.canvasH / 2 - img.y * state.scale;
    updateChips();
    render();
  }

  function screenToImage(x, y) {
    return {
      x: (x - state.offsetX) / state.scale,
      y: (y - state.offsetY) / state.scale,
    };
  }

  function imageToScreen(x, y) {
    return {
      x: state.offsetX + x * state.scale,
      y: state.offsetY + y * state.scale,
    };
  }

  function inImage(x, y) {
    return x >= 0 && y >= 0 && x < state.imageW && y < state.imageH;
  }

  function updateChips() {
    const labels = {
      mask: '🧽 Modo: Borrar',
      clone: '🖌 Modo: Clonar',
      pan: '✋ Modo: Mover',
    };
    els.modeChip.textContent = labels[state.tool] || labels.mask;
    els.zoomChip.textContent = `Zoom ${Math.round(state.scale * 100)}%`;
    els.imageChip.textContent = state.hasImage ? `${state.imageW}×${state.imageH}` : 'Sin imagen cargada';
    els.maskChip.textContent = `Máscara ${formatNumber(state.maskPixels)} px`;
    els.sizeMetric.textContent = state.hasImage ? `${state.imageW} × ${state.imageH} px` : '—';
    els.fileMetric.textContent = state.fileName || '—';
    els.historyMetric.textContent = `${state.history.length} paso${state.history.length === 1 ? '' : 's'}`;
  }

  function formatNumber(n) {
    return new Intl.NumberFormat('es-PE').format(n || 0);
  }

  function renderBackground() {
    ctx.save();
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#071018';
    ctx.fillRect(0, 0, state.canvasW, state.canvasH);

    const grid = 32;
    ctx.globalAlpha = document.body.classList.contains('light') ? 0.20 : 0.16;
    ctx.strokeStyle = document.body.classList.contains('light') ? '#64748b' : '#93a4b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (state.offsetX % grid + grid) % grid; x < state.canvasW; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, state.canvasH);
    }
    for (let y = (state.offsetY % grid + grid) % grid; y < state.canvasH; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(state.canvasW, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    renderBackground();

    if (!state.hasImage) return;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(state.offsetX, state.offsetY);
    ctx.scale(state.scale, state.scale);

    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 24 / Math.max(0.4, state.scale);
    ctx.shadowOffsetY = 12 / Math.max(0.4, state.scale);
    ctx.drawImage(state.compareOriginal ? originalCanvas : workCanvas, 0, 0);
    ctx.shadowColor = 'transparent';

    ctx.drawImage(maskCanvas, 0, 0);

    if (state.cloneSource) {
      const s = state.cloneSource;
      ctx.save();
      ctx.lineWidth = 2 / state.scale;
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.9)';
      ctx.setLineDash([8 / state.scale, 5 / state.scale]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(6, state.brushSize / 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    drawCursor();
  }

  function drawCursor() {
    if (!state.hasImage || state.cursorScreen.x < -100) return;
    const img = screenToImage(state.cursorScreen.x, state.cursorScreen.y);
    if (!inImage(img.x, img.y)) return;
    const r = Math.max(3, (state.brushSize * state.scale) / 2);
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = state.tool === 'clone' ? 'rgba(34, 197, 94, 0.95)' : 'rgba(248, 113, 113, 0.95)';
    ctx.fillStyle = state.tool === 'clone' ? 'rgba(34, 197, 94, 0.10)' : 'rgba(239, 68, 68, 0.10)';
    ctx.beginPath();
    ctx.arc(state.cursorScreen.x, state.cursorScreen.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.80)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(state.cursorScreen.x - 5, state.cursorScreen.y);
    ctx.lineTo(state.cursorScreen.x + 5, state.cursorScreen.y);
    ctx.moveTo(state.cursorScreen.x, state.cursorScreen.y - 5);
    ctx.lineTo(state.cursorScreen.x, state.cursorScreen.y + 5);
    ctx.stroke();

    if (state.tool === 'clone' && state.cloneSource) {
      const srcScreen = imageToScreen(state.cloneSource.x, state.cloneSource.y);
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(srcScreen.x, srcScreen.y);
      ctx.lineTo(state.cursorScreen.x, state.cursorScreen.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  async function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      toast('Selecciona un archivo de imagen válido');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxSide = 5200;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (Math.max(w, h) > maxSide) {
        const factor = maxSide / Math.max(w, h);
        w = Math.round(w * factor);
        h = Math.round(h * factor);
        toast('Imagen grande optimizada para edición local');
      }

      resizeWorkingCanvases(w, h);
      originalCtx.clearRect(0, 0, w, h);
      workCtx.clearRect(0, 0, w, h);
      originalCtx.drawImage(img, 0, 0, w, h);
      workCtx.drawImage(img, 0, 0, w, h);

      state.hasImage = true;
      state.imageW = w;
      state.imageH = h;
      state.fileName = file.name;
      state.history = [];
      state.future = [];
      state.cloneSource = null;
      state.cloneAnchor = null;
      state.maskPixels = 0;
      els.emptyState.classList.add('hidden');
      fitImage(false);
      updateMaskCount();
      updateChips();
      render();
      setStatus(`Imagen cargada: ${file.name}`);
      toast('Imagen cargada. Puedes borrar, seleccionar o clonar.');
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast('No se pudo leer la imagen');
    };
    img.src = url;
  }

  function pushHistory(label = 'Cambio') {
    if (!state.hasImage) return;
    try {
      const snapshot = workCtx.getImageData(0, 0, state.imageW, state.imageH);
      state.history.push({ label, snapshot });
      if (state.history.length > state.maxHistory) state.history.shift();
      state.future = [];
      updateChips();
    } catch (err) {
      console.warn('No se pudo guardar historial', err);
    }
  }

  function undo() {
    if (!state.history.length || !state.hasImage) return;
    const current = workCtx.getImageData(0, 0, state.imageW, state.imageH);
    const item = state.history.pop();
    state.future.push({ label: 'Redo', snapshot: current });
    workCtx.putImageData(item.snapshot, 0, 0);
    updateChips();
    render();
    setStatus('Deshacer aplicado');
  }

  function redo() {
    if (!state.future.length || !state.hasImage) return;
    const current = workCtx.getImageData(0, 0, state.imageW, state.imageH);
    const item = state.future.pop();
    state.history.push({ label: 'Undo', snapshot: current });
    workCtx.putImageData(item.snapshot, 0, 0);
    updateChips();
    render();
    setStatus('Rehacer aplicado');
  }

  function resetImage() {
    if (!state.hasImage) return;
    pushHistory('Reset');
    workCtx.clearRect(0, 0, state.imageW, state.imageH);
    workCtx.drawImage(originalCanvas, 0, 0);
    clearMask(false);
    state.cloneSource = null;
    render();
    toast('Imagen restablecida');
  }

  function paintMaskPoint(x, y) {
    if (!inImage(x, y)) return;
    const radius = state.brushSize / 2;
    const alpha = Math.round(70 + state.strength * 120);
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    const g = maskCtx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(239, 68, 68, ${alpha / 255})`);
    g.addColorStop(0.75, `rgba(239, 68, 68, ${(alpha * 0.72) / 255})`);
    g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    maskCtx.fillStyle = g;
    maskCtx.beginPath();
    maskCtx.arc(x, y, radius, 0, Math.PI * 2);
    maskCtx.fill();
    maskCtx.restore();
  }

  function paintMaskLine(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(1, state.brushSize * 0.28);
    const count = Math.ceil(dist / step);
    for (let i = 0; i <= count; i++) {
      const t = count === 0 ? 0 : i / count;
      paintMaskPoint(a.x + dx * t, a.y + dy * t);
    }
  }

  function updateMaskCount() {
    if (!state.hasImage) {
      state.maskPixels = 0;
      updateChips();
      return 0;
    }
    const data = maskCtx.getImageData(0, 0, state.imageW, state.imageH).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 18) count++;
    state.maskPixels = count;
    updateChips();
    return count;
  }

  function clearMask(announce = true) {
    if (!state.hasImage) return;
    maskCtx.clearRect(0, 0, state.imageW, state.imageH);
    updateMaskCount();
    render();
    if (announce) toast('Máscara limpiada');
  }

  function getMaskBinary() {
    const img = maskCtx.getImageData(0, 0, state.imageW, state.imageH);
    const mask = new Uint8Array(state.imageW * state.imageH);
    for (let i = 0, p = 0; i < img.data.length; i += 4, p++) mask[p] = img.data[i + 3] > 18 ? 1 : 0;
    return mask;
  }

  function putMaskBinary(mask, opacity = 142) {
    const img = createEmptyImageData(state.imageW, state.imageH);
    const d = img.data;
    for (let p = 0, i = 0; p < mask.length; p++, i += 4) {
      if (mask[p]) {
        d[i] = 239;
        d[i + 1] = 68;
        d[i + 2] = 68;
        d[i + 3] = opacity;
      }
    }
    maskCtx.putImageData(img, 0, 0);
    updateMaskCount();
    render();
  }

  function dilateMask(iterations = 1) {
    if (!state.hasImage) return;
    let mask = getMaskBinary();
    const w = state.imageW;
    const h = state.imageH;
    for (let it = 0; it < iterations; it++) {
      const next = mask.slice();
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const p = row + x;
          if (!mask[p] && (mask[p - 1] || mask[p + 1] || mask[p - w] || mask[p + w] || mask[p - w - 1] || mask[p - w + 1] || mask[p + w - 1] || mask[p + w + 1])) {
            next[p] = 1;
          }
        }
      }
      mask = next;
    }
    putMaskBinary(mask, 145);
    toast('Máscara expandida');
  }

  function smoothMask() {
    if (!state.hasImage) return;
    const img = maskCtx.getImageData(0, 0, state.imageW, state.imageH);
    const src = img.data;
    const dst = new Uint8ClampedArray(src);
    const w = state.imageW;
    const h = state.imageH;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        let sum = 0;
        for (let yy = -1; yy <= 1; yy++) {
          for (let xx = -1; xx <= 1; xx++) sum += src[((y + yy) * w + (x + xx)) * 4 + 3];
        }
        const a = sum / 9;
        const p = (y * w + x) * 4;
        dst[p] = 239;
        dst[p + 1] = 68;
        dst[p + 2] = 68;
        dst[p + 3] = a > 14 ? Math.min(155, Math.round(a)) : 0;
      }
    }
    maskCtx.putImageData(new ImageData(dst, w, h), 0, 0);
    updateMaskCount();
    render();
    toast('Máscara suavizada');
  }

  function autoSelectTextLike() {
    if (!state.hasImage) return;
    const sensitivity = state.sensitivity;
    const image = workCtx.getImageData(0, 0, state.imageW, state.imageH);
    const data = image.data;
    const w = state.imageW;
    const h = state.imageH;
    const gray = new Uint8Array(w * h);
    let sum = 0;

    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const g = Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
      gray[p] = g;
      sum += g;
    }

    const mean = sum / gray.length;
    let variance = 0;
    for (let i = 0; i < gray.length; i++) {
      const d = gray[i] - mean;
      variance += d * d;
    }
    const std = Math.sqrt(variance / gray.length);
    const edgeThreshold = clamp(112 - sensitivity * 0.82 + std * 0.18, 22, 105);
    const contrastThreshold = clamp(42 - sensitivity * 0.18, 18, 46);

    let mask = getMaskBinary();
    let added = 0;

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const p = row + x;
        const gx = Math.abs(gray[p + 1] - gray[p - 1]);
        const gy = Math.abs(gray[p + w] - gray[p - w]);
        const edge = gx + gy;
        const localAvg = (gray[p - 1] + gray[p + 1] + gray[p - w] + gray[p + w]) / 4;
        const contrast = Math.abs(gray[p] - localAvg);
        const veryDark = gray[p] < mean - std * 0.85;
        const veryLight = gray[p] > mean + std * 1.2;
        if (edge > edgeThreshold && (contrast > contrastThreshold || veryDark || veryLight)) {
          if (!mask[p]) added++;
          mask[p] = 1;
        }
      }
    }

    // Agrandar candidatos para cubrir letras completas y fechas delgadas.
    for (let i = 0; i < 2; i++) mask = dilateArray(mask, w, h);
    putMaskBinary(mask, 136);
    const count = updateMaskCount();
    setStatus(`Auto selección generada: ${formatNumber(count)} px en máscara`);
    toast(added ? 'Auto selección lista. Revisa la máscara roja.' : 'Se reforzó la máscara actual');
  }

  function selectUnderCursor() {
    if (!state.hasImage) return;
    const center = screenToImage(state.cursorScreen.x, state.cursorScreen.y);
    if (!inImage(center.x, center.y)) {
      toast('Coloca el cursor sobre la imagen');
      return;
    }

    const w = state.imageW;
    const h = state.imageH;
    const radius = Math.round(clamp(state.brushSize * 3.4, 90, 260));
    const x0 = Math.max(1, Math.floor(center.x - radius));
    const y0 = Math.max(1, Math.floor(center.y - radius));
    const x1 = Math.min(w - 2, Math.ceil(center.x + radius));
    const y1 = Math.min(h - 2, Math.ceil(center.y + radius));
    const image = workCtx.getImageData(0, 0, w, h);
    const d = image.data;
    const gray = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) gray[p] = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);

    let mask = getMaskBinary();
    const threshold = clamp(96 - state.sensitivity * 0.68, 24, 88);
    let added = 0;

    for (let y = y0; y <= y1; y++) {
      const row = y * w;
      for (let x = x0; x <= x1; x++) {
        const p = row + x;
        const gx = Math.abs(gray[p + 1] - gray[p - 1]);
        const gy = Math.abs(gray[p + w] - gray[p - w]);
        const edge = gx + gy;
        const dx = x - center.x;
        const dy = y - center.y;
        const falloff = Math.hypot(dx, dy) / radius;
        if (falloff <= 1 && edge > threshold * (0.72 + falloff * 0.48)) {
          if (!mask[p]) added++;
          mask[p] = 1;
        }
      }
    }

    mask = dilateArray(mask, w, h);
    putMaskBinary(mask, 140);
    setStatus(`Selección bajo cursor agregada: ${formatNumber(added)} px`);
    toast('Selección local agregada a la máscara');
  }

  function dilateArray(mask, w, h) {
    const next = mask.slice();
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const p = row + x;
        if (!mask[p] && (mask[p - 1] || mask[p + 1] || mask[p - w] || mask[p + w] || mask[p - w - 1] || mask[p - w + 1] || mask[p + w - 1] || mask[p + w + 1])) next[p] = 1;
      }
    }
    return next;
  }

  function getMaskBBox(mask) {
    const w = state.imageW;
    const h = state.imageH;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    let count = 0;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (mask[row + x]) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!count) return null;
    const pad = Math.ceil(Math.max(12, state.brushSize * 0.45));
    return {
      minX: Math.max(0, minX - pad),
      minY: Math.max(0, minY - pad),
      maxX: Math.min(w - 1, maxX + pad),
      maxY: Math.min(h - 1, maxY + pad),
      count,
    };
  }

  function applySmartErase() {
    if (!state.hasImage) return;
    let mask = getMaskBinary();
    const bbox = getMaskBBox(mask);
    if (!bbox) {
      toast('Primero crea o pinta una máscara roja');
      return;
    }

    pushHistory('Borrado IA');
    setStatus('Aplicando borrado inteligente local...');

    // Expandir un poco antes del relleno para evitar bordes de texto.
    mask = dilateArray(mask, state.imageW, state.imageH);
    const w = state.imageW;
    const h = state.imageH;
    const image = workCtx.getImageData(0, 0, w, h);
    let data = image.data;
    const base = new Uint8ClampedArray(data);
    const radii = [3, 5, 8, 13, 21];

    for (let pass = 0; pass < 5; pass++) {
      const next = new Uint8ClampedArray(data);
      const r = radii[pass];
      for (let y = bbox.minY; y <= bbox.maxY; y++) {
        for (let x = bbox.minX; x <= bbox.maxX; x++) {
          const p = y * w + x;
          if (!mask[p]) continue;
          let rs = 0, gs = 0, bs = 0, as = 0, weight = 0;
          for (let yy = -r; yy <= r; yy++) {
            const ny = y + yy;
            if (ny < 0 || ny >= h) continue;
            for (let xx = -r; xx <= r; xx++) {
              const nx = x + xx;
              if (nx < 0 || nx >= w) continue;
              const dist = Math.hypot(xx, yy);
              if (dist < 1 || dist > r) continue;
              const np = ny * w + nx;
              if (mask[np]) continue;
              const wi = 1 / (1 + dist);
              const ni = np * 4;
              rs += data[ni] * wi;
              gs += data[ni + 1] * wi;
              bs += data[ni + 2] * wi;
              as += data[ni + 3] * wi;
              weight += wi;
            }
          }
          if (weight > 0) {
            const i = p * 4;
            next[i] = rs / weight;
            next[i + 1] = gs / weight;
            next[i + 2] = bs / weight;
            next[i + 3] = as / weight || 255;
          }
        }
      }
      data = next;
    }

    // Mezcla final suave con vecinos cercanos para un borde menos duro.
    const finalData = new Uint8ClampedArray(data);
    for (let y = Math.max(1, bbox.minY); y <= Math.min(h - 2, bbox.maxY); y++) {
      for (let x = Math.max(1, bbox.minX); x <= Math.min(w - 2, bbox.maxX); x++) {
        const p = y * w + x;
        if (!mask[p]) continue;
        let rs = 0, gs = 0, bs = 0, n = 0;
        for (let yy = -1; yy <= 1; yy++) {
          for (let xx = -1; xx <= 1; xx++) {
            const i = ((y + yy) * w + (x + xx)) * 4;
            rs += data[i];
            gs += data[i + 1];
            bs += data[i + 2];
            n++;
          }
        }
        const i = p * 4;
        finalData[i] = rs / n;
        finalData[i + 1] = gs / n;
        finalData[i + 2] = bs / n;
        finalData[i + 3] = base[i + 3] || 255;
      }
    }

    workCtx.putImageData(new ImageData(finalData, w, h), 0, 0);
    clearMask(false);
    render();
    setStatus(`Borrado inteligente aplicado sobre ${formatNumber(bbox.count)} px`);
    toast('Borrado inteligente aplicado');
  }

  function cloneBrush(dest) {
    if (!state.cloneSource || !state.cloneAnchor) return;
    const dx = dest.x - state.cloneAnchor.x;
    const dy = dest.y - state.cloneAnchor.y;
    const src = { x: state.cloneSource.x + dx, y: state.cloneSource.y + dy };
    const r = Math.max(2, Math.round(state.brushSize / 2));
    const x0 = Math.floor(dest.x - r);
    const y0 = Math.floor(dest.y - r);
    const size = r * 2 + 2;

    if (x0 + size < 0 || y0 + size < 0 || x0 >= state.imageW || y0 >= state.imageH) return;

    const sourceX = Math.floor(src.x - r);
    const sourceY = Math.floor(src.y - r);
    const safeW = clamp(size, 1, state.imageW);
    const safeH = clamp(size, 1, state.imageH);

    const workData = workCtx.getImageData(0, 0, state.imageW, state.imageH);
    const data = workData.data;
    const w = state.imageW;
    const h = state.imageH;

    for (let yy = 0; yy < safeH; yy++) {
      const ty = y0 + yy;
      const sy = sourceY + yy;
      if (ty < 0 || ty >= h || sy < 0 || sy >= h) continue;
      for (let xx = 0; xx < safeW; xx++) {
        const tx = x0 + xx;
        const sx = sourceX + xx;
        if (tx < 0 || tx >= w || sx < 0 || sx >= w) continue;
        const localX = xx - r;
        const localY = yy - r;
        const dist = Math.hypot(localX, localY);
        if (dist > r) continue;
        const feather = clamp(1 - (dist / r) * 0.62, 0, 1) * state.strength;
        const ti = (ty * w + tx) * 4;
        const si = (sy * w + sx) * 4;
        data[ti] = data[ti] * (1 - feather) + data[si] * feather;
        data[ti + 1] = data[ti + 1] * (1 - feather) + data[si + 1] * feather;
        data[ti + 2] = data[ti + 2] * (1 - feather) + data[si + 2] * feather;
        data[ti + 3] = 255;
      }
    }
    workCtx.putImageData(workData, 0, 0);
  }

  function cloneLine(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(1, state.brushSize * 0.22);
    const count = Math.ceil(dist / step);
    for (let i = 0; i <= count; i++) {
      const t = count === 0 ? 0 : i / count;
      cloneBrush({ x: a.x + dx * t, y: a.y + dy * t });
    }
  }

  function exportImage(type = 'image/png') {
    if (!state.hasImage) return;
    const temp = document.createElement('canvas');
    temp.width = state.imageW;
    temp.height = state.imageH;
    const tctx = temp.getContext('2d');
    tctx.drawImage(workCanvas, 0, 0);
    const ext = type === 'image/jpeg' ? 'jpg' : 'png';
    const cleanName = (state.fileName || 'imagen').replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '_');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
    const a = document.createElement('a');
    a.download = `${cleanName}_cleaned_${stamp}.${ext}`;
    a.href = temp.toDataURL(type, type === 'image/jpeg' ? 0.94 : 1);
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(`Exportado como ${ext.toUpperCase()}`);
  }

  async function copyToClipboard() {
    if (!state.hasImage) return;
    if (!navigator.clipboard || !window.ClipboardItem) {
      toast('Tu navegador no permite copiar imágenes desde archivo local');
      return;
    }
    workCanvas.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
        toast('Imagen copiada al portapapeles');
      } catch (err) {
        toast('No se pudo copiar. Usa exportar PNG.');
      }
    }, 'image/png');
  }

  function setTool(tool) {
    state.tool = tool;
    els.toolButtons.forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    updateChips();
    render();
  }

  function handlePointerDown(event) {
    if (!state.hasImage) return;
    els.canvas.setPointerCapture(event.pointerId);
    const rect = els.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    state.cursorScreen = { x, y };
    const img = screenToImage(x, y);
    state.cursorImage = img;
    state.lastScreen = { x, y };
    state.isPointerDown = true;

    const panIntent = state.tool === 'pan' || state.spaceDown || event.button === 1;
    if (panIntent) {
      state.isPanning = true;
      return;
    }

    if (state.tool === 'clone') {
      if (event.altKey || event.button === 2 || !state.cloneSource) {
        if (inImage(img.x, img.y)) {
          state.cloneSource = { x: img.x, y: img.y };
          state.cloneAnchor = null;
          toast('Origen de clonado definido');
          setStatus('Origen de clonado listo. Ahora pinta sobre la zona destino.');
          render();
        }
        return;
      }
      pushHistory('Clonado');
      state.cloneAnchor = { x: img.x, y: img.y };
      state.lastPaintImage = img;
      cloneBrush(img);
      render();
      return;
    }

    pushHistory('Máscara');
    state.lastPaintImage = img;
    paintMaskPoint(img.x, img.y);
    updateMaskCount();
    render();
  }

  function handlePointerMove(event) {
    const rect = els.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const img = screenToImage(x, y);
    state.cursorScreen = { x, y };
    state.cursorImage = img;

    if (state.isPointerDown && state.isPanning) {
      state.offsetX += x - state.lastScreen.x;
      state.offsetY += y - state.lastScreen.y;
      state.lastScreen = { x, y };
      updateChips();
      render();
      return;
    }

    if (state.isPointerDown && state.tool === 'clone' && state.cloneSource && state.cloneAnchor && state.lastPaintImage) {
      cloneLine(state.lastPaintImage, img);
      state.lastPaintImage = img;
      render();
      return;
    }

    if (state.isPointerDown && state.tool === 'mask' && state.lastPaintImage) {
      paintMaskLine(state.lastPaintImage, img);
      state.lastPaintImage = img;
      updateMaskCount();
      render();
      return;
    }

    render();
  }

  function handlePointerUp(event) {
    if (!state.hasImage) return;
    try { els.canvas.releasePointerCapture(event.pointerId); } catch (_) {}
    state.isPointerDown = false;
    state.isPanning = false;
    state.lastPaintImage = null;
    if (state.tool === 'clone') state.cloneAnchor = null;
    updateMaskCount();
    updateChips();
    render();
  }

  function handleWheel(event) {
    if (!state.hasImage) return;
    event.preventDefault();
    const rect = els.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const before = screenToImage(x, y);
    const factor = event.deltaY < 0 ? 1.12 : 0.89;
    state.scale = clamp(state.scale * factor, state.minScale, state.maxScale);
    state.offsetX = x - before.x * state.scale;
    state.offsetY = y - before.y * state.scale;
    updateChips();
    render();
  }

  function registerEvents() {
    els.fileInput.addEventListener('change', (e) => loadFile(e.target.files[0]));
    els.fileInputEmpty.addEventListener('change', (e) => loadFile(e.target.files[0]));

    els.toolButtons.forEach((btn) => btn.addEventListener('click', () => setTool(btn.dataset.tool)));

    els.sensitivityRange.addEventListener('input', () => {
      state.sensitivity = Number(els.sensitivityRange.value);
      els.sensitivityValue.textContent = state.sensitivity;
    });
    els.brushSizeRange.addEventListener('input', () => {
      state.brushSize = Number(els.brushSizeRange.value);
      els.brushSizeValue.textContent = `${state.brushSize} px`;
      render();
    });
    els.strengthRange.addEventListener('input', () => {
      state.strength = Number(els.strengthRange.value) / 100;
      els.strengthValue.textContent = `${Math.round(state.strength * 100)}%`;
    });

    els.autoSelectBtn.addEventListener('click', autoSelectTextLike);
    els.selectCursorBtn.addEventListener('click', selectUnderCursor);
    els.expandMaskBtn.addEventListener('click', () => dilateMask(2));
    els.smoothMaskBtn.addEventListener('click', smoothMask);
    els.clearMaskBtn.addEventListener('click', () => clearMask(true));
    els.applyEraseBtn.addEventListener('click', applySmartErase);
    els.undoBtn.addEventListener('click', undo);
    els.redoBtn.addEventListener('click', redo);
    els.fitBtn.addEventListener('click', () => fitImage(true));
    els.actualBtn.addEventListener('click', setActualSize);
    els.savePngBtn.addEventListener('click', () => exportImage('image/png'));
    els.saveJpgBtn.addEventListener('click', () => exportImage('image/jpeg'));
    els.resetBtn.addEventListener('click', resetImage);
    els.copyBtn.addEventListener('click', copyToClipboard);
    els.openFolderHintBtn.addEventListener('click', () => toast('Usa PNG/JPG: el navegador lo guarda en Descargas'));
    els.themeBtn.addEventListener('click', () => {
      document.body.classList.toggle('light');
      els.themeBtn.textContent = document.body.classList.contains('light') ? '☀️' : '🌙';
      localStorage.setItem('revo-theme', document.body.classList.contains('light') ? 'light' : 'dark');
      render();
    });

    els.compareBtn.addEventListener('pointerdown', () => {
      if (!state.hasImage) return;
      state.compareOriginal = true;
      els.compareBtn.textContent = '👁 Viendo original';
      render();
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((name) => {
      els.compareBtn.addEventListener(name, () => {
        state.compareOriginal = false;
        els.compareBtn.textContent = '👁 Original';
        render();
      });
    });

    els.canvas.addEventListener('pointerdown', handlePointerDown);
    els.canvas.addEventListener('pointermove', handlePointerMove);
    els.canvas.addEventListener('pointerup', handlePointerUp);
    els.canvas.addEventListener('pointercancel', handlePointerUp);
    els.canvas.addEventListener('wheel', handleWheel, { passive: false });
    els.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    ['dragenter', 'dragover'].forEach((name) => {
      els.dropZone.addEventListener(name, (e) => {
        e.preventDefault();
        els.dropZone.classList.add('drop-active');
      });
    });
    ['dragleave', 'drop'].forEach((name) => {
      els.dropZone.addEventListener(name, (e) => {
        e.preventDefault();
        els.dropZone.classList.remove('drop-active');
      });
    });
    els.dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      loadFile(file);
    });

    window.addEventListener('resize', () => resizeCanvas());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') state.spaceDown = true;
      if (e.ctrlKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        els.fileInput.click();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        exportImage('image/png');
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 't' && !e.shiftKey) {
        e.preventDefault();
        autoSelectTextLike();
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        selectUnderCursor();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        applySmartErase();
      }
      if (e.key.toLowerCase() === 'v' && state.hasImage) {
        state.compareOriginal = true;
        render();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') state.spaceDown = false;
      if (e.key.toLowerCase() === 'v') {
        state.compareOriginal = false;
        render();
      }
    });
  }

  function boot() {
    const theme = localStorage.getItem('revo-theme');
    if (theme === 'light') {
      document.body.classList.add('light');
      els.themeBtn.textContent = '☀️';
    }
    registerEvents();
    resizeCanvas();
    setTool('mask');
    updateChips();
    setStatus('Listo. Carga una imagen para empezar.');
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('service-worker.js').catch(() => {});
    }
  }

  boot();
})();
