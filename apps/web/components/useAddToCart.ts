import { useDispatch, useSelector } from "react-redux";
import { useIntl } from "react-intl";
import toast from "react-hot-toast";
import { addToCartInsert } from "../redux/actions/actions";
import { RootState } from "../lib/interfaces/interface";
import { addableQuantity, quantityInCart } from "../lib/cart/stock";

/**
 * Adds a product to the cart without going over the units in stock. Returns
 * how many were added. When fewer than asked fit (or none), it tells the
 * buyer itself, so callers show their own "added" message only when the
 * result equals what they asked for.
 */
export function useAddToCart() {
  const dispatch = useDispatch();
  const intl = useIntl();
  const cartItems = useSelector((state: RootState) => state.cart?.cartItems) || [];

  return (product: any, wanted = 1): number => {
    const digital = product?.kind === "digital";
    const inCart = quantityInCart(cartItems, product.id);
    // A download is bought once: adding it again changes nothing
    const count = digital ? (inCart > 0 ? 0 : addableQuantity(product.stock, 0, 1)) : addableQuantity(product.stock, inCart, wanted);
    const stock = typeof product.stock === "number" ? Math.max(0, Math.floor(product.stock)) : 0;

    if (count <= 0) {
      toast.error(
        digital && inCart > 0
          ? intl.formatMessage({ id: "cart-download-already-in", description: "Toast: a download is already in the cart", defaultMessage: "This download is already in your cart." })
          : stock <= 0
            ? intl.formatMessage({ id: "cart-sold-out", description: "Toast: product is sold out", defaultMessage: "Sorry, this is sold out." })
            : intl.formatMessage(
                { id: "cart-all-stock-in-cart", description: "Toast: the cart already holds every unit in stock", defaultMessage: "Only {count} in stock, and they're all in your cart already." },
                { count: stock }
              ),
        { position: "bottom-center" }
      );
      return 0;
    }

    dispatch(addToCartInsert({ ...product, quantity: count }));
    if (count < wanted) {
      toast(
        intl.formatMessage(
          { id: "cart-added-up-to-stock", description: "Toast: fewer were added than asked because of stock", defaultMessage: "Only {count} in stock, so your cart now has {count}." },
          { count: stock }
        ),
        { position: "bottom-center", icon: "ℹ️" }
      );
    }
    return count;
  };
}
