
// import React, { useEffect, useRef, useState } from "react";
// import DOMPurify from "dompurify";
// import { Loader2, StickyNote } from "lucide-react";
// import {
//   Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
// } from "../../../components/ui/dialog";
// import { Button } from "../../../components/ui/button";
// import { accountDocsAPI } from "../../../services/api";
// import { useToastContext } from "../../../context/ToastContext";
// import TextEditor from "../../../components/TextEditor";

// const SANITIZE = {
//   ALLOWED_TAGS: [
//     "p", "br", "strong", "b", "i", "em", "u", "s",
//     "h3", "h4", "ul", "ol", "li", "blockquote", "span",
//   ],
//   ALLOWED_ATTR: ["style"],
// };
// const clean = (html) => DOMPurify.sanitize(html || "", SANITIZE);

// const isBlank = (html) =>
//   !clean(html).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

// // Empty editor content counts as "no description".
// const normalise = (html) => (isBlank(html) ? "" : clean(html));

// // Date only - no user names (requirement 4).
// const formatWhen = (value) =>
//   value
//     ? new Date(value).toLocaleString("en-US", {
//         month: "short", day: "2-digit", year: "numeric",
//         hour: "numeric", minute: "2-digit",
//       })
//     : "";

// const FileDescriptionDialog = ({ file, accountId, open, onClose }) => {
//   const { showToast } = useToastContext();

//   const [saved, setSaved] = useState(null); // { content, updatedAt } | null - the ONE description
//   const [draft, setDraft] = useState("");
//   const [editorKey, setEditorKey] = useState(0);
//   const [loading, setLoading] = useState(false);
//   const [loadError, setLoadError] = useState("");
//   const [saving, setSaving] = useState(false);

//   const requestIdRef = useRef(0);

//   const loadDescription = async (filePath) => {
//     const requestId = ++requestIdRef.current;
//     setLoading(true);
//     setLoadError("");

//     try {
//       const res = await accountDocsAPI.getFileDescription(filePath);
//       if (requestId !== requestIdRef.current) return;

//       const description = res?.data?.description || null;
//       setSaved(description);
//       setDraft(description?.content || "");
//       setEditorKey((k) => k + 1);
//     } catch (err) {
//       if (requestId !== requestIdRef.current) return;

//       // Nothing stored for this file - open an empty editor.
//       if (err?.response?.status === 404) {
//         setSaved(null);
//         setDraft("");
//         setEditorKey((k) => k + 1);
//         return;
//       }

//       console.error("Load description failed:", err?.response?.data || err.message);
//       setLoadError(
//         err?.code === "ECONNABORTED"
//           ? "The server took too long to respond."
//           : err?.response?.data?.error || "Could not load the description.",
//       );
//     } finally {
//       if (requestId === requestIdRef.current) setLoading(false);
//     }
//   };

//   useEffect(() => {
//     if (!open) {
//       requestIdRef.current += 1;
//       setLoading(false);
//       setLoadError("");
//       setSaved(null);
//       setDraft("");
//       return;
//     }
//     if (file?.path) loadDescription(file.path);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [open, file?.path]);

//   const isDirty = normalise(draft) !== normalise(saved?.content || "");

//   const requestClose = () => {
//     if (saving) return;
//     if (isDirty && !window.confirm("You have unsaved changes. Discard them?")) return;
//     onClose();
//   };

//   // Saves over the one existing description (requirement 3).
//   const handleSave = async () => {
//     if (!isDirty) return;
//     setSaving(true);
//     try {
//       const res = await accountDocsAPI.saveFileDescription({
//         filePath: file.path,
//         content: normalise(draft),
//         accountId,
//       });
//       const description = res?.data?.description || null;
//       setSaved(description); // refreshes "Last updated" at the top
//       setDraft(description?.content || "");
//       showToast({
//         title: description ? "Description saved" : "Description cleared",
//         type: "success",
//       });
//     } catch (err) {
//       console.error("Save description failed:", err);
//       showToast({
//         title: err?.response?.data?.error || "Failed to save the description",
//         type: "error",
//       });
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <Dialog open={open} onOpenChange={(next) => !next && requestClose()}>
//       <DialogContent
//         className="sm:max-w-3xl max-h-[90vh] flex flex-col"
//         style={{ background: "hsl(var(--card))" }}
//       >
//         <DialogHeader>
//           <DialogTitle className="flex items-center gap-2 text-xl">
//             <StickyNote className="h-5 w-5" /> Description
//           </DialogTitle>
//           <DialogDescription className="truncate">{file?.name}</DialogDescription>

//           {/* Requirement 4: only the latest edited date, no names */}
//           {/* {!loading && !loadError && (
//             <p className="text-xs text-muted-foreground">
//               {saved?.updatedAt
//                 ? `Last updated ${formatWhen(saved.updatedAt)}`
//                 : "No description yet"}
//             </p>
//           )} */}
//           {!loading && !loadError && (
//   <div className="space-y-0.5 text-xs text-muted-foreground">
//     {saved ? (
//       <>
//         <p>
//           Last updated {formatWhen(saved.updatedAt)}
//           {saved.updatedBy?.name ? ` by ${saved.updatedBy.name}` : ""}
//         </p>
//         {saved.createdBy?.name && (
//           <p>
//             Created {formatWhen(saved.createdAt)} by {saved.createdBy.name}
//           </p>
//         )}
//       </>
//     ) : (
//       <p>No description yet</p>
//     )}
//   </div>
// )}
//         </DialogHeader>

