// src/components/ui/SparklineChart.tsx
import React, { useMemo, useRef, useState } from 'react';
import { formatMoney, moneyFromDollars } from '../../core/bigMoney';
import { useGameStore } from '../../store/gameStore';

interface SparklineChartProps {
  data: number[];
  minBound?: number;
  maxBound?: number;
  avgBuyPrice?: number;
  interactive?: boolean;
  height?: number;
  className?: string;
}

export const SparklineChart: React.FC<SparklineChartProps> = ({
  data,
  minBound,
  maxBound,
  avgBuyPrice,
  interactive = false,
  height = 44,
  className = '',
}) => {
  const lang = useGameStore((s) => s.settings.language);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = data.length >= 2 ? data : [data[0] ?? 1, data[0] ?? 1];
  const isUp = points[points.length - 1] >= points[0];
  const strokeColor = isUp ? '#10b981' : '#f43f5e';
  const fillId = useMemo(
    () => `grad-${Math.random().toString(36).slice(2, 9)}`,
    []
  );

  const width = 320;
  const padY = interactive ? 14 : 4;
  const minVal = Math.min(...points, ...(minBound !== undefined && interactive ? [minBound] : []));
  const maxVal = Math.max(...points, ...(maxBound !== undefined && interactive ? [maxBound] : []));
  const span = Math.max(1e-9, maxVal - minVal);

  const toX = (idx: number) => (idx / (points.length - 1)) * width;
  const toY = (val: number) =>
    padY + (1 - (val - minVal) / span) * (height - padY * 2);

  const pathD = points
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`;

  const updatePointer = (clientX: number) => {
    if (!interactive || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (points.length - 1));
    setHoverIdx(idx);
  };

  const activeIdx = hoverIdx !== null ? hoverIdx : points.length - 1;
  const activeVal = points[activeIdx];
  const activeX = toX(activeIdx);
  const activeY = toY(activeVal);

  const avgY =
    interactive && avgBuyPrice && avgBuyPrice > 0
      ? Math.max(padY, Math.min(height - padY, toY(avgBuyPrice)))
      : null;

  return (
    <div className={`w-full select-none ${className}`}>
      {interactive && (
        <div className="flex items-center justify-between text-[11px] mb-1.5 text-slate-500 dark:text-slate-400">
          <span>
            {hoverIdx !== null
              ? lang === 'ru'
                ? `Точка #${hoverIdx + 1}`
                : `Point #${hoverIdx + 1}`
              : lang === 'ru'
                ? 'Коснитесь графика для осмотра'
                : 'Touch chart to inspect'}
          </span>
          <span className="font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(moneyFromDollars(activeVal), { lang, compact: false, decimals: 2 })}
          </span>
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className={`w-full overflow-visible ${interactive ? 'touch-none cursor-crosshair' : ''}`}
        style={{ height }}
        onPointerDown={(e) => updatePointer(e.clientX)}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') updatePointer(e.clientX);
        }}
        onPointerUp={() => setHoverIdx(null)}
        onPointerLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {interactive && minBound !== undefined && maxBound !== undefined && (
          <>
            <line
              x1={0}
              x2={width}
              y1={toY(maxBound)}
              y2={toY(maxBound)}
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeDasharray="3 3"
            />
            <line
              x1={0}
              x2={width}
              y1={toY(minBound)}
              y2={toY(minBound)}
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeDasharray="3 3"
            />
          </>
        )}

        {avgY !== null && (
          <line
            x1={0}
            x2={width}
            y1={avgY}
            y2={avgY}
            stroke="#f59e0b"
            strokeWidth={1.25}
            strokeDasharray="4 3"
          />
        )}

        <path d={areaD} fill={`url(#${fillId})`} />
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={interactive ? 2.2 : 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {interactive && (
          <>
            {hoverIdx !== null && (
              <line
                x1={activeX}
                x2={activeX}
                y1={0}
                y2={height}
                stroke={strokeColor}
                strokeOpacity={0.35}
                strokeWidth={1}
              />
            )}
            <circle cx={activeX} cy={activeY} r={4} fill={strokeColor} />
            <circle cx={activeX} cy={activeY} r={7} fill={strokeColor} fillOpacity={0.22} />
          </>
        )}
      </svg>

      {interactive && minBound !== undefined && maxBound !== undefined && (
        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 tabular-nums">
          <span>
            Min: {formatMoney(moneyFromDollars(minBound), { lang, compact: true, decimals: 2 })}
          </span>
          {avgBuyPrice && avgBuyPrice > 0 ? (
            <span className="text-amber-500">
              {lang === 'ru' ? 'Ср. вход:' : 'Avg:'}{' '}
              {formatMoney(moneyFromDollars(avgBuyPrice), { lang, compact: true, decimals: 2 })}
            </span>
          ) : null}
          <span>
            Max: {formatMoney(moneyFromDollars(maxBound), { lang, compact: true, decimals: 2 })}
          </span>
        </div>
      )}
    </div>
  );
};
