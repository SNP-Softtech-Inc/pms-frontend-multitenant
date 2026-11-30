import { useCallback, useEffect, useRef, useState } from "react";

// One download at a time, with the three phases users need to see:
//
//   preparing   - request sent, no bytes back yet. For a multi-item download
//                 this is the server building the zip, and it can take a while.
//   downloading - bytes are arriving. Has a percentage when the server sends
//                 Content-Length, otherwise just a running byte count.
//   completed   - the file has been handed to the browser to save.
//
// plus failed / cancelled. The request is made through `requestFn(paths,
// axiosConfig)`, so the existing accountDocsAPI.downloadItems is reused - it
// already forwards its second argument to axios.
export const DOWNLOAD_STATUS = {
  IDLE: "idle",
  PREPARING: "preparing",
  DOWNLOADING: "downloading",
  COMPLETED: "completed",
  FAILED: "failed",
  CANCELLED: "cancelled",
};

const ACTIVE_STATUSES = new Set([
  DOWNLOAD_STATUS.PREPARING,
  DOWNLOAD_STATUS.DOWNLOADING,
]);

const IDLE_TASK = {
  status: DOWNLOAD_STATUS.IDLE,
  fileName: "",
  itemCount: 0,
  loaded: 0,
  total: null,
  error: null,
};

// How long a finished panel stays up before tidying itself away.
const HIDE_AFTER_COMPLETE_MS = 6000;
const HIDE_AFTER_CANCEL_MS = 3000;

const saveBlob = (blob, fileName) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoking straight away can cut the save short in some browsers.
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
};

// Prefer the server's filename when it sends one (needs
// Access-Control-Expose-Headers: Content-Disposition on the backend).
const fileNameFromHeaders = (headers) => {
  const disposition = headers?.["content-disposition"];
  if (!disposition) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (star) return decodeURIComponent(star[1]);
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1] : null;
};

// With responseType "blob" an error body arrives as a Blob too, so the
// server's message has to be read out of it.
const readErrorMessage = async (err) => {
  const data = err?.response?.data;
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      const text = await data.text();
      try {
        const json = JSON.parse(text);
        return json.message || json.error || text;
      } catch {
        return text || err.message;
      }
    } catch {
      /* fall through */
    }
  }
  return data?.message || data?.error || err?.message || "Download failed";
};

export function useDownloadTask(requestFn) {
  const [task, setTask] = useState(IDLE_TASK);
  const controllerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const lastRequestRef = useRef(null);
  const requestFnRef = useRef(requestFn);
  requestFnRef.current = requestFn;

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const hideLater = (ms) => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => setTask(IDLE_TASK), ms);
  };

  // Synchronous, so a guard can check it in the same tick as a cancel -
  // React state would still say "downloading" until the next render.
  const isBusy = useCallback(() => controllerRef.current !== null, []);

  const start = useCallback(async ({ paths, fileName, itemCount }) => {
    if (controllerRef.current) return false;

    clearHideTimer();
    const controller = new AbortController();
    controllerRef.current = controller;
    lastRequestRef.current = { paths, fileName, itemCount };

    setTask({
      ...IDLE_TASK,
      status: DOWNLOAD_STATUS.PREPARING,
      fileName,
      itemCount: itemCount ?? paths.length,
    });

    try {
      const response = await requestFnRef.current(paths, {
        responseType: "blob",
        signal: controller.signal,
        onDownloadProgress: (event) => {
          if (controller.signal.aborted) return;
          setTask((prev) => ({
            ...prev,
            status: DOWNLOAD_STATUS.DOWNLOADING,
            loaded: event.loaded ?? prev.loaded,
            total: event.total > 0 ? event.total : null,
          }));
        },
      });

      if (controller.signal.aborted) return false;

      const blob = response.data;
      const finalName = fileNameFromHeaders(response.headers) || fileName;
      saveBlob(blob, finalName);

      setTask((prev) => ({
        ...prev,
        status: DOWNLOAD_STATUS.COMPLETED,
        fileName: finalName,
        loaded: blob.size,
        total: blob.size,
      }));
      hideLater(HIDE_AFTER_COMPLETE_MS);
      return true;
    } catch (err) {
      // A user cancel has already set the state in cancel(); an unmount
      // abort must not set state at all.
      if (controller.signal.aborted) return false;

      const message = await readErrorMessage(err);
      setTask((prev) => ({
        ...prev,
        status: DOWNLOAD_STATUS.FAILED,
        error: message,
      }));
      return false;
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controllerRef.current = null;
    controller.abort();
    setTask((prev) => ({ ...prev, status: DOWNLOAD_STATUS.CANCELLED }));
    hideLater(HIDE_AFTER_CANCEL_MS);
  }, []);

  const dismiss = useCallback(() => {
    if (controllerRef.current) return; // never hide a running download
    clearHideTimer();
    setTask(IDLE_TASK);
  }, []);

  const retry = useCallback(() => {
    if (lastRequestRef.current) start(lastRequestRef.current);
  }, [start]);

  // Leaving the page for good (after the user confirmed) stops the request.
  useEffect(
    () => () => {
      clearHideTimer();
      controllerRef.current?.abort();
      controllerRef.current = null;
    },
    [],
  );

  return {
    task,
    isActive: ACTIVE_STATUSES.has(task.status),
    isBusy,
    start,
    cancel,
    dismiss,
    retry,
  };
}