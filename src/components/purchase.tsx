import { CheckoutLink } from "@/components/checkout-link";
import { offer } from "@/lib/content";

export function Purchase({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <div className={`purchase ${className}`}>
      <CheckoutLink compact={compact} />
      <p className="purchase-benefits">
        Acesso imediato e vitalício · Pagamento único
        {offer.guaranteeDays !== null ? ` · Garantia de ${offer.guaranteeDays} dias` : ""}
      </p>
    </div>
  );
}
