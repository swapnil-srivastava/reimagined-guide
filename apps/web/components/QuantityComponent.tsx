'use client'

import React from 'react';
import { faCircleMinus, faCirclePlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useDispatch } from 'react-redux';
import { addToCartProductQuantityDec, addToCartProductQuantityInc } from '../redux/actions/actions';
import { PRODUCT } from '../database.types';

export interface ProductWithQuantity extends PRODUCT {
  quantity: number;
}

interface QuantityComponentProps {
  product: ProductWithQuantity
  children : React.ReactNode
}

const QuantityComponent: React.FC<QuantityComponentProps> = ({ product, children })  => {

    const dispatch = useDispatch();

    const increment = () => {
      if (!isNaN(product && product.quantity)) {
        dispatch(addToCartProductQuantityInc(product));
      }
    }

    const decrement = () => {
      if (!isNaN(product && product.quantity) && (product && product.quantity) > 0) {
        dispatch(addToCartProductQuantityDec(product));
      }
    }

    return (
      <>
        <div className="flex flex-row items-center gap-3">
            {/* Minus Button */}
            <button
              type="button"
              onClick={decrement}
              aria-label="Remove one"
              className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-fun-blue-500"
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
              aria-label="Add one"
              className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-fun-blue-500"
            >
              <FontAwesomeIcon icon={faCirclePlus} className="w-4 h-4" />
            </button>
        </div>
      </>
    );
  };
  
  export default QuantityComponent;