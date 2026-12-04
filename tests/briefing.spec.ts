import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CourseMedia } from "../src/components/course-media";
import { Testimonials } from "../src/components/testimonials";
import { isMetaPixelHost } from "../src/lib/meta-pixel-config";
import { course, courseCover, offer, topics, type Testimonial } from "../src/lib/content";
import { interceptMeta } from "./helpers/meta-pixel";

test("todos os CTAs preservam UTMs, codificação, parâmetros repetidos e o destino fixo", async ({ page, context }) => {
  const query = "utm_source=meta&utm_medium=cpc&utm_campaign=pron%C3%BAncia+%26+clareza&utm_term=basico&utm_content=video&utm_content=feed&fbclid=teste";
  await context.route(/^https:\/\/pay\.kiwify\.com\.br\/9AVIr7g(?:\?|$)/, route => route.fulfill({ contentType: "text/html", body: "<title>Checkout de teste</title>" }));
  await page.goto(`/?${query}&_vercel_share=segredo-de-teste&_rsc=interno&x-vercel-protection-bypass=token-de-teste#inicio`);
  const links = page.locator("[data-checkout]");
  await expect(links).toHaveCount(6);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute("href", `${course.checkout}?${query}`);
    await expect(link).toContainText(offer.cta);
  }
  const popupPromise = page.waitForEvent("popup");
  await page.locator(".hero-purchase [data-checkout]").click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(`${course.checkout}?${query}`);
  expect(await popup.evaluate(() => window.opener)).toBeNull();
  await popup.close();
  await page.evaluate(() => history.pushState(null, "", "?utm_source=nova&utm_campaign=outra"));
  for (const link of await links.all()) await expect(link).toHaveAttribute("href", `${course.checkout}?utm_source=nova&utm_campaign=outra`);
  await page.evaluate(() => history.pushState(null, "", "/"));
  for (const link of await links.all()) await expect(link).toHaveAttribute("href", course.checkout);
});

test("localhost e preview não carregam o Pixel nem após aceitar", async ({ page, context }) => {
  const requests = await interceptMeta(page);
  for (const origin of ["http://127.0.0.1:3000", "https://lp-saga-git-brandboard-dazum-digital.vercel.app"]) {
    if (origin.startsWith("https")) await context.route(`${origin}/**`, async route => {
      const url = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: `http://127.0.0.1:3000${url.pathname}${url.search}` }) });
    });
    await page.goto(origin);
    await page.getByRole("button", { name: "Aceitar", exact: true }).click();
    await expect(page.locator("#cookie-notice")).toBeHidden();
    await expect(page.locator("#saga-meta-pixel-sdk")).toHaveCount(0);
    expect(await page.evaluate(() => typeof window.fbq)).toBe("undefined");
  }
  expect(requests).toEqual([]);
  expect(isMetaPixelHost("www.sagaeloquencia.com")).toBe(true);
  for (const host of ["localhost", "127.0.0.1", "sagaeloquencia.com", "www.sagaeloquencia.com.evil.example"]) expect(isMetaPixelHost(host)).toBe(false);
});

test("CTA principal na primeira tela e barra mobile só após o hero, sem sobrepor cookies", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const heroButton = await page.locator(".hero-purchase [data-checkout]").boundingBox();
  const notice = await page.locator("#cookie-notice").boundingBox();
  expect(heroButton!.y + heroButton!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  if (page.viewportSize()!.width <= 600) expect(heroButton!.y + heroButton!.height).toBeLessThanOrEqual(notice!.y);
  const sticky = page.locator(".mobile-purchase");
  await expect(sticky).not.toBeVisible();
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  await page.locator("#o-curso").scrollIntoViewIfNeeded();
  if (page.viewportSize()!.width > 600) {
    await expect(sticky).not.toBeVisible();
    return;
  }
  await expect(sticky).toBeVisible();
  await expect(sticky.locator("[data-checkout]")).toContainText(offer.cta);
  await expect(sticky.locator(".purchase-benefits")).toContainText("Garantia de 7 dias");
  await page.getByRole("button", { name: "Preferências de cookies" }).click();
  await expect(page.locator("#cookie-notice")).toBeVisible();
  await expect(sticky).not.toBeVisible();
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  await expect(sticky).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(sticky).not.toBeVisible();
});

