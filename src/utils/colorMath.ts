export { computeColorSimilarity } from '../../shared/colorMath';

/**
 * 이미지 정중앙 40% 영역에서 최빈 색군(16단계 RGB 양자화 버킷 중
 * 가장 픽셀 수가 많은 그룹의 평균색)을 추출해 #RRGGBB로 반환합니다.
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
        // 정중앙 40% 영역 샘플링 (약 29..67)
        const start = Math.floor(size * 0.3);
        const span = Math.floor(size * 0.4);
        const data = ctx.getImageData(start, start, span, span).data;

        const buckets = new Map<
          number,
          { count: number; rSum: number; gSum: number; bSum: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // RGB 각 채널을 16단계 버킷으로 묶어 최빈 색군 탐색
          const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          const bucket = buckets.get(key);
          if (bucket) {
            bucket.count += 1;
            bucket.rSum += r;
            bucket.gSum += g;
            bucket.bSum += b;
          } else {
            buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
          }
        }

        let dominant: { count: number; rSum: number; gSum: number; bSum: number } | null =
          null;
        for (const bucket of buckets.values()) {
          if (!dominant || bucket.count > dominant.count) {
            dominant = bucket;
          }
        }

        if (!dominant) {
          URL.revokeObjectURL(url);
          resolve('#808080');
          return;
        }

        const r = Math.round(dominant.rSum / dominant.count)
          .toString(16)
          .padStart(2, '0');
        const g = Math.round(dominant.gSum / dominant.count)
          .toString(16)
          .padStart(2, '0');
        const b = Math.round(dominant.bSum / dominant.count)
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