//         {/* Requirement 3: one editor, pre-filled with the one description */}
//         <div className="flex-1 overflow-auto">
//           {loading ? (
//             <div className="flex justify-center py-10 text-muted-foreground">
//               <Loader2 className="h-5 w-5 animate-spin" />
//             </div>
//           ) : loadError ? (
//             <div className="flex flex-col items-center gap-3 py-10 text-sm">
//               <p className="text-destructive">{loadError}</p>
//               <Button variant="outline" size="sm" onClick={() => loadDescription(file.path)}>
//                 Retry
//               </Button>
//             </div>
//           ) : (
//             <TextEditor
//               key={editorKey}
//               variant="note"
//               value={clean(saved?.content || "")}
//               onChange={setDraft}
//               placeholder="Add a description for this file..."
//             />
//           )}
//         </div>

//         <div className="flex justify-end gap-2 border-t border-border pt-4">
//           <Button variant="outline" onClick={requestClose} disabled={saving}>
//             Close
//           </Button>
//           <Button
//             onClick={handleSave}
//             disabled={loading || saving || !!loadError || !isDirty}
//           >
//             {saving ? (
//               <>
//                 <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
//               </>
//             ) : (
//               "Save"
//             )}
//           </Button>
//         </div>
//       </DialogContent>
//     </Dialog>
//   );
// };

// export default FileDescriptionDialog;

