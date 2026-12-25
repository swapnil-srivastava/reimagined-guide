'use client';

import React from "react";
import type { NextPage } from "next";
import { useSelector } from "react-redux";

// Components
import CartPage from "../../components/CartPage";
import { RootState } from "../../lib/interfaces/interface";
import { useCartTotals } from "../../components/useCartTotals";

const Cart: NextPage = () => {
  const selectStore = (state: RootState) => state.cart;
  const { cartItems } = useSelector(selectStore);

  const selectUser = (state: RootState) => state.users;
  const { userInfo } = useSelector(selectUser);
  const { profile } = userInfo;

  const selectAddress = (state: RootState) => state.address;
  const { customerAddress } = useSelector(selectAddress);

  useCartTotals();

  return (
    <div className="font-poppins bg-blog-white dark:bg-fun-blue-500 min-h-screen text-blog-black dark:text-blog-white">
      <CartPage cartItems={cartItems} profile={profile} address={customerAddress} />
    </div>
  );
}

export default Cart;
