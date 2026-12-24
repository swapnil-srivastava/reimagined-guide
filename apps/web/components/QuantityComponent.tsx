'use client'

import React from 'react';
import { faCircleMinus, faCirclePlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useDispatch } from 'react-redux';
import { addToCartProductQuantityDec, addToCartProductQuantityInc } from '../redux/actions/actions';
import { PRODUCT } from '../database.types';
import { FormattedMessage } from 'react-intl';
import { atMinimumQuantity, atStockLimit } from '../lib/cart/stock';

export interface ProductWithQuantity extends PRODUCT {
  quantity: number;
}

interface QuantityComponentProps {
  product: ProductWithQuantity
  children : React.ReactNode
}

const QuantityComponent: React.FC<QuantityComponentProps> = ({ product, children })  => {

    const dispatch = useDispatch();

    // Never more than the units in stock (the server checks again at payment)
    const atLimit = product?.kind !== 'digital' && atStockLimit(product?.quantity ?? 0, product?.stock);

    const increment = () => {
      if (!isNaN(product && product.quantity) && !atLimit) {
        dispatch(addToCartProductQuantityInc(product));
      }
    }

    // Stops at 1: the bin button removes the item
    const atMinimum = atMinimumQuantity(product?.quantity);

    const decrement = () => {
      if (!atMinimum) {
        dispatch(addToCartProductQuantityDec(product));
      }
    }

    return (
      <div className="flex flex-col">
        <div className="flex flex-row items-center gap-3">
            {/* Minus Button */}
            <button
              type="button"
              onClick={decrement}
              disabled={atMinimum}
              aria-label="Remove one"
              className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-fun-blue-500 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-100"
            >
              <FontAwesomeIcon icon={faCircleMinus} className="w-4 h-4" />
            </button>
            
            {/* Quantity */}
            {/* The cart cards stay white in every theme, so fixed light colours here */}
            <div aria-live="polite" className="font-poppins min-w-[2.5rem] text-center bg-white text-[#0a0a0a] px-3 py-1.5 rounded-lg text-sm tabular-nums border border-gray-300">
              {children}
            </div>
            
            {/* Plus Button */}
            <button
              type="button"
              onClick={increment}
              disabled={atLimit}
              aria-label="Add one"
              aria-describedby={atLimit ? `stock-limit-${product.id}` : undefined}
              className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-fun-blue-500 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-100"
            >
              <FontAwesomeIcon icon={faCirclePlus} className="w-4 h-4" />
            </button>
        </div>
        {atLimit && (
          // White cart card in every theme, so a fixed colour
          <p id={`stock-limit-${product.id}`} className="font-poppins mt-1 text-xs text-[#b45309]">
            <FormattedMessage
              id="cart-stock-limit"
              description="Cart: under the quantity buttons when the cart holds every unit in stock"
              defaultMessage="Only {count} in stock"
              values={{ count: product.stock }}
            />
          </p>
        )}
      </div>
    );
  };
  
  export default QuantityComponent;