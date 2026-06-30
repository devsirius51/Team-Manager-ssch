"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, ImageIcon, Minus, Plus, RotateCcw, X } from "lucide-react";
import { applicationCaptureFileUrl } from "@/lib/api/application-captures";
import { labelCapturesInOrder } from "@/lib/application-captures/labels";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import type { ApplicationCaptureListItem } from "@/types/application-captures";
import { cn } from "@/lib/utils";

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export interface JobCapturesGalleryModalProps {
  captures: ApplicationCaptureListItem[];
  initialCaptureId?: string;
  onClose: () => void;
}

export function JobCapturesGalleryModal({
  captures,
  initialCaptureId,
  onClose,
}: JobCapturesGalleryModalProps) {
  const chronological = useMemo(
    () => [...captures].sort((a, b) => a.capturedAt.localeCompare(b.capturedAt)),
    [captures],
  );

  const labels = useMemo(() => labelCapturesInOrder(chronological), [chronological]);

  const [activeId, setActiveId] = useState(
    () =>
      initialCaptureId ??
      chronological[chronological.length - 1]?.id ??
      captures[0]?.id ??
      "",
  );

  const activeIndex = chronological.findIndex((capture) => capture.id === activeId);
  const capture =
    activeIndex >= 0 ? chronological[activeIndex] : chronological[0] ?? null;

  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [baseSize, setBaseSize] = useState<{ w: number; h: number } | null>(null);

  const imageUrl = capture ? applicationCaptureFileUrl(capture.id) : "";

  const clampZoom = useCallback((value: number) => {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((current) => clampZoom(Number((current + ZOOM_STEP).toFixed(2))));
  }, [clampZoom]);

  const zoomOut = useCallback(() => {
    setZoom((current) => clampZoom(Number((current - ZOOM_STEP).toFixed(2))));
  }, [clampZoom]);

  const resetZoom = useCallback(() => {
    setZoom(1);
  }, []);

  const goPrev = useCallback(() => {
    if (activeIndex > 0) {
      setActiveId(chronological[activeIndex - 1].id);
    }
  }, [activeIndex, chronological]);

  const goNext = useCallback(() => {
    if (activeIndex >= 0 && activeIndex < chronological.length - 1) {
      setActiveId(chronological[activeIndex + 1].id);
    }
  }, [activeIndex, chronological]);

  const handleImageLoad = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    const viewportWidth = viewportRef.current?.clientWidth ?? 1200;
    const fitScale = Math.min(1, viewportWidth / img.naturalWidth);
    setBaseSize({
      w: img.naturalWidth * fitScale,
      h: img.naturalHeight * fitScale,
    });
    setZoom(1);
  }, []);

  useEffect(() => {
    setBaseSize(null);
    setZoom(1);
  }, [capture?.id, imageUrl]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
      if (event.key === "+" || event.key === "=") zoomIn();
      if (event.key === "-") zoomOut();
      if (event.key === "0") resetZoom();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose, goPrev, goNext, zoomIn, zoomOut, resetZoom]);

  if (!capture) return null;

  const headerTitle = `${capture.jobTitle} · ${capture.company}`;
  const headerMeta = [
    capture.profileName,
    capture.bidderName,
    `${chronological.length} screenshot${chronological.length === 1 ? "" : "s"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        aria-label="Close preview"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 flex h-[92vh] w-[min(96vw,1400px)] flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-xl"
      >
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-semibold text-content">{headerTitle}</h2>
            <p className="mt-1 text-sm text-content-muted">{headerMeta}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {chronological.length > 1 ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={goPrev}
                  disabled={activeIndex <= 0}
                  aria-label="Previous screenshot"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="min-w-16 text-center text-sm tabular-nums text-content-muted">
                  {activeIndex + 1} / {chronological.length}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={goNext}
                  disabled={activeIndex >= chronological.length - 1}
                  aria-label="Next screenshot"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </>
            ) : null}
            <Button type="button" variant="ghost" size="sm" onClick={zoomOut} aria-label="Zoom out">
              <Minus className="h-4 w-4" />
            </Button>
            <span className="min-w-14 text-center text-sm tabular-nums text-content-muted">
              {Math.round(zoom * 100)}%
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={zoomIn} aria-label="Zoom in">
              <Plus className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={resetZoom} aria-label="Reset zoom">
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="Close">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {chronological.length > 1 ? (
            <aside className="shrink-0 overflow-y-auto border-b border-border sm:w-56 sm:border-b-0 sm:border-r">
              <ul className="divide-y divide-border p-2">
                {chronological.map((item, index) => {
                  const isActive = item.id === capture.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        className={cn(
                          "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                          isActive
                            ? "bg-primary-muted text-primary"
                            : "text-content-secondary hover:bg-surface-muted",
                        )}
                      >
                        <span className="font-medium">
                          {labels.get(item.id) ?? `Screenshot ${index + 1}`}
                        </span>
                        <span className="mt-0.5 block text-xs text-content-muted">
                          {formatDateTime(item.capturedAt)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>
          ) : null}

          <div
            ref={viewportRef}
            className="min-h-0 flex-1 overflow-auto bg-surface-muted/40 p-4"
            onWheel={(event) => {
              if (!event.ctrlKey && !event.metaKey) return;
              event.preventDefault();
              const delta = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
              setZoom((current) => clampZoom(Number((current + delta).toFixed(2))));
            }}
          >
            {capture.mimeType.startsWith("image/") ? (
              <>
                {!baseSize ? (
                  <p className="py-16 text-center text-sm text-content-muted">Loading preview…</p>
                ) : null}
                {baseSize ? (
                  <div
                    className="mx-auto"
                    style={{
                      width: baseSize.w * zoom,
                      height: baseSize.h * zoom,
                    }}
                  >
                    <img
                      src={imageUrl}
                      alt={`${labels.get(capture.id)} for ${capture.jobTitle}`}
                      className="block rounded-lg border border-border bg-white shadow-sm"
                      style={{
                        width: baseSize.w,
                        height: baseSize.h,
                        transform: `scale(${zoom})`,
                        transformOrigin: "top left",
                      }}
                      draggable={false}
                    />
                  </div>
                ) : (
                  <img
                    src={imageUrl}
                    alt=""
                    className="sr-only"
                    onLoad={handleImageLoad}
                    draggable={false}
                  />
                )}
              </>
            ) : (
              <p className="py-8 text-center text-sm text-content-muted">
                Preview is only available for images.{" "}
                <a
                  href={imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  Open file
                </a>
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-sm">
          <div className="text-content-muted">
            <span className="font-medium text-content">
              {labels.get(capture.id)}
            </span>
            {" · "}
            {formatDateTime(capture.capturedAt)}
          </div>
          <div className="flex flex-wrap gap-4">
            <a
              href={capture.pageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Captured page
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Open image
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

interface JobCapturesButtonProps {
  captures: ApplicationCaptureListItem[];
}

export function JobCapturesButton({ captures }: JobCapturesButtonProps) {
  const [open, setOpen] = useState(false);

  if (captures.length === 0) {
    return <span className="text-xs text-content-muted">—</span>;
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="relative h-7 gap-1 px-2 text-xs"
        onClick={() => setOpen(true)}
        aria-label={`View ${captures.length} screenshot${captures.length === 1 ? "" : "s"}`}
      >
        <ImageIcon className="h-3.5 w-3.5" />
        {captures.length > 1 ? (
          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
            {captures.length}
          </span>
        ) : null}
      </Button>
      {open ? (
        <JobCapturesGalleryModal captures={captures} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
