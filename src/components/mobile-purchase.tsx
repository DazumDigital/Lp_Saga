"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cookieNoticeSnapshot, serverCookieNoticeSnapshot, subscribeCookieConsent } from "@/lib/cookie-consent";

export function MobilePurchase({ children }: { children: React.ReactNode }) {
  const [pastHero, setPastHero] = useState(false);
  const notice = useSyncExternalStore(subscribeCookieConsent, cookieNoticeSnapshot, serverCookieNoticeSnapshot);
  const visible = pastHero && notice === "hidden";

  useEffect(() => {
    const hero = document.querySelector(".hero");
    if (!hero || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPastHero(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="mobile-purchase-space" hidden={!visible} aria-hidden="true" />
      <aside className="mobile-purchase" aria-label="Inscrição na aula" hidden={!visible}>
        {children}
      </aside>
    </>
  );
}
