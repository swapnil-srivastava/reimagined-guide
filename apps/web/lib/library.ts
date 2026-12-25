import { deliveryOptions } from "./delivery";

const generateMetaDescription = (input: string) => {
  if (input && input?.length === 0) return;
  if (input?.length > 100) {
    return input?.substring(0, 100) + "...";
  }
  return input;
};

const PRODUCT_INITIAL_QUANTITY = 1;
const PRODUCT_QUANTITY_INCREMENT = 1;
const PRODUCT_QUANTITY_DECREMENT = 1;

const DELIVERY_OPTIONS = {
  DHL: 'DHL',
  HERMES: 'Hermes',
  UPS: 'UPS',
  EMAIL: 'Email'
};


export { generateMetaDescription, 
  PRODUCT_INITIAL_QUANTITY, PRODUCT_QUANTITY_INCREMENT, 
  PRODUCT_QUANTITY_DECREMENT, DELIVERY_OPTIONS, deliveryOptions
};
