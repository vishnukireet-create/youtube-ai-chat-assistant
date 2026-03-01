import type { YouTubeVideo } from '../../types';

interface ComputeStatsJsonProps {
  payload: { data: YouTubeVideo[]; fields?: string[] };
}

function isNumeric(val: unknown): val is number {
  return typeof val === 'number' && !Number.isNaN(val);
}

function stats(arr: number[]) {
  if (arr.length === 0) return { mean: 0, median: 0, std: 0, min: 0, max: 0 };
  const sorted = [...arr].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / sorted.length;
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const variance = sorted.reduce((acc, x) => acc + (x - mean) ** 2, 0) / sorted.length;
  const std = Math.sqrt(variance);
  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 0;
  return { mean, median, std, min, max };
}

export default function ComputeStatsJson({ payload }: ComputeStatsJsonProps) {
  const { data, fields: requestedFields } = payload;
  const numericKeys = new Set<string>();
  for (const row of data) {
    for (const key of Object.keys(row)) {
      const val = row[key];
      if (isNumeric(val)) numericKeys.add(key);
    }
  }
  const fields = requestedFields?.length
    ? requestedFields.filter((f) => numericKeys.has(f))
    : Array.from(numericKeys);

  const result: Record<string, { mean: number; median: number; std: number; min: number; max: number }> = {};
  for (const field of fields) {
    const values = data
      .map((v) => v[field])
      .filter((v): v is number => isNumeric(v));
    result[field] = stats(values);
  }

  return (
    <div
      style={{
        border: '1px solid #333',
        borderRadius: 8,
        padding: 16,
        background: '#252525',
        overflow: 'auto',
      }}
    >
      <div style={{ fontSize: 14, color: '#aaa', marginBottom: 8 }}>Statistics</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #444' }}>
            <th style={{ textAlign: 'left', padding: '6px 8px', color: '#888' }}>Field</th>
            <th style={{ textAlign: 'right', padding: '6px 8px', color: '#888' }}>Mean</th>
            <th style={{ textAlign: 'right', padding: '6px 8px', color: '#888' }}>Median</th>
            <th style={{ textAlign: 'right', padding: '6px 8px', color: '#888' }}>Std</th>
            <th style={{ textAlign: 'right', padding: '6px 8px', color: '#888' }}>Min</th>
            <th style={{ textAlign: 'right', padding: '6px 8px', color: '#888' }}>Max</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(result).map(([field, s]) => (
            <tr key={field} style={{ borderBottom: '1px solid #333' }}>
              <td style={{ padding: '6px 8px' }}>{field}</td>
              <td style={{ textAlign: 'right', padding: '6px 8px' }}>{s.mean.toFixed(2)}</td>
              <td style={{ textAlign: 'right', padding: '6px 8px' }}>{s.median.toFixed(2)}</td>
              <td style={{ textAlign: 'right', padding: '6px 8px' }}>{s.std.toFixed(2)}</td>
              <td style={{ textAlign: 'right', padding: '6px 8px' }}>{s.min.toFixed(2)}</td>
              <td style={{ textAlign: 'right', padding: '6px 8px' }}>{s.max.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
