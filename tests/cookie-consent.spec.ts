import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { calls, consentKey, interceptMeta, pixel, ready, sdk } from "./helpers/meta-pixel";

const message = "Já utilizamos cookies e informações de navegação para melhorar sua experiência e medir o desempenho dos nossos anúncios.";

test("aviso exato, dois botões e PageView único antes da escolha no domínio oficial", async ({ page }) => {
  const requests = await interceptMeta(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (event) => { if (event.type() === "error") errors.push(event.text()); });
  await ready(page);
  const notice = page.getByRole("region", { name: "Aviso de cookies" });
  await expect(notice).toBeVisible();
  await expect(notice.locator("p")).toHaveText(message);
  await expect(notice.getByRole("button")).toHaveCount(2);
  await expect(notice.getByRole("button", { name: "Aceitar", exact: true })).toBeVisible();
  await expect(notice.getByRole("button", { name: "Recusar", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /personalizar/i })).toHaveCount(0);
  await expect(page.locator("[data-checkout]")).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("unknown");
  await expect.poll(() => calls(page, "track")).toEqual([["track", "PageView"]]);
  expect(requests).toEqual([sdk]);
  expect(errors).toEqual([]);
});

test("rejeição fica salva e o aviso não reaparece ao recarregar", async ({ page }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  await expect(page.locator("#cookie-notice")).toBeHidden();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), consentKey)).toEqual({ version: 1, marketing: "denied" });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.sagaMarketingConsent?.get())).toBe("denied");
  await expect(page.locator("#cookie-notice")).toBeHidden();
  await expect(page.locator("#saga-meta-pixel-sdk")).toHaveCount(0);
  expect(requests).toEqual([sdk]);
});

test("aceite fica salvo e envia somente um PageView em cada acesso", async ({ page }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await page.getByRole("button", { name: "Aceitar", exact: true }).click();
  await expect(page.locator("#cookie-notice")).toBeHidden();
  await expect.poll(() => calls(page, "track")).toEqual([["track", "PageView"]]);
  expect(await calls(page, "init")).toEqual([["init", pixel]]);
  await page.reload();
  await expect.poll(() => calls(page, "track")).toEqual([["track", "PageView"]]);
  await expect(page.locator("#cookie-notice")).toBeHidden();
  expect(await calls(page, "init")).toHaveLength(1);
  expect(requests).toEqual([sdk, sdk]);
});

test("rodapé reabre o mesmo aviso e permite revogar sem novos eventos", async ({ page }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await page.getByRole("button", { name: "Aceitar", exact: true }).click();
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  const preferences = page.getByRole("button", { name: "Preferências de cookies", exact: true });
  await preferences.click();
  const notice = page.locator("#cookie-notice");
  await expect(notice).toBeVisible();
  await expect(notice).toBeFocused();
  await expect(notice.getByRole("button")).toHaveCount(2);
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  await expect(notice).toBeHidden();
  await expect(preferences).toBeFocused();
  expect(await page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("denied");
  expect((await calls(page, "consent")).at(-1)).toEqual(["consent", "revoke"]);
  await page.evaluate(() => history.pushState(null, "", "?rejected=1"));
  await expect.poll(() => page.evaluate(() => window.__sagaMetaPixel?.page)).toBe("/?rejected=1");
  expect(await calls(page, "track")).toHaveLength(1);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.sagaMarketingConsent?.get())).toBe("denied");
  expect(requests).toEqual([sdk]);
});

test("rejeição pode ser alterada para aceite; reaceite não duplica PageView", async ({ page }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  const preferences = page.getByRole("button", { name: "Preferências de cookies", exact: true });
  await preferences.click();
  await page.getByRole("button", { name: "Aceitar", exact: true }).click();
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  await preferences.click();
  await page.getByRole("button", { name: "Aceitar", exact: true }).click();
  expect(await calls(page, "track")).toHaveLength(1);
  expect(await calls(page, "init")).toHaveLength(1);
  expect(requests).toEqual([sdk]);
});

test("registro inválido mantém aviso e aplica opt-out sem registrar aceite", async ({ page }) => {
  const requests = await interceptMeta(page);
  await page.addInitScript((key) => localStorage.setItem(key, '{"version":0,"marketing":"granted"}'), consentKey);
  await ready(page);
  await expect(page.locator("#cookie-notice")).toBeVisible();
  expect(await page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("unknown");
  await expect.poll(() => calls(page, "track")).toEqual([["track", "PageView"]]);
  expect(requests).toEqual([sdk]);
});

test("revogação em outra aba bloqueia a integração nesta aba", async ({ page, context }) => {
  const requests = await interceptMeta(page);
  await ready(page);
  await page.getByRole("button", { name: "Aceitar", exact: true }).click();
  await expect.poll(() => calls(page, "track")).toHaveLength(1);
  const other = await context.newPage();
  await interceptMeta(other);
  await ready(other);
  await expect.poll(() => calls(other, "track")).toHaveLength(1);
  await other.getByRole("button", { name: "Preferências de cookies", exact: true }).click();
  await other.getByRole("button", { name: "Recusar", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("denied");
  expect((await calls(page, "consent")).at(-1)).toEqual(["consent", "revoke"]);
  await page.evaluate(() => history.pushState(null, "", "?other-tab=1"));
  await expect.poll(() => page.evaluate(() => window.__sagaMetaPixel?.page)).toBe("/?other-tab=1");
  expect(await calls(page, "track")).toHaveLength(1);
  expect(requests).toEqual([sdk]);
  await other.close();
});

test("teclado, contraste e retorno ao rodapé preservam a acessibilidade", async ({ page }) => {
  await interceptMeta(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);
  const notice = page.locator("#cookie-notice");
  const audit = await new AxeBuilder({ page }).include("#cookie-notice").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(audit.violations).toEqual([]);
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  const preferences = page.getByRole("button", { name: "Preferências de cookies", exact: true });
  await preferences.focus();
  await page.keyboard.press("Enter");
  await expect(notice).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Aceitar", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Recusar", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(notice).toBeHidden();
  await expect(preferences).toBeFocused();
  expect(await page.evaluate(() => window.sagaMarketingConsent!.get())).toBe("denied");
});
