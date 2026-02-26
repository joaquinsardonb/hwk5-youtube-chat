import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function MetricVsTimeChart({ data, metric, onEnlarge }) {
  const [lightbox, setLightbox] = useState(false);

  if (!data?.length) return null;

  const handleDownload = (e) => {
    e.stopPropagation();
    const csv = [
      ['date', metric].join(','),
      ...data.map((d) => [d.date, d.value].join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `metric_vs_time_${metric}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const chart = (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }}
          axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={55}
        />
        <Tooltip
          contentStyle={{
            background: 'rgba(15,15,35,0.95)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 8,
            color: '#e2e8f0',
          }}
          formatter={(value) => [value?.toLocaleString?.() ?? value, metric]}
        />
        <Line
          type="monotone"
          dataKey="value"
          name={metric}
          stroke="#818cf8"
          strokeWidth={2}
          dot={{ fill: '#818cf8', r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );

  return (
    <div className="metric-vs-time-wrap">
      <p className="metric-vs-time-label">{metric} vs time</p>
      <div
        className="metric-vs-time-chart"
        role="button"
        tabIndex={0}
        onClick={() => (onEnlarge ? onEnlarge() : setLightbox(true))}
        onKeyDown={(e) => e.key === 'Enter' && (onEnlarge ? onEnlarge() : setLightbox(true))}
      >
        {chart}
      </div>
      <div className="metric-vs-time-actions">
        <button type="button" onClick={handleDownload}>
          Download CSV
        </button>
        {!onEnlarge && (
          <button type="button" onClick={() => setLightbox(true)}>
            Enlarge
          </button>
        )}
      </div>
      {lightbox && (
        <div
          className="metric-vs-time-lightbox"
          onClick={() => setLightbox(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="metric-vs-time-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <div className="metric-vs-time-lightbox-chart">{chart}</div>
            <button type="button" onClick={handleDownload}>
              Download CSV
            </button>
            <button type="button" onClick={() => setLightbox(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
