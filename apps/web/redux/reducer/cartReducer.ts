import * as types from '../actions/types';
import { PRODUCT_INITIAL_QUANTITY, PRODUCT_QUANTITY_INCREMENT, PRODUCT_QUANTITY_DECREMENT } from '../../lib/library';
import { atMinimumQuantity, capAtStock } from '../../lib/cart/stock';

// INITIAL STATE USER 
export const initialStoreState = {
   cartItems: [],
   // True until the kept cart was looked up, so pages don't say "empty" too early
   restoring: true
}

// CART REDUCER
export const cartReducer = (state = initialStoreState, { type, product, cartItems }: any) => {
  switch (type) {
    case types.ADD_TO_CART_INSERT: {
        const existingProduct = state && state.cartItems && state.cartItems.find(item => item.id === product.id);

        if (existingProduct) {
          // If product exists, add the new quantity to the existing quantity
          // A download is bought once: it stays at quantity 1
          if (existingProduct.kind === 'digital') return state;
          const quantityToAdd = product.quantity || 1;
          return {
            ...state,
            cartItems : state.cartItems.map(item =>
                // Never more than the units in stock (lib/cart/stock.ts)
                item.id === product.id ? { ...item, quantity: capAtStock(item.quantity + quantityToAdd, product.stock ?? item.stock) } : item
              )
            };
        } else {
          // If product doesn't exist, use the specified quantity or default to 1
          const quantity = product.kind === 'digital' ? 1 : capAtStock(product.quantity || 1, product.stock);
          return {
            ...state,
            cartItems: [...state.cartItems, { ...product, quantity }],
            }
        }
    }
    case types.ADD_TO_CART_DELETE: {
        const newState = {
            ...state,
            cartItems: state.cartItems.filter(item => item.id !== product.id)
        }
        return newState;
    }
    case types.ADD_TO_CART_PRODUCT_QUANTITY_INC: {
        const newState = {
            ...state,
            cartItems: state.cartItems.map(item =>
                item.id === product.id && item.kind !== 'digital' ? { ...item, quantity: capAtStock(item.quantity + PRODUCT_QUANTITY_INCREMENT, item.stock) } : item
              ),
        }
        return newState;
    }
    case types.ADD_TO_CART_PRODUCT_QUANTITY_DEC: {
        const newState = {
            ...state,
            cartItems: state.cartItems.map(item =>
                // Stops at 1: removing an item is the bin button's job
                item.id === product.id && !atMinimumQuantity(item.quantity) ? { ...item, quantity: item.quantity - PRODUCT_QUANTITY_DECREMENT } : item
            ),
        }
        return newState;
    }
    case types.CART_CLEAR:
        return { ...state, cartItems: [] };
    case types.CART_RESTORE:
        return { ...state, cartItems: cartItems ?? state.cartItems, restoring: false };
    default:
      return state
  }
}