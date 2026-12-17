export { computeColorSimilarity } from '../../shared/colorMath';

/**
 * Extracts the average color from the central 40% region of an image file
 * using an offscreen HTML5 Canvas, returning a #RRGGBB hex string.
 */
export function extractDominantCenterHex(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        // Sample center 40% box (approx 29..67)
        const start = Math.floor(size * 0.3);
        const span = Math.floor(size * 0.4);
        const data = ctx.getImageData(start, start, span, span).data;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          rSum += data[i];
          gSum += data[i + 1];
          bSum += data[i + 2];
          count += 1;
        }
        const r = Math.round(rSum / count)
          .toString(16)
          .padStart(2, '0');
        const g = Math.round(gSum / count)
          .toString(16)
          .padStart(2, '0');
        const b = Math.round(bSum / count)
          .toString(16)
          .padStart(2, '0');
        URL.revokeObjectURL(url);
        resolve(`#${r}${g}${b}`.toUpperCase());
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}
