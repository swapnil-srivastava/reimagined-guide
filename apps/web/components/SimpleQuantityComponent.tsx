'use client'

import React from 'react';
import { useIntl } from 'react-intl';

interface SimpleQuantityComponentProps {
  quantity: number;
  setQuantity: (quantity: number) => void;
  maxQuantity?: number;
  labelId?: string;
}

const stepButton =
  "w-11 h-11 font-poppins rounded-full flex items-center justify-center text-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-primary)] hover:border-[var(--accent-ink)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]";

// Quantity stepper on the product page; colours come from the theme variables
const QuantityComponent: React.FC<SimpleQuantityComponentProps> = ({ quantity, setQuantity, maxQuantity = 999, labelId }) => {
    const intl = useIntl();
    const increment = () => {
      if (quantity < maxQuantity) setQuantity(quantity + 1);
    };
    const decrement = () => {
      if (quantity > 1) setQuantity(quantity - 1);
    };

    return (
      <div className="flex flex-row items-center gap-3 max-w-[200px]" role="group" aria-labelledby={labelId}>
          <button
            type="button"
            onClick={decrement}
            disabled={quantity <= 1}
            className={stepButton}
            aria-label={intl.formatMessage({
              id: "quantity-decrease",
              description: "Accessible label for the button that lowers the quantity",
              defaultMessage: "Decrease quantity",
            })}
          >
            <span aria-hidden="true">−</span>
          </button>

          <output
            aria-live="polite"
            className="flex-grow text-center min-w-[3rem] px-3 py-2 rounded-lg text-base border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
          >
            {quantity}
          </output>

          <button
            type="button"
            onClick={increment}
            disabled={quantity >= maxQuantity}
            className={stepButton}
            aria-label={intl.formatMessage({
              id: "quantity-increase",
              description: "Accessible label for the button that raises the quantity",
              defaultMessage: "Increase quantity",
            })}
          >
            <span aria-hidden="true">+</span>
          </button>
      </div>
    );
}

export default QuantityComponent;
