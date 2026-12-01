export interface CapacityInput {
  writesPerDay: number;
  readWriteRatio: number;
  bytesPerRecord: number;
  retentionYears: number;
  peakFactor: number;
}

const SECONDS_PER_DAY = 86_400;

export function capacity(a: CapacityInput) {
  const writeQps = a.writesPerDay / SECONDS_PER_DAY;
  const readQps = writeQps * a.readWriteRatio;
  const records = a.writesPerDay * 365 * a.retentionYears;
  return {
    writeQps,
    writeQpsPeak: writeQps * a.peakFactor,
    readQps,
    readQpsPeak: readQps * a.peakFactor,
    records,
    bytes: records * a.bytesPerRecord,
  };
}

export function formatCount(n: number): string {
  if (!Number.isFinite(n)) return '–';
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k'],
  ];
  for (const [v, u] of units) if (n >= v) return `${(n / v).toFixed(n / v >= 100 ? 0 : 1)}${u}`;
  return n >= 10 ? n.toFixed(0) : n.toFixed(1);
}

export function formatBytes(n: number): string {
  if (!Number.isFinite(n)) return '–';
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
  let i = 0;
  while (n >= 1000 && i < units.length - 1) {
    n /= 1000;
    i++;
  }
  return `${n.toFixed(n >= 100 ? 0 : 1)} ${units[i]}`;
}
