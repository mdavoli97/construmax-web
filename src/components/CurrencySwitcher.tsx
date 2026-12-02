"use client";

import { useExchangeRate } from "@/contexts/ExchangeRateContext";
import type { DisplayCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

const options: DisplayCurrency[] = ["UYU", "USD"];

export default function CurrencySwitcher({
  className,
}: {
  className?: string;
}) {
  const { displayCurrency, setDisplayCurrency } = useExchangeRate();

  return (
    <div
      className={cn(
        "inline-flex items-center h-10 rounded-full border border-gray-200 bg-white p-0.5 shrink-0",
        className
      )}
      role="group"
      aria-label="Seleccionar moneda"
    >
      {options.map((currency) => {
        const active = displayCurrency === currency;
        return (
          <button
            key={currency}
            type="button"
            onClick={() => setDisplayCurrency(currency)}
            className={cn(
              "h-full px-2 text-xs font-semibold leading-none rounded-full transition-colors",
              active
                ? "bg-orange-600 text-white"
                : "text-gray-500 hover:text-orange-600"
            )}
            aria-pressed={active}
          >
            {currency}
          </button>
        );
      })}
    </div>
  );
}
