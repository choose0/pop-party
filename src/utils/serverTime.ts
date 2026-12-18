// 서버와 클라이언트의 시계 차이를 보정하기 위한 오프셋(ms)
let serverOffsetMs = 0;

export function updateServerOffset(serverNow?: number) {
  if (typeof serverNow !== 'number' || !Number.isFinite(serverNow)) return;
  serverOffsetMs = serverNow - Date.now();
}

export function getServerNow(): number {
  return Date.now() + serverOffsetMs;
}
