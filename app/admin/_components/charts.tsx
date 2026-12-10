import { fmtInt } from "./format";

/** Gráficos em SVG renderizados no servidor: sem JavaScript no navegador. */

export function Sparkline({ values }: { values: number[] }) {
  const width = 100;
  const height = 30;
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const path = values
    .map((value, index) => `${index ? "L" : "M"}${(index * step).toFixed(1)} ${(height - 2 - (value / max) * (height - 4)).toFixed(1)}`)
    .join("");
  return (
    <svg className="admin-spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={path} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export interface ChartSeries {
  name: string;
  values: Array<number | null>;
  dashed?: boolean;
}

export function AreaChart({
  series,
  labels,
  label,
  format = fmtInt,
  threshold,
}: {
  series: ChartSeries[];
  labels: string[];
  label: string;
  format?: (value: number) => string;
  threshold?: number;
}) {
  const width = 640;
  const height = 210;
  const left = 46;
  const right = 10;
  const top = 12;
  const bottom = 26;
  const all = series.flatMap((item) => item.values).filter((value): value is number => value !== null);
  const max = Math.max(...all, threshold ?? 0, 1) * 1.1;
  const count = Math.max(labels.length - 1, 1);
  const x = (index: number) => left + (index * (width - left - right)) / count;
  const y = (value: number) => height - bottom - (value / max) * (height - top - bottom);
  const labelEvery = Math.ceil(labels.length / 6);

  function linePath(values: Array<number | null>): string {
    let path = "";
    let pen = false;
    values.forEach((value, index) => {
      if (value === null) {
        pen = false;
        return;
      }
      path += `${pen ? "L" : "M"}${x(index).toFixed(1)} ${y(value).toFixed(1)}`;
      pen = true;
    });
    return path;
  }

  const first = series[0];
  const areaPath =
    first && first.values.every((value) => value !== null)
      ? `${linePath(first.values)}L${x(first.values.length - 1).toFixed(1)} ${height - bottom}L${x(0).toFixed(1)} ${height - bottom}Z`
      : null;

  return (
    <div>
      <svg className="admin-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        {[0, 1, 2, 3, 4].map((tick) => {
          const value = (max * tick) / 4;
          return (
            <g key={tick}>
              <line className="admin-grid" x1={left} x2={width - right} y1={y(value)} y2={y(value)} />
              <text className="admin-axis" x={left - 6} y={y(value) + 3} textAnchor="end">
                {format(value)}
              </text>
            </g>
          );
        })}
        {threshold !== undefined && (
          <line className="admin-threshold" x1={left} x2={width - right} y1={y(threshold)} y2={y(threshold)} />
        )}
        {labels.map((text, index) =>
          index % labelEvery === 0 ? (
            <text key={index} className="admin-axis" x={x(index)} y={height - 8} textAnchor="middle">
              {text}
            </text>
          ) : null,
        )}
        {areaPath && <path className="admin-area" d={areaPath} />}
        {series.map((item) => (
          <path
            key={item.name}
            className={item.dashed ? "admin-line admin-line-dashed" : "admin-line"}
            d={linePath(item.values)}
            fill="none"
          />
        ))}
      </svg>
      <div className="admin-legend">
        {series.map((item) => (
          <span key={item.name}>
            <i className={item.dashed ? "admin-swatch admin-swatch-dashed" : "admin-swatch"} aria-hidden="true" />
            {item.name}
          </span>
        ))}
        {threshold !== undefined && (
          <span>
            <i className="admin-swatch admin-swatch-threshold" aria-hidden="true" />
            Limite bom
          </span>
        )}
      </div>
    </div>
  );
}

export type BarTone = "primary" | "good" | "warn" | "bad";

export function BarRow({
  label,
  value,
  max,
  text,
  tone = "primary",
}: {
  label: string;
  value: number;
  max: number;
  text: string;
  tone?: BarTone;
}) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="admin-bar-row">
      <span>{label}</span>
      <div className="admin-track" role="presentation">
        <i className={`admin-fill admin-fill-${tone}`} style={{ width: `${percent}%` }} />
      </div>
      <b>{text}</b>
    </div>
  );
}

export function StackBar({
  parts,
  percentValues = false,
}: {
  parts: Array<{ label: string; value: number; tone: BarTone }>;
  /** true quando os valores já são porcentagens (não repete o "%" ao lado do número) */
  percentValues?: boolean;
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <div>
      <div className="admin-track admin-track-tall" role="presentation">
        {parts.map((part) =>
          part.value > 0 ? (
            <i key={part.label} className={`admin-fill admin-fill-${part.tone}`} style={{ width: `${(part.value / total) * 100}%` }} />
          ) : null,
        )}
      </div>
      <div className="admin-legend">
        {parts.map((part) => (
          <span key={part.label}>
            <i className={`admin-swatch admin-fill-${part.tone}`} aria-hidden="true" />
            {part.label}: {fmtInt(part.value)}
            {percentValues ? "%" : total > 0 ? ` (${Math.round((part.value / total) * 100)}%)` : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
