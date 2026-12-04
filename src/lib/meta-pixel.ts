"use client";

import {
  readCookieConsent,
  saveCookieConsent,
  type MarketingConsent,
} from "@/lib/cookie-consent";
import { isMetaPixelHost } from "@/lib/meta-pixel-config";

export type { MarketingConsent } from "@/lib/cookie-consent";

export const META_PIXEL_ID = "1452823256403698";
export const META_PIXEL_SCRIPT =
  "https://connect.facebook.net/en_US/fbevents.js";

type PixelQueue = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: PixelQueue;
  loaded: boolean;
  version: string;
};

type PixelRuntime = {
  consent: MarketingConsent;
  page: string | null;
  view: number;
  trackedView: number;
  initialized: boolean;
  ready: boolean;
  loading: boolean;
  allowed: boolean;
};

declare global {
  interface Window {
    fbq?: PixelQueue;
    _fbq?: PixelQueue;
    __sagaMetaPixel?: PixelRuntime;
    sagaMarketingConsent?: {
      get: () => MarketingConsent;
      set: (consent: MarketingConsent) => void;
    };
  }
}

function runtime(): PixelRuntime {
  // Estado por documento: não é compartilhado entre requisições SSR ou visitantes.
  window.__sagaMetaPixel ??= {
    consent: "unknown",
    page: null,
    view: 0,
    trackedView: 0,
    initialized: false,
    ready: false,
    loading: false,
    allowed: false,
  };
  window.sagaMarketingConsent ??= {
    get: () => runtime().consent,
    set: setMarketingConsent,
  };
  return window.__sagaMetaPixel;
}

function clearPixelCookies() {
  if (!document.cookie.split(";").some((cookie) => /^\s*_fb[pc]=/.test(cookie)))
    return;
  const domains = [""];
  const parts = window.location.hostname.split(".");
  if (!/^\d+(\.\d+){3}$/.test(window.location.hostname)) {
    for (let index = 0; index < parts.length - 1; index += 1) {
      domains.push(parts.slice(index).join("."));
    }
  }
  for (const name of ["_fbp", "_fbc"]) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${
        domain ? `; Domain=${domain}` : ""
      }${window.location.protocol === "https:" ? "; Secure" : ""}`;
    }
  }
}

function bootstrapQueue() {
  if (window.fbq) return;
  // Fila oficial; iniciar revogado evita eventos antes de reler a decisão salva.
  const queue = function (...args: unknown[]) {
    if (queue.callMethod) queue.callMethod(...args);
    else queue.queue.push(args);
  } as PixelQueue;
  queue.queue = [];
  queue.push = queue;
  queue.loaded = true;
  queue.version = "2.0";
  window.fbq = queue;
  window._fbq ??= queue;
  queue("consent", "revoke");
}

function applyConsent(state: PixelRuntime) {
  // Também reler a escolha no onload: outra aba pode tê-la revogado.
  state.consent = readCookieConsent();
  // A URL pode mudar antes de o efeito do App Router executar. Usar a URL atual
  // também no aceite/onload evita um PageView antigo seguido de outro duplicado.
  const search = new URLSearchParams(window.location.search).toString();
  const page = `${window.location.pathname}${search ? `?${search}` : ""}`;
  if (state.page !== page) {
    state.page = page;
    state.view += 1;
  }
  if (!isMetaPixelHost(window.location.hostname) || state.consent === "denied") {
    if (state.allowed) window.fbq?.("consent", "revoke");
    state.allowed = false;
    clearPixelCookies();
    return;
  }

  if (!state.ready) {
    if (state.loading) return;
    bootstrapQueue();
    if (window.fbq?.callMethod) {
      state.ready = true;
    } else {
      state.loading = true;
      const script = document.createElement("script");
      script.id = "saga-meta-pixel-sdk";
      script.async = true;
      script.src = META_PIXEL_SCRIPT;
      script.onload = () => {
        state.loading = false;
        state.ready = Boolean(window.fbq?.callMethod);
        // Ler a escolha atual: consentimento pode ter sido revogado durante o download.
        if (state.ready) applyConsent(state);
        else script.remove();
      };
      script.onerror = () => {
        state.loading = false;
        script.remove();
      };
      document.head.appendChild(script);
      return;
    }
  }

  if (!state.initialized) {
    window.fbq?.("consent", "revoke");
    window.fbq?.("set", "autoConfig", false, META_PIXEL_ID);
    window.fbq?.("init", META_PIXEL_ID);
    state.initialized = true;
  }
  if (!state.allowed) {
    window.fbq?.("consent", "grant");
    state.allowed = true;
  }
  if (state.page !== null && state.trackedView !== state.view) {
    // PageView padrão. Nenhuma compra, lead, clique ou checkout é registrado.
    window.fbq?.("track", "PageView");
    state.trackedView = state.view;
  }
}

/** Preserva a escolha explícita; sem decisão, a política aprovada é opt-out. */
export function setMarketingConsent(consent: MarketingConsent) {
  if (typeof window === "undefined") return;
  if (!["unknown", "granted", "denied"].includes(consent)) return;
  const state = runtime();
  state.consent = consent;
  saveCookieConsent(consent);
  applyConsent(state);
}

export function syncMetaPixelPageView() {
  applyConsent(runtime());
}