import React, { useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import {
  Loader2,
  StickyNote,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Undo2,
  Redo2,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import { accountDocsAPI } from "../../../services/api";
import { useToastContext } from "../../../context/ToastContext";
import logger from "../../../lib/logger";

/* ---------------- Helpers ---------------- */

// Matches what the editor below can produce. The backend sanitises again.
const SANITIZE = {
  ALLOWED_TAGS: [
    "p", "br", "div", "strong", "b", "i", "em", "u", "s", "strike",
    "h3", "h4", "ul", "ol", "li", "blockquote", "span",
  ],
  ALLOWED_ATTR: ["style"],
};
const clean = (html) => DOMPurify.sanitize(html || "", SANITIZE);

const isBlank = (html) =>
  !clean(html).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

// Empty editor content counts as "no description".
const normalise = (html) => (isBlank(html) ? "" : clean(html));

const formatWhen = (value) =>
  value
    ? new Date(value).toLocaleString("en-US", {
        month: "short", day: "2-digit", year: "numeric",
        hour: "numeric", minute: "2-digit",
      })
    : "";

// Tailwind's base styles strip list bullets etc. - put them back inside the editor.
const CONTENT_CLASS =
  "[&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 " +
  "[&_s]:line-through [&_strike]:line-through " +
  "[&_h3]:text-base [&_h3]:font-semibold [&_h4]:font-semibold " +
  "[&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic";

/* ---------------- Simple text editor ---------------- */

const TOOLS = [
  { cmd: "bold", icon: Bold, label: "Bold", toggle: true },
  { cmd: "italic", icon: Italic, label: "Italic", toggle: true },
  { cmd: "underline", icon: Underline, label: "Underline", toggle: true },
  { cmd: "strikeThrough", icon: Strikethrough, label: "Strikethrough", toggle: true },
  { sep: true },
  { cmd: "insertUnorderedList", icon: List, label: "Bulleted list", toggle: true },
  { cmd: "insertOrderedList", icon: ListOrdered, label: "Numbered list", toggle: true },
  { sep: true },
  { cmd: "undo", icon: Undo2, label: "Undo" },
  { cmd: "redo", icon: Redo2, label: "Redo" },
];

// Uncontrolled on purpose: writing innerHTML on every keystroke would move the
// cursor. initialHtml is applied once - remount with a new `key` to reset it.
const SimpleTextEditor = ({ initialHtml = "", onChange, placeholder, disabled }) => {
  const editorRef = useRef(null);
  const [isEmpty, setIsEmpty] = useState(isBlank(initialHtml));
  const [active, setActive] = useState({});

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = clean(initialHtml);
    // New lines become <p> instead of <div>.
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      /* older browsers - harmless */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitChange = () => {
    const html = editorRef.current?.innerHTML || "";
    setIsEmpty(isBlank(html));
    onChange?.(html);
  };

  // Highlights the toolbar buttons that apply at the cursor.
  const refreshActive = () => {
    const next = {};
    TOOLS.forEach((t) => {
      if (!t.toggle) return;
      try {
        next[t.cmd] = document.queryCommandState(t.cmd);
      } catch {
        next[t.cmd] = false;
      }
    });
    setActive(next);
  };

  const runCommand = (cmd) => {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, null);
    emitChange();
    refreshActive();
  };

  // Paste as plain text so formatting from Word / web pages can't sneak in.
  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    emitChange();
  };

  return (
    <div
      className={`rounded-xl border border-border bg-background focus-within:ring-2 focus-within:ring-primary/20 ${
        disabled ? "opacity-60" : ""
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-1.5">
        {TOOLS.map((tool, i) =>
          tool.sep ? (
            <span key={`sep-${i}`} className="mx-1 h-5 w-px bg-border" />
          ) : (
            <Button
              key={tool.cmd}
              type="button"
              variant={active[tool.cmd] ? "secondary" : "ghost"}
              size="sm"
              title={tool.label}
              aria-label={tool.label}
              aria-pressed={tool.toggle ? !!active[tool.cmd] : undefined}
              disabled={disabled}
              className="h-8 w-8 p-0"
              // mousedown, not click - keeps the text selection in the editor
              onMouseDown={(e) => {
                e.preventDefault();
                runCommand(tool.cmd);
              }}
            >
              <tool.icon className="h-4 w-4" />
            </Button>
          ),
        )}
      </div>

      {/* Editing area */}
      <div className="relative">
        {isEmpty && (
          <div className="pointer-events-none absolute left-3 top-2 text-sm text-muted-foreground">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Description"
          onInput={emitChange}
          onKeyUp={refreshActive}
          onMouseUp={refreshActive}
          onPaste={handlePaste}
          className={`min-h-[180px] max-h-[340px] overflow-auto px-3 py-2 text-sm text-foreground outline-none ${CONTENT_CLASS}`}
        />
      </div>
    </div>
  );
};

/* ---------------- Dialog ---------------- */

const FileDescriptionDialog = ({ file, accountId, open, onClose }) => {
  const { showToast } = useToastContext();

  const [saved, setSaved] = useState(null); // the ONE description | null
  const [draft, setDraft] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const requestIdRef = useRef(0);

  const loadDescription = async (filePath) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setLoadError("");

    try {
      const res = await accountDocsAPI.getFileDescription(filePath);
      if (requestId !== requestIdRef.current) return;

      const description = res?.data?.description || null;
      setSaved(description);
      setDraft(description?.content || "");
      setEditorKey((k) => k + 1);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      // Nothing stored for this file - open an empty editor.
      if (err?.response?.status === 404) {
        setSaved(null);
        setDraft("");
        setEditorKey((k) => k + 1);
        return;
      }

      logger.error("Load description failed:", err?.response?.data || err.message);
      setLoadError(
        err?.code === "ECONNABORTED"
          ? "The server took too long to respond."
          : err?.response?.data?.error || "Could not load the description.",
      );
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      requestIdRef.current += 1;
      setLoading(false);
      setLoadError("");
      setSaved(null);
      setDraft("");
      return;
    }
    if (file?.path) loadDescription(file.path);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, file?.path]);

  const isDirty = normalise(draft) !== normalise(saved?.content || "");

  const requestClose = () => {
    if (saving) return;
    if (isDirty && !window.confirm("You have unsaved changes. Discard them?")) return;
    onClose();
  };

  // Saves over the one existing description.
  const handleSave = async () => {
    if (!isDirty) return;
    setSaving(true);
    try {
      const res = await accountDocsAPI.saveFileDescription({
        filePath: file.path,
        content: normalise(draft),
        accountId,
      });
      const description = res?.data?.description || null;
      setSaved(description); // refreshes the details at the top
      setDraft(description?.content || "");
      showToast({
        title: description ? "Description saved" : "Description cleared",
        type: "success",
      });
       onClose();
    } catch (err) {
      logger.error("Save description failed:", err);
      showToast({
        title: err?.response?.data?.error || "Failed to save the description",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && requestClose()}>
      <DialogContent
        className="sm:max-w-3xl max-h-[90vh] flex flex-col"
        style={{ background: "hsl(var(--card))" }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <StickyNote className="h-5 w-5" /> Description
          </DialogTitle>
          <DialogDescription className="truncate">{file?.name}</DialogDescription>

          {!loading && !loadError && (
            <div className="space-y-0.5 text-xs text-muted-foreground">
              {saved ? (
                <>
                  <p>
                    Last updated {formatWhen(saved.updatedAt)}
                    {saved.updatedBy?.name ? ` by ${saved.updatedBy.name}` : ""}
                  </p>
                  {saved.createdBy?.name && (
                    <p>
                      Created {formatWhen(saved.createdAt)} by {saved.createdBy.name}
                    </p>
                  )}
                </>
              ) : (
                <p>No description yet</p>
              )}
            </div>
          )}
        </DialogHeader>

        {/* One editor, pre-filled with the one description */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex justify-center py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 py-10 text-sm">
              <p className="text-destructive">{loadError}</p>
              <Button variant="outline" size="sm" onClick={() => loadDescription(file.path)}>
                Retry
              </Button>
            </div>
          ) : (
            <SimpleTextEditor
              key={editorKey}
              initialHtml={saved?.content || ""}
              onChange={setDraft}
              disabled={saving}
              placeholder="Add a description for this file..."
            />
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={requestClose} disabled={saving}>
            Close
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading || saving || !!loadError || !isDirty}
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FileDescriptionDialog;