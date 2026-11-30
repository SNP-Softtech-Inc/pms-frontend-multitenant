import React from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { DOWNLOAD_STATUS } from "../../../hooks/useDownloadTask";

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
};

const STATUS_COPY = {
  [DOWNLOAD_STATUS.PREPARING]: {
    title: "Preparing download",
    detail: (t) =>
      t.itemCount > 1
        ? `Packaging ${t.itemCount} items into a zip. This can take a moment for large folders.`
        : "Getting your file ready.",
  },
  [DOWNLOAD_STATUS.DOWNLOADING]: {
    title: "Downloading",
    detail: (t) =>
      t.total
        ? `${formatBytes(t.loaded)} of ${formatBytes(t.total)}`
        : `${formatBytes(t.loaded)} received`,
  },
  [DOWNLOAD_STATUS.COMPLETED]: {
    title: "Download completed",
    detail: (t) => `${formatBytes(t.loaded)} saved to your downloads folder.`,
  },
  [DOWNLOAD_STATUS.FAILED]: {
    title: "Download failed",
    detail: (t) => t.error || "Something went wrong. Please try again.",
  },
  [DOWNLOAD_STATUS.CANCELLED]: {
    title: "Download cancelled",
    detail: () => "Nothing was saved.",
  },
};

const StatusIcon = ({ status }) => {
  switch (status) {
    case DOWNLOAD_STATUS.PREPARING:
    case DOWNLOAD_STATUS.DOWNLOADING:
      return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
    case DOWNLOAD_STATUS.COMPLETED:
      return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    case DOWNLOAD_STATUS.FAILED:
      return <XCircle className="h-5 w-5 text-red-600" />;
    default:
      return <Download className="h-5 w-5 text-muted-foreground" />;
  }
};

export function DownloadProgressPanel({ task, onCancel, onClose, onRetry }) {
  if (!task || task.status === DOWNLOAD_STATUS.IDLE) return null;

  const { status } = task;
  const copy = STATUS_COPY[status];
  const isActive =
    status === DOWNLOAD_STATUS.PREPARING ||
    status === DOWNLOAD_STATUS.DOWNLOADING;
  const percent =
    status === DOWNLOAD_STATUS.COMPLETED
      ? 100
      : task.total
        ? Math.min(99, Math.round((task.loaded / task.total) * 100))
        : null;
  const indeterminate = isActive && percent === null;

  const barColour =
    status === DOWNLOAD_STATUS.COMPLETED
      ? "bg-emerald-500"
      : status === DOWNLOAD_STATUS.FAILED
        ? "bg-red-500"
        : status === DOWNLOAD_STATUS.CANCELLED
          ? "bg-slate-400"
          : "bg-primary";

  return (
    <div
      role="status"
      aria-live="polite"
      // z-40 keeps it under dialogs (z-50), so the leave confirmation sits on top.
      className="fixed bottom-6 right-6 z-40 w-[360px] max-w-[calc(100vw-2rem)] rounded-xl border p-4 shadow-lg"
      style={{
        borderColor: "hsl(var(--border))",
        background: "hsl(var(--card))",
      }}
    >
      <style>{`
        @keyframes dl-indeterminate {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(250%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .dl-indeterminate { animation: none !important; width: 100% !important; opacity: .5; }
        }
      `}</style>

      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">
          <StatusIcon status={status} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p
              className="text-sm font-semibold"
              style={{ color: "hsl(var(--foreground))" }}
            >
              {copy.title}
              {percent !== null && isActive ? ` · ${percent}%` : ""}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={isActive ? "Close (download in progress)" : "Close"}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p
            className="truncate text-xs font-medium"
            style={{ color: "hsl(var(--foreground))" }}
            title={task.fileName}
          >
            {task.fileName}
          </p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {copy.detail(task)}
          </p>

          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? undefined}
            aria-label="Download progress"
          >
            {indeterminate ? (
              <div
                className={`dl-indeterminate h-full w-2/5 rounded-full ${barColour}`}
                style={{ animation: "dl-indeterminate 1.2s ease-in-out infinite" }}
              />
            ) : (
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${barColour}`}
                style={{
                  width: `${
                    status === DOWNLOAD_STATUS.FAILED ||
                    status === DOWNLOAD_STATUS.CANCELLED
                      ? 100
                      : (percent ?? 0)
                  }%`,
                }}
              />
            )}
          </div>

          {(isActive || status === DOWNLOAD_STATUS.FAILED) && (
            <div className="mt-3 flex justify-end gap-2">
              {isActive && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg"
                  onClick={onCancel}
                >
                  Cancel download
                </Button>
              )}
              {status === DOWNLOAD_STATUS.FAILED && onRetry && (
                <Button size="sm" className="h-8 rounded-lg" onClick={onRetry}>
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Try again
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DownloadProgressPanel;