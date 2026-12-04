"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  cookieNoticeSnapshot,
  dismissCookiePreferences,
  returnCookieFocus,
  serverCookieNoticeSnapshot,
  subscribeCookieConsent,
} from "@/lib/cookie-consent";
import { setMarketingConsent } from "@/lib/meta-pixel";

export function CookieNotice() {
  const snapshot = useSyncExternalStore(
    subscribeCookieConsent,
    cookieNoticeSnapshot,
    serverCookieNoticeSnapshot,
  );
  const notice = useRef<HTMLElement>(null);
  const space = useRef<HTMLDivElement>(null);
  const visible = snapshot !== "hidden" && snapshot !== "pending";

  useEffect(() => {
    if (snapshot.startsWith("open:"))
      notice.current?.focus({ preventScroll: true });
  }, [snapshot]);

  useEffect(() => {
    const element = notice.current;
    if (!visible || !element || !space.current) return;
    const measure = () => {
      const bottom = parseFloat(getComputedStyle(element).bottom) || 0;
      space.current!.style.height = `${Math.ceil(element.getBoundingClientRect().height + bottom + 8)}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [visible]);

  function choose(consent: "granted" | "denied") {
    setMarketingConsent(consent);
    returnCookieFocus();
  }

  return (
    <>
      <div ref={space} className="cookie-notice-space" hidden={!visible} aria-hidden="true" />
      <section
        ref={notice}
        id="cookie-notice"
        className="cookie-notice"
        aria-label="Aviso de cookies"
        aria-describedby="cookie-notice-text"
        hidden={!visible}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === "Escape") dismissCookiePreferences();
        }}
      >
        <p id="cookie-notice-text">
          Já utilizamos cookies e informações de navegação para melhorar sua experiência e medir o desempenho dos nossos anúncios.
        </p>
        <div className="cookie-notice-actions">
          <button
            type="button"
            className="cookie-choice cookie-choice-accept"
            onClick={() => choose("granted")}
          >
            Aceitar
          </button>
          <button
            type="button"
            className="cookie-choice cookie-choice-reject"
            onClick={() => choose("denied")}
          >
            Recusar
          </button>
        </div>
      </section>
    </>
  );
}
