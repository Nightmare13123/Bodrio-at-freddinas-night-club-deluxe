/**
 * Minimal, zero-overwork PNG white-background stripper.
 * Used ONLY on flat white-background sprites (like The Dud and Rin) so they sit
 * transparently in the office/cameras while keeping the original artwork untouched
 * ("que no se note trabajado").
 */
const cleanCutoutCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

export function stripWhiteBackgroundLightly(
  src: string,
  options: { trimDarkFrame?: boolean } = {}
): Promise<string> {
  const cacheKey = `${src}|${options.trimDarkFrame ? 'trim' : 'raw'}`;
  const cached = cleanCutoutCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightCache.get(cacheKey);
  if (pending) return pending;

  const promise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const fullW = img.naturalWidth;
        const fullH = img.naturalHeight;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = fullW;
        srcCanvas.height = fullH;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) {
          resolve(src);
          return;
        }
        srcCtx.drawImage(img, 0, 0);

        let cropLeft = 0;
        let cropRight = fullW - 1;
        let cropTop = 0;
        let cropBottom = fullH - 1;

        if (options.trimDarkFrame) {
          const fullData = srcCtx.getImageData(0, 0, fullW, fullH).data;
          const isDarkPixel = (x: number, y: number) => {
            const p = (y * fullW + x) * 4;
            return fullData[p] < 95 && fullData[p + 1] < 95 && fullData[p + 2] < 95;
          };

          const maxTrimX = Math.floor(fullW * 0.1);
          const maxTrimY = Math.floor(fullH * 0.08);

          // Trim solid dark screenshot edges from each side
          while (cropLeft < maxTrimX) {
            let darkCount = 0;
            for (let y = Math.floor(fullH * 0.15); y < Math.floor(fullH * 0.85); y += 4) {
              if (isDarkPixel(cropLeft, y)) darkCount++;
            }
            const total = Math.ceil((fullH * 0.7) / 4);
            if (darkCount / total > 0.75) cropLeft++;
            else break;
          }
          while (fullW - 1 - cropRight < maxTrimX) {
            let darkCount = 0;
            for (let y = Math.floor(fullH * 0.15); y < Math.floor(fullH * 0.85); y += 4) {
              if (isDarkPixel(cropRight, y)) darkCount++;
            }
            const total = Math.ceil((fullH * 0.7) / 4);
            if (darkCount / total > 0.75) cropRight--;
            else break;
          }
          while (cropTop < maxTrimY) {
            let darkCount = 0;
            for (let x = Math.floor(fullW * 0.15); x < Math.floor(fullW * 0.85); x += 4) {
              if (isDarkPixel(x, cropTop)) darkCount++;
            }
            const total = Math.ceil((fullW * 0.7) / 4);
            if (darkCount / total > 0.75) cropTop++;
            else break;
          }
          while (fullH - 1 - cropBottom < maxTrimY) {
            let darkCount = 0;
            for (let x = Math.floor(fullW * 0.15); x < Math.floor(fullW * 0.85); x += 4) {
              if (isDarkPixel(x, cropBottom)) darkCount++;
            }
            const total = Math.ceil((fullW * 0.7) / 4);
            if (darkCount / total > 0.75) cropBottom--;
            else break;
          }
          // Add 2px safety inset on trimmed sides to eliminate JPEG border ringing
          if (cropLeft > 0) cropLeft = Math.min(fullW - 2, cropLeft + 2);
          if (cropRight < fullW - 1) cropRight = Math.max(cropLeft + 1, cropRight - 2);
          if (cropTop > 0) cropTop = Math.min(fullH - 2, cropTop + 2);
          if (cropBottom < fullH - 1) cropBottom = Math.max(cropTop + 1, cropBottom - 2);
        }

        const w = Math.max(1, cropRight - cropLeft + 1);
        const h = Math.max(1, cropBottom - cropTop + 1);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(srcCanvas, cropLeft, cropTop, w, h, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        // Only remove pure/near-pure outer white background, preserving white eyes/shirt/glasses inside!
        const isOuterWhite = (idx: number) => {
          const p = idx * 4;
          return data[p] >= 232 && data[p + 1] >= 232 && data[p + 2] >= 232;
        };

        const push = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx] || !isOuterWhite(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < w; x++) {
          push(x, 0);
          push(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          push(0, y);
          push(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) push(x - 1, y);
          if (x < w - 1) push(x + 1, y);
          if (y > 0) push(x, y - 1);
          if (y < h - 1) push(x, y + 1);
        }

        ctx.putImageData(imageData, 0, 0);
        const url = canvas.toDataURL('image/png');
        cleanCutoutCache.set(cacheKey, url);
        resolve(url);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  inFlightCache.set(cacheKey, promise);
  return promise;
}
