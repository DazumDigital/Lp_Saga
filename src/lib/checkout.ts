import { course } from "@/lib/content";

/** O destino permanece fixo; os parâmetros da campanha seguem para a Kiwify. */
export function checkoutUrl(search: string) {
  const url = new URL(course.checkout);
  const incoming = new URLSearchParams(search);
  for (const key of new Set(incoming.keys())) url.searchParams.delete(key);
  for (const [key, value] of incoming) url.searchParams.append(key, value);
  return url.toString();
}