test("capa permanece integral e corte está preparado com autoplay mudo, loop e controles", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".course-cover")).toHaveAttribute("src", courseCover.src);
  await expect(page.locator(".course-cover")).not.toHaveAttribute("srcset");
  await expect(page.locator(".hero video, .hero iframe")).toHaveCount(0);
  await expect(page.locator('link[rel="preload"][as="image"]')).toHaveAttribute("href", courseCover.src);
  const file = renderToStaticMarkup(createElement(CourseMedia, { video: { kind: "file", src: "/videos/apresentacao.mp4", captions: "/videos/apresentacao.vtt", aspectRatio: "9:16" } }));
  expect(file).toContain("controls");expect(file).toContain("playsInline");expect(file).toContain('preload="metadata"');expect(file).toContain(`poster="${courseCover.src}"`);expect(file).toContain('kind="captions"');expect(file).toMatch(/autoplay/i);expect(file).toMatch(/muted/i);expect(file).toMatch(/loop/i);
  const embed = renderToStaticMarkup(createElement(CourseMedia, { video: { kind: "embed", src: "https://www.youtube-nocookie.com/embed/video-aprovado?controls=1&autoplay=0", title: "Apresentação do curso", aspectRatio: "1:1" } }));
  expect(embed).toContain('<iframe');expect(embed).toContain('title="Apresentação do curso"');expect(embed).not.toContain('allow="autoplay');
});

test("depoimentos permanecem ocultos sem conteúdo e aceitam de três a seis registros reais", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".testimonials-section")).toHaveCount(0);
  expect(renderToStaticMarkup(createElement(Testimonials, { items: [] }))).toBe("");
  const fixtures: Testimonial[] = Array.from({ length: 7 }, (_, index) => ({ kind: "text", name: `Nome de teste ${index}`, text: "Depoimento exclusivo para o teste, não publicado na LP." }));
  expect(renderToStaticMarkup(createElement(Testimonials, { items: fixtures.slice(0, 2) }))).toBe("");
  const markup = renderToStaticMarkup(createElement(Testimonials, { items: fixtures }));
  expect(markup.match(/<figure/g)).toHaveLength(6);
  expect(markup).toContain("Nome de teste 0");expect(markup).not.toContain("Nome de teste 6");
});

test("exemplos aprovados, garantia e FAQ refletem as condições confirmadas", async ({ page }) => {
  await page.goto("/");
  for (const [index, topic] of topics.entries()) await expect(page.locator(".topic-example").nth(index)).toHaveText(topic.example);
  await expect(page.locator(".guarantee")).toContainText("Garantia de 7 dias.");
  await expect(page.locator(".guarantee")).toContainText("devolvemos 100% do valor");
  for (const note of await page.locator(".purchase-benefits").all()) await expect(note).toHaveText("Acesso imediato e vitalício · Pagamento único · Garantia de 7 dias");
  await expect(page.getByText("Serve para iniciante?", { exact: true })).toHaveCount(0);
  await expect(page.locator("details")).toHaveCount(6);
  for (const [question, answer] of [["Posso pedir reembolso?", "Sim, em até 7 dias após a compra."], ["Quais as formas de pagamento?", "Cartão e PIX"], ["Como recebo o acesso?", "Por e-mail"], ["E se o acesso não chegar?", "WhatsApp"]]) {
    const item = page.locator("details").filter({ has: page.getByText(question, { exact: true }) });
    await item.locator("summary").click();await expect(item.locator("p")).toContainText(answer);
  }
});
