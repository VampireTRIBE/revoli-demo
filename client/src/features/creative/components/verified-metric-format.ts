/** Keep formatted workbook values intact; only compare compatible observations. */
export const supplied = (value: unknown): value is number | string =>
  (typeof value === 'number' && Number.isFinite(value)) ||
  (typeof value === 'string' && value.trim() !== '' && !/^(?:n\/?a|not supplied|not available|pending|-)$/i.test(value.trim()));

export function numeric(value: unknown): number | null {
  if (!supplied(value)) return null;
  if (typeof value === 'number') return value;
  const text = value.trim();
  return /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/.test(text)
    ? Number(text.replace(/[, %]/g, '')) : null;
}

export const format = (value: unknown): string => !supplied(value) ? 'n/a' :
  typeof value === 'number' ? value.toLocaleString('en-US') : value.trim();

/** Split only an explicitly labelled and reconciled publishing tuple. */
export function publishingBreakdown(metric: string, value: unknown): { total: number; parts: Array<{label: string; count: number}> } | null {
  if (typeof value !== 'string') return null;
  const fields = /^Published\s*\(([^)]+)\)$/i.exec(metric.trim());
  const counts = /^(\d[\d,]*)\s*\((\d[\d,]*(?:\s*\/\s*\d[\d,]*)+)\)$/.exec(value.trim());
  if (!fields?.[1] || !counts?.[1] || !counts[2]) return null;
  const labels = fields[1].split('/').map(label => label.trim());
  const numbers = counts[2].split('/').map(count => numeric(count));
  const total = numeric(counts[1]);
  if (total === null || labels.length !== numbers.length || numbers.some(n => n === null) || numbers.reduce<number>((sum,n)=>sum+(n??0),0)!==total) return null;
  return {total, parts: labels.map((label,index)=>({label,count:numbers[index]??0}))};
}

export const metricNumber = (metric: string, value: unknown): number | null =>
  publishingBreakdown(metric,value)?.total ?? numeric(value);
