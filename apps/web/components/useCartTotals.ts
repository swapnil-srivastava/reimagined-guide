import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../lib/interfaces/interface";
import { isDigital } from "../lib/product/digital";
import { updateDeliveryCost, updateSubtotal, updateTax, updateTotalCost } from "../redux/actions/actions";

/**
 * Keeps the shown totals in step with the cart. Used by the cart and by
 * checkout, which can now be reloaded with the cart still in it.
 */
export function useCartTotals() {
  const dispatch = useDispatch();
  const cartItems = useSelector((state: RootState) => state.cart.cartItems);
  const chosenDeliveryCost = useSelector((state: RootState) => state.deliveryType?.deliveryType?.deliveryOption?.deliveryPrice) || 0; // it need to zero otherwise total cost won"t be calcualted
  // A cart of downloads only ships nothing, and the server charges no delivery for it
  const onlyDigital = cartItems.length > 0 && cartItems.every((item) => isDigital(item));
  const deliveryCost = onlyDigital ? 0 : chosenDeliveryCost;

  useEffect(() => {
    const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    dispatch(updateSubtotal(cartItems));
    dispatch(updateTax(subtotal));
    dispatch(updateDeliveryCost(deliveryCost));
    dispatch(updateTotalCost(subtotal, subtotal * 0.19, deliveryCost));
  }, [cartItems, deliveryCost, dispatch]);
}
