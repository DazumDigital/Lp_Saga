"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { course, offer } from "@/lib/content";
import { checkoutUrl } from "@/lib/checkout";
import { Icon } from "@/components/icon";

type CheckoutProps = {
  children?: React.ReactNode;
  compact?: boolean;
  className?: string;
};

function CheckoutAnchor({
  children = offer.cta,
  compact = false,
  className = "",
  href = course.checkout,
}: CheckoutProps & { href?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-checkout
      onClick={(event) => {
        // Também cobre cliques feitos durante uma atualização da URL.
        event.currentTarget.href = checkoutUrl(window.location.search);
      }}
      className={`button ${compact ? "button-compact" : ""} ${className}`}
    >
      <span>{children}</span>
      <Icon name="arrow" />
      <span className="sr-only"> (abre o checkout da Kiwify em nova aba)</span>
    </a>
  );
}

function AttributedCheckoutLink(props: CheckoutProps) {
  const search = useSearchParams();
  return <CheckoutAnchor {...props} href={checkoutUrl(search.toString())} />;
}

export function CheckoutLink(props: CheckoutProps) {
  return (
    <Suspense fallback={<CheckoutAnchor {...props} />}>
      <AttributedCheckoutLink {...props} />
    </Suspense>
  );
}
