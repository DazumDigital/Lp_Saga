import { expect, test } from "@playwright/test";
import { calls, consent, consentKey, interceptMeta, pixel, ready, sdk } from "./helpers/meta-pixel";

test("recusa salva bloqueia o SDK e valores inválidos não alteram a escolha", async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ version: 1, marketing: "denied" })), consentKey);
  const requests = await interceptMeta(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await ready(page);
  expect(await page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("denied");
  await consent(page, "denied");
  await page.evaluate(() => {
    localStorage.setItem("marketing-consent", "granted");
    const set = window.sagaMarketingConsent!.set as (value: unknown) => void;
    set(true);
    set("yes");
  });
  expect(await page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("denied");
  await expect(page.locator("#saga-meta-pixel-sdk")).toHaveCount(0);
  await expect(page.locator('noscript img[src*="facebook"]')).toHaveCount(0);
  expect(await page.evaluate(() => typeof window.fbq)).toBe("undefined");
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test("aceite carrega SDK assíncrono e inicializa uma vez, somente com PageView", async ({ page, context }) => {
  const requests = await interceptMeta(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await context.route("https://pay.kiwify.com.br/9AVIr7g", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Checkout interceptado</title>" }),
  );
  await ready(page);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toEqual([
    ["track", "PageView"],
  ]);
  for (let index = 0; index < 3; index += 1) await consent(page, "granted");
  await expect(page.locator("#saga-meta-pixel-sdk")).toHaveAttribute("src", sdk);
  expect(await page.locator("#saga-meta-pixel-sdk").evaluate((node: HTMLScriptElement) => node.async)).toBe(true);
  expect(await calls(page, "init")).toEqual([["init", pixel]]);
  expect(await calls(page, "set")).toEqual([["set", "autoConfig", false, pixel]]);
  const popup = page.waitForEvent("popup");
  await page.locator(".hero-purchase [data-checkout]").click();
  await (await popup).close();
  expect(await calls(page, "track")).toEqual([["track", "PageView"]]);
  expect(await calls(page, "trackCustom")).toEqual([]);
  expect(requests).toEqual([sdk]);
  expect(errors).toEqual([]);
});

test("navegação conta uma vez por visualização e ignora âncoras e repetições", async ({ page }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  await page.evaluate(() => history.pushState(null, "", "?view=2"));
  await expect.poll(() => calls(page, "track")).toHaveLength(2);
  await page.evaluate(() => {
    history.replaceState(null, "", "?view=2");
    location.hash = "o-curso";
  });
  await consent(page, "granted");
  expect(await calls(page, "track")).toHaveLength(2);
  await page.evaluate(() => history.pushState(null, "", "/"));
  await expect.poll(() => calls(page, "track")).toHaveLength(3);
  expect(await calls(page, "init")).toHaveLength(1);
  expect(requests).toEqual([sdk]);
});

test("revogar interrompe PageView, remove cookies próprios e não duplica ao reaceitar", async ({ page }) => {
  await interceptMeta(page);
  await ready(page);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  await page.evaluate(() => {
    document.cookie = "_fbp=teste; Path=/";
    document.cookie = "_fbc=teste; Path=/";
  });
  await consent(page, "denied");
  expect(await calls(page, "consent")).toContainEqual(["consent", "revoke"]);
  expect(await page.context().cookies()).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ name: "_fbp" })]),
  );
  expect(await page.evaluate(() => document.cookie)).not.toMatch(/_fb[pc]=/);
  await consent(page, "granted");
  expect(await calls(page, "track")).toHaveLength(1);
  await consent(page, "denied");
  await page.evaluate(() => history.pushState(null, "", "?view=denied"));
  await expect.poll(() => page.evaluate(() => window.__sagaMetaPixel?.page)).toBe("/?view=denied");
  expect(await calls(page, "track")).toHaveLength(1);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toHaveLength(2);
  expect(await calls(page, "init")).toHaveLength(1);
});

test("aceite junto de uma navegação não envia a visualização anterior nem duplica a atual", async ({ page }) => {
  await interceptMeta(page);
  await ready(page);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  await consent(page, "denied");
  await page.evaluate(() => history.pushState(null, "", "?view=blocked"));
  await expect.poll(() => page.evaluate(() => window.__sagaMetaPixel?.page)).toBe("/?view=blocked");
  await page.evaluate(() => {
    history.pushState(null, "", "?view=accepted");
    window.sagaMarketingConsent!.set("granted");
  });
  await expect.poll(() => page.evaluate(() => window.__sagaMetaPixel?.page)).toBe("/?view=accepted");
  expect(await calls(page, "track")).toHaveLength(2);
  expect(await calls(page, "init")).toHaveLength(1);
});

test("revogação durante download impede inicialização e eventos atrasados", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const requests = await interceptMeta(page, gate);
  await ready(page);
  await consent(page, "granted");
  await expect.poll(() => requests.length).toBe(1);
  await consent(page, "denied");
  release();
  await expect.poll(() => page.evaluate(() => window.__sagaMetaPixel?.ready)).toBe(true);
  expect(await calls(page, "init")).toEqual([]);
  expect(await calls(page, "track")).toEqual([]);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toEqual([["track", "PageView"]]);
  expect(await calls(page, "init")).toEqual([["init", pixel]]);
  expect(requests).toEqual([sdk]);
});

test("escolha válida é restaurada sem duplicar inicialização ou PageView", async ({ page }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await consent(page, "granted");
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), consentKey)).toEqual({ version: 1, marketing: "granted" });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.sagaMarketingConsent?.get())).toBe("granted");
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  await consent(page, "granted");
  expect(await calls(page, "init")).toHaveLength(1);
  expect(requests).toEqual([sdk, sdk]);
  await expect(page.locator("#cookie-notice")).toBeHidden();
});

test("sem JavaScript não existe fallback que envie dados à Meta", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const requests = await interceptMeta(page);
  await page.goto("http://127.0.0.1:3000/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("[data-checkout]")).toHaveCount(6);
  await expect(page.locator('noscript img[src*="facebook"]')).toHaveCount(0);
  expect(requests).toEqual([]);
  await context.close();
});
