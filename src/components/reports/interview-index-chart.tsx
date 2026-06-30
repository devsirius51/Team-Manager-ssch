"use client";

import type { InterviewIndexBucket } from "@/types/reports";
import { useCallback, useRef, useState } from "react";

interface InterviewIndexChartProps {
  data: InterviewIndexBucket[];
  granularity: "hour" | "day" | "week" | "month";
}

const W = 900;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 32, left: 40 };

function granularityLabel(g: InterviewIndexChartProps["granularity"]) {
  switch (g) {
    case "hour":
      return "Hourly";
    case "day":
      return "Daily";
    case "week":
      return "Weekly";
    case "month":
      return "Monthly";
  }
}

function niceYMax(value: number): number {
  if (value <= 0) return 1;
  const padded = value * 1.2;
  if (padded <= 1) return 1;
  if (padded <= 2) return 2;
  if (padded <= 5) return 5;
  if (padded <= 10) return 10;
  return Math.ceil(padded / 5) * 5;
}

function scaleY(value: number, max: number, innerH: number): number {
  if (max <= 0) return PAD.top + innerH;
  return PAD.top + innerH - (value / max) * innerH;
}

function buildLinePath(
  values: number[],
  max: number,
  innerH: number,
  stepX: number,
): string {
  if (values.length === 0) return "";
  return values
    .map((v, i) => {
      const x = PAD.left + i * stepX;
      const y = scaleY(v, max, innerH);
      return `${i === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
}

function buildAreaPath(
  values: number[],
  max: number,
  innerH: number,
  stepX: number,
): string {
  if (values.length === 0) return "";
  const line = buildLinePath(values, max, innerH, stepX);
  const lastX = PAD.left + (values.length - 1) * stepX;
  const baseY = PAD.top + innerH;
  return `${line} L ${lastX} ${baseY} L ${PAD.left} ${baseY} Z`;
}

export function InterviewIndexChart({ data, granularity }: InterviewIndexChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipLeft, setTooltipLeft] = useState(0);

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;

  const values = data.map((d) => d.index);
  const maxIndex = niceYMax(Math.max(...values, 0));
  const hasAnyData = data.some((d) => d.applications > 0 || d.interviews > 0);

  const yTicks = 3;
  const bucketX = (index: number) => PAD.left + index * stepX;

  const handlePointerMove = useCallback(
    (clientX: number) => {
      const svg = svgRef.current;
      if (!svg || data.length === 0) return;

      const rect = svg.getBoundingClientRect();
      const scaleX = W / rect.width;
      const x = (clientX - rect.left) * scaleX;

      if (x < PAD.left || x > W - PAD.right) {
        setHoveredIndex(null);
        return;
      }

      const relX = x - PAD.left;
      const idx = data.length === 1 ? 0 : Math.round(relX / (stepX || 1));
      const clamped = Math.max(0, Math.min(data.length - 1, idx));
      setHoveredIndex(clamped);
      setTooltipLeft(bucketX(clamped) / W);
    },
    [data.length, stepX],
  );

  const hoveredBucket = hoveredIndex !== null ? data[hoveredIndex] : null;

  if (!hasAnyData) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-muted/40">
        <p className="text-sm text-content-muted">
          No activity in this period to chart.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-content-subtle">
          {granularityLabel(granularity)} trend
        </span>
        <span className="text-xs text-content-muted">Index %</span>
      </div>

      <div className="relative rounded-lg border border-border-muted bg-surface-muted/20 p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-[220px] w-full cursor-crosshair"
          role="img"
          aria-label="Interview index over time"
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id="index-area-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <rect
            x={PAD.left}
            y={PAD.top}
            width={innerW}
            height={innerH}
            fill="var(--surface-elevated)"
            stroke="var(--border-muted)"
            strokeWidth={1}
            rx={4}
          />

          {Array.from({ length: yTicks + 1 }, (_, i) => {
            const t = i / yTicks;
            const y = PAD.top + innerH * t;
            const val = Math.round(maxIndex * (1 - t) * 10) / 10;
            return (
              <g key={`y-${i}`}>
                {i > 0 && (
                  <line
                    x1={PAD.left + 1}
                    x2={W - PAD.right - 1}
                    y1={y}
                    y2={y}
                    stroke="var(--border-muted)"
                    strokeWidth={1}
                  />
                )}
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-content-subtle text-[10px]"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          <path
            d={buildAreaPath(values, maxIndex, innerH, stepX)}
            fill="url(#index-area-fill)"
            stroke="none"
          />

          <path
            d={buildLinePath(values, maxIndex, innerH, stepX)}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {hoveredIndex !== null && (
            <>
              <line
                x1={bucketX(hoveredIndex)}
                x2={bucketX(hoveredIndex)}
                y1={PAD.top}
                y2={PAD.top + innerH}
                stroke="var(--content-muted)"
                strokeWidth={1}
                strokeDasharray="3 3"
                opacity={0.6}
              />
              <circle
                cx={bucketX(hoveredIndex)}
                cy={scaleY(values[hoveredIndex], maxIndex, innerH)}
                r={4}
                fill="var(--surface-elevated)"
                stroke="var(--primary)"
                strokeWidth={2}
              />
            </>
          )}

          <rect
            x={PAD.left}
            y={PAD.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            pointerEvents="all"
          />

          {data.map((bucket, i) => (
            <text
              key={bucket.key}
              x={bucketX(i)}
              y={H - 10}
              textAnchor="middle"
              className="fill-content-muted text-[10px] pointer-events-none"
            >
              {bucket.label}
            </text>
          ))}
        </svg>

        {hoveredBucket && hoveredIndex !== null && (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-[168px] -translate-x-1/2 rounded-md border border-border bg-surface-elevated px-2.5 py-2 shadow-md"
            style={{ left: `${tooltipLeft * 100}%` }}
          >
            <p className="mb-1.5 text-[11px] font-medium text-content">
              {hoveredBucket.dateLabel}
            </p>
            <div className="space-y-0.5 text-[11px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-content-muted">Apps</span>
                <span className="tabular-nums text-content">
                  {hoveredBucket.applications}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-content-muted">Interviews</span>
                <span className="tabular-nums text-content">
                  {hoveredBucket.interviews}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border-muted pt-1">
                <span className="text-content-muted">Index</span>
                <span className="font-semibold tabular-nums text-content">
                  {hoveredBucket.index}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
