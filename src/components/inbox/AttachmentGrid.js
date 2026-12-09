// src/components/inbox/AttachmentGrid.js
//
// Inbox+ attachments as file cards (PMS-129): all of a thread's files in one
// place, click to open, right-click (or Shift+F10 / the context-menu key) for
// Open / Download / Open client's Documents - instead of a plain link per file
// and separate buttons for every action.
import React, { useEffect, useRef, useState } from "react";
import { FileText, FileImage, FileSpreadsheet, File as FileIcon, Download, ExternalLink, FolderOpen } from "lucide-react";
import { fileKind, formatFileSize } from "../../pages/inboxPlusAttachments";

const ICONS = { pdf: FileText, image: FileImage, sheet: FileSpreadsheet, doc: FileText, other: FileIcon };
const TINTS = {
  pdf: "text-red-600 bg-red-50",
  image: "text-violet-600 bg-violet-50",
  sheet: "text-emerald-600 bg-emerald-50",
  doc: "text-blue-600 bg-blue-50",
  other: "text-muted-foreground bg-muted",
};

export default function AttachmentGrid({ attachments, onOpen, onDownload, onOpenDocuments, title }) {
  const [menu, setMenu] = useState(null); // { attachment, x, y }
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "mousedown" && menuRef.current?.contains(e.target)) return;
      setMenu(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  useEffect(() => {
    if (menu) menuRef.current?.querySelector("[role=menuitem]")?.focus();
  }, [menu]);

  if (!Array.isArray(attachments) || attachments.length === 0) return null;

  const openMenuAt = (attachment, x, y) => {
    // Keep it on screen.
    const maxX = (window.innerWidth || 1024) - 220;
    const maxY = (window.innerHeight || 768) - 140;
    setMenu({ attachment, x: Math.max(8, Math.min(x, maxX)), y: Math.max(8, Math.min(y, maxY)) });
  };

  const act = (fn) => {
    const target = menu?.attachment;
    setMenu(null);
    if (fn && target) fn(target);
  };

  const items = [
    { key: "open", label: "Open", Icon: ExternalLink, fn: onOpen },
    onDownload && { key: "download", label: "Download", Icon: Download, fn: onDownload },
    onOpenDocuments && { key: "docs", label: "Open client's Documents", Icon: FolderOpen, fn: onOpenDocuments },
  ].filter(Boolean);

  return (
    <div>
      {title && (
        <div className="mb-2 text-xs text-muted-foreground">
          {title} ({attachments.length})
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">
        {attachments.map((attachment, idx) => {
          const kind = fileKind(attachment);
          const Icon = ICONS[kind];
          const size = formatFileSize(attachment.size);
          return (
            <button
              type="button"
              key={attachment.attachmentId || idx}
              title={`${attachment.filename || "Attachment"} - click to open, right-click for more`}
              onClick={() => onOpen?.(attachment)}
              onContextMenu={(e) => {
                e.preventDefault();
                openMenuAt(attachment, e.clientX, e.clientY);
              }}
              onKeyDown={(e) => {
                if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
                  e.preventDefault();
                  const r = e.currentTarget.getBoundingClientRect?.() || { left: 0, bottom: 0 };
                  openMenuAt(attachment, r.left, r.bottom);
                }
              }}
              className="flex min-w-0 items-center gap-2.5 rounded-lg border border-border bg-background p-2 text-left transition-colors hover:border-primary/40 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${TINTS[kind]}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-foreground">{attachment.filename || "Attachment"}</span>
                {size && <span className="block text-[11px] text-muted-foreground">{size}</span>}
              </span>
            </button>
          );
        })}
      </div>

      {menu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Actions for ${menu.attachment.filename || "attachment"}`}
          style={{ position: "fixed", left: menu.x, top: menu.y, zIndex: 60 }}
          className="min-w-[200px] rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {items.map(({ key, label, Icon, fn }) => (
            <button
              type="button"
              role="menuitem"
              key={key}
              onClick={() => act(fn)}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent focus:bg-accent focus:outline-none"
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
