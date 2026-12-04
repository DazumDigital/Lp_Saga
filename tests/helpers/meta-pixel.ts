import { expect, type Page, type BrowserContext } from "@playwright/test";

export const sdk = "https://connect.facebook.net/en_US/fbevents.js";
export const pixel = "1452823256403698";
export const consentKey = "saga:cookie-consent:v1";
export const officialOrigin = "https://www.sagaeloquencia.com";
const proxiedContexts = new WeakSet<BrowserContext>();

/** Simula a origem oficial com o build LOCAL. Nunca acessa a produção real. */
export async function proxyOfficialOrigin(context: BrowserContext) {
  if (proxiedContexts.has(context)) return;
  proxiedContexts.add(context);
  await context.route(`${officialOrigin}/**`, async (route) => {
    const url = new URL(route.request().url());
    const response = await route.fetch({ url: `http://127.0.0.1:3000${url.pathname}${url.search}` });
    await route.fulfill({ response });
  });
}

const mockSdk = `(() => {
  const queue = window.fbq;
  window.__pixelCalls = [];
  queue.callMethod = (...args) => window.__pixelCalls.push(args);
  queue.queue.splice(0).forEach(args => queue.callMethod(...args));
})();`;

declare global {
  interface Window {
    __pixelCalls?: unknown[][];
  }
}

export async function interceptMeta(page: Page, gate?: Promise<void>) {
  const requests: string[] = [];
  await page.route(/https:\/\/([^/]+\.)?facebook\.(net|com)\//, async (route) => {
    const url = route.request().url();
    requests.push(url);
    if (url === sdk) {
      if (gate) await gate;
      await route.fulfill({ contentType: "application/javascript", body: mockSdk });
    } else {
      await route.fulfill({ status: 204 });
    }
  });
  return requests;
}

export async function ready(page: Page) {
  await proxyOfficialOrigin(page.context());
  await page.goto(`${officialOrigin}/`);
  await expect
    .poll(() => page.evaluate(() => typeof window.sagaMarketingConsent?.set))
    .toBe("function");
}

export async function consent(page: Page, value: "unknown" | "granted" | "denied") {
  await page.evaluate((choice) => window.sagaMarketingConsent!.set(choice), value);
}

export async function calls(page: Page, command: string) {
  return page.evaluate(
    (name) => (window.__pixelCalls ?? []).filter((call) => call[0] === name),
    command,
  );
}
