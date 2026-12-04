import { useEffect, useRef } from "react";

// While `active`:
//  - closing the tab, reloading or typing a new URL shows the browser's own
//    "Leave site?" prompt (browsers do not allow a custom dialog there);
//  - clicking an in-app link that leaves this page is held back and handed to
//    `onAttempt(to)`, so the caller can ask first and navigate itself.
//
// Links that stay on the same page (the ?folder= links in the tree), links
// that open a new tab, modifier-clicks and links to other sites are left
// alone - the last of those is still covered by beforeunload.
export function useLeaveGuard(active, onAttempt) {
  const onAttemptRef = useRef(onAttempt);
  onAttemptRef.current = onAttempt;

  useEffect(() => {
    if (!active) return undefined;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = ""; // required by Chrome to show the prompt
    };

    // const handleClick = (event) => {
    //   if (
    //     event.button !== 0 ||
    //     event.metaKey ||
    //     event.ctrlKey ||
    //     event.shiftKey ||
    //     event.altKey
    //   ) {
    //     return;
    //   }

    //   const anchor = event.target?.closest?.("a[href]");
    //   if (!anchor) return;
    //   if (anchor.target && anchor.target !== "_self") return;
    //   if (anchor.hasAttribute("download")) return;

    //   const url = new URL(anchor.href, window.location.href);
    //   if (url.origin !== window.location.origin) return;
    //   if (url.pathname === window.location.pathname) return;

    //   // Capture phase on document runs before React's handlers, so the
    //   // router's Link never sees this click.
    //   event.preventDefault();
    //   event.stopPropagation();
    //   onAttemptRef.current?.(`${url.pathname}${url.search}${url.hash}`);
    // };
 const handleClick = (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = event.target?.closest?.("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;

      // Capture phase on document runs before React's handlers, so the
      // router's Link never sees this click.
      event.preventDefault();
      event.stopPropagation();
      onAttemptRef.current?.(`${url.pathname}${url.search}${url.hash}`);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleClick, true);
    };
  }, [active]);
}