import { offer } from "@/lib/content";
import { Icon } from "@/components/icon";

export function Guarantee() {
  if (offer.guaranteeDays === null) return null;
  return (
    <aside className="guarantee" aria-label="Garantia de reembolso">
      <Icon name="check" />
      <p><strong>Garantia de {offer.guaranteeDays} dias.</strong> Se não gostar, devolvemos 100% do valor.</p>
    </aside>
  );
}
