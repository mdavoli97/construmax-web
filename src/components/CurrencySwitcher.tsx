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
        "inline-flex h-10 items-center rounded-full border border-gray-200 bg-white px-1 lg:p-0.5 shrink-0",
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
              "inline-flex h-7 min-h-0 min-w-0 items-center justify-center px-2.5 text-xs font-semibold leading-none rounded-full transition-colors lg:h-full lg:px-2",
              active
                ? "bg-[#9a3412] text-white"
                : "text-gray-600 hover:text-[#9a3412]"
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
