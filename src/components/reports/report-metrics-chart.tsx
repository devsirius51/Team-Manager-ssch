"use client";

import type { BidderReportChartBucket } from "@/types/reports";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useCallback, useRef, useState } from "react";

interface ReportMetricsChartProps {
  data: BidderReportChartBucket[];
  granularity: "hour" | "day" | "week" | "month";
}

const SERIES = [
  { key: "appliedJobs" as const, label: "Applied", stroke: "#3b82f6", axis: "left" as const },
  {
    key: "interviewsScheduled" as const,
    label: "Interviews",
    stroke: "#f59e0b",
    axis: "right" as const,
  },
  { key: "offeredJobs" as const, label: "Offered", stroke: "#10b981", axis: "right" as const },
];

const W = 760;
const H = 280;
const PAD = { top: 20, right: 52, bottom: 36, left: 48 };

function granularityLabel(g: ReportMetricsChartProps["granularity"]) {
  switch (g) {
    case "hour":
      return "Hourly trend";
    case "day":
      return "Daily trend";
    case "week":
      return "Weekly trend";
    case "month":
      return "Monthly trend";
  }
}

function scaleY(value: number, max: number, innerH: number): number {
  if (max <= 0) return PAD.top + innerH;
  return PAD.top + innerH - (value / max) * innerH;
}

function buildPath(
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

export function ReportMetricsChart({ data, granularity }: ReportMetricsChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipLeft, setTooltipLeft] = useState(0);

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;

  const maxApplied = Math.max(1, ...data.map((d) => d.appliedJobs));
  const maxRight = Math.max(
    1,
    ...data.map((d) => Math.max(d.interviewsScheduled, d.offeredJobs)),
  );

  const hasAnyData = data.some(
    (d) => d.appliedJobs + d.interviewsScheduled + d.offeredJobs > 0,
  );

  const leftTicks = 4;
  const rightTicks = 4;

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
      const idx =
        data.length === 1 ? 0 : Math.round(relX / (stepX || 1));
      const clamped = Math.max(0, Math.min(data.length - 1, idx));
      setHoveredIndex(clamped);
      setTooltipLeft(((bucketX(clamped) / W) * rect.width + rect.left - rect.left) / rect.width);
    },
    [data.length, stepX],
  );

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    handlePointerMove(e.clientX);
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  const hoveredBucket = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <Card className="mb-8">
      <CardHeader>
        <h3 className="font-semibold text-content">Activity over time</h3>
        <p className="text-sm text-content-muted">{granularityLabel(granularity)}</p>
        <div className="mt-3 flex flex-wrap gap-5">
          {SERIES.map((s) => (
            <div key={s.key} className="flex items-center gap-2 text-xs text-content-muted">
              <span
                className="inline-block h-0.5 w-5 rounded-full"
                style={{ backgroundColor: s.stroke }}
              />
              {s.label}
              {s.axis === "right" && (
                <span className="text-content-subtle">(right axis)</span>
              )}
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {!hasAnyData ? (
          <p className="py-12 text-center text-sm text-content-muted">
            No activity in this period to chart.
          </p>
        ) : (
          <div className="relative overflow-x-auto">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="min-w-[640px] w-full cursor-crosshair"
              role="img"
              aria-label="Applied, interviews, and offered jobs over time"
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              {Array.from({ length: leftTicks + 1 }, (_, i) => {
                const t = i / leftTicks;
                const y = PAD.top + innerH * t;
                const val = Math.round(maxApplied * (1 - t));
                return (
                  <g key={`lg-${i}`}>
                    <line
                      x1={PAD.left}
                      x2={W - PAD.right}
                      y1={y}
                      y2={y}
                      stroke="var(--border)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={PAD.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-content-subtle text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {Array.from({ length: rightTicks + 1 }, (_, i) => {
                const t = i / rightTicks;
                const y = PAD.top + innerH * t;
                const val = Math.round(maxRight * (1 - t));
                return (
                  <text
                    key={`rg-${i}`}
                    x={W - PAD.right + 8}
                    y={y + 4}
                    textAnchor="start"
                    className="fill-content-subtle text-[10px]"
                  >
                    {val}
                  </text>
                );
              })}

              {SERIES.map((s) => {
                const values = data.map((d) => d[s.key]);
                const max = s.axis === "left" ? maxApplied : maxRight;
                const path = buildPath(values, max, innerH, stepX);
                return (
                  <g key={s.key}>
                    <path
                      d={path}
                      fill="none"
                      stroke={s.stroke}
                      strokeWidth={2.5}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {values.map((v, i) => (
                      <circle
                        key={`${s.key}-${i}`}
                        cx={bucketX(i)}
                        cy={scaleY(v, max, innerH)}
                        r={hoveredIndex === i ? 5 : 3.5}
                        fill={s.stroke}
                        className="transition-[r]"
                      />
                    ))}
                  </g>
                );
              })}

              {hoveredIndex !== null && (
                <line
                  x1={bucketX(hoveredIndex)}
                  x2={bucketX(hoveredIndex)}
                  y1={PAD.top}
                  y2={PAD.top + innerH}
                  stroke="var(--content-muted)"
                  strokeWidth={1}
                  strokeDasharray="4 3"
                  opacity={0.7}
                />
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
                className="pointer-events-none absolute top-2 z-10 min-w-[180px] -translate-x-1/2 rounded-lg border border-border bg-surface-elevated px-3 py-2.5 shadow-lg"
                style={{ left: `${tooltipLeft * 100}%` }}
              >
                <p className="mb-2 text-xs font-semibold text-content">
                  {hoveredBucket.dateLabel}
                </p>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-6">
                    <span className="flex items-center gap-1.5 text-content-muted">
                      <span
                        className="inline-block h-0.5 w-3 rounded-full"
                        style={{ backgroundColor: SERIES[0].stroke }}
                      />
                      Applied
                    </span>
                    <span className="font-medium tabular-nums text-content">
                      {hoveredBucket.appliedJobs}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <span className="flex items-center gap-1.5 text-content-muted">
                      <span
                        className="inline-block h-0.5 w-3 rounded-full"
                        style={{ backgroundColor: SERIES[1].stroke }}
                      />
                      Scheduled
                    </span>
                    <span className="font-medium tabular-nums text-content">
                      {hoveredBucket.interviewsScheduled}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <span className="flex items-center gap-1.5 text-content-muted">
                      <span
                        className="inline-block h-0.5 w-3 rounded-full"
                        style={{ backgroundColor: SERIES[2].stroke }}
                      />
                      Offered
                    </span>
                    <span className="font-medium tabular-nums text-content">
                      {hoveredBucket.offeredJobs}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
