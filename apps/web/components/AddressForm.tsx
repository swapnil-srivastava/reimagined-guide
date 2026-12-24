'use client';

import { addressProblems, AddressField, parseShippingAddress } from "../lib/shippingAddress";
import { useEffect, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import toast from "react-hot-toast";

// CSS
import styles from "../styles/Admin.module.css";

// Supabase
import { supaClient } from "../supa-client";

// Supabase UserProfile
import { UserProfile } from "../lib/hooks";

// Product Schema
import schema from "../lib/address/addressSchema.json";
import uischema from "../lib/address/uiAddressSchema.json";

// Local Interface
import { ADDRESS } from "../database.types";

// JSON Forms
import { JsonForms } from "@jsonforms/react";

// importing material for JSON Forms
import {
    materialCells,
    materialRenderers,
  } from "@jsonforms/material-renderers";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleXmark } from "@fortawesome/free-solid-svg-icons";

import { useDispatch } from "react-redux";
import { addToCartAddressUpdate } from "../redux/actions/actions";

export interface addressJSON {
    address_line1: string;
    address_line2: string;
    city: string;
    postal_code: string;
    state: string;
    country: string;
}

interface AddressFormProps {
    profile: UserProfile | null;
    addressState?: addressJSON;
    editSavedAddress: boolean;
    setEditSavedAddress: (edit: boolean) => void;
}

const initialAddressState = {
    address_line1: "",
    address_line2: "",
    city: "",
    postal_code: "",
    state: "",
    country: "",
}

// Address Form
const AddressForm : React.FC<AddressFormProps>= ({ profile, addressState, editSavedAddress, setEditSavedAddress }) => {
    const intl = useIntl();
    
    type ADDRESS_OBJ = Pick<ADDRESS, "address_line1" | "address_line2" | "city" | "postal_code" | "state" | "country">;

    const [data, setData] = useState<addressJSON>(addressState || initialAddressState);

    // Sync form data when addressState prop changes (e.g., when fetched from DB)
    useEffect(() => {
        if (addressState && addressState.address_line1) {
            setData(addressState);
        }
    }, [addressState]);

    const dispatch = useDispatch();

    const clearData = () => {
        setData(initialAddressState);
    };


    // Create or update address in supabase postgres
    // For anonymous users (no profile), only store in Redux for checkout
    const createAddress = async () => {
        if (!parseShippingAddress(data)) return;

        // If no profile (anonymous user), just store in Redux and show success
        if (!profile?.id) {
            dispatch(addToCartAddressUpdate(data));
            setEditSavedAddress(false); // Close the form after saving
            toast.success(intl.formatMessage({
                id: "addressform-address-saved-locally",
                description: "Address saved for checkout",
                defaultMessage: "Address saved for checkout!"
            }));
            return;
        }

        try {
            // First check if address already exists for this user
            const { data: existingAddresses, error: fetchError } = await supaClient
                .from("addresses")
                .select("id")
                .eq('user_id', profile.id);

            if (fetchError) {
                throw fetchError;
            }

            const hasExistingAddress = existingAddresses && existingAddresses.length > 0;

            if (hasExistingAddress) {
                // Update existing address
                const { error } = await supaClient
                    .from("addresses")
                    .update({
                        address_line1: data?.address_line1,
                        address_line2: data?.address_line2,
                        city: data?.city,
                        state: data?.state,
                        postal_code: data?.postal_code,
                        country: data?.country,
                    })
                    .eq('user_id', profile.id);

                if (error) throw error;

                dispatch(addToCartAddressUpdate(data));
                setEditSavedAddress(false);
                toast.success(intl.formatMessage({
                    id: "addressform-address-updated",
                    description: "Address updated!!",
                    defaultMessage: "Address updated!!"
                }));
            } else {
                // Insert new address
                const { error } = await supaClient
                    .from("addresses")
                    .insert([{
                        user_id: profile.id,
                        address_line1: data?.address_line1,
                        address_line2: data?.address_line2,
                        city: data?.city,
                        state: data?.state,
                        postal_code: data?.postal_code,
                        country: data?.country,
                    }]);

                if (error) throw error;

                dispatch(addToCartAddressUpdate(data));
                setEditSavedAddress(false);
                toast.success(intl.formatMessage({
                    id: "address-added-success",
                    description: "Address added!!",
                    defaultMessage: "Address added!!"
                }));
            }
        } catch (error) {
            console.error('Error saving address:', error);
            toast.error(intl.formatMessage({
                id: "addressform-failed-to-save",
                description: "Failed to save address",
                defaultMessage: "Failed to save address"
            }));
        }
    };

    const clearAddress = async (e) => {
        e.preventDefault();
        clearData();
    };

    return (
      <>
        <div className="flex h-full w-full font-poppins">
            <div className="flex flex-col gap-2 py-2 text-blog-black 
                    h-full w-full dark:text-blog-white">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-semibold text-blog-black dark:text-blog-white">
                        <FormattedMessage
                            id="address-form-title"
                            description="Add the Address"
                            defaultMessage="Add the Address"
                        />
                    </h3>
                    <FontAwesomeIcon 
                        icon={faCircleXmark} 
                        className="cursor-pointer text-gray-500 hover:text-hit-pink-500 transition-colors" 
                        size="lg" 
                        onClick={() => setEditSavedAddress(false)}
                    />
                </div>
                
                <div className="address-form-container [&_.MuiFormControl-root]:mb-3 [&_.MuiInputBase-root]:bg-white [&_.MuiInputBase-root]:dark:bg-fun-blue-700 [&_.MuiInputLabel-root]:text-gray-600 [&_.MuiInputLabel-root]:dark:text-blog-white [&_.MuiOutlinedInput-notchedOutline]:border-gray-300 [&_.MuiOutlinedInput-notchedOutline]:dark:border-fun-blue-500 [&_.MuiInputBase-input]:text-blog-black [&_.MuiInputBase-input]:dark:text-blog-white">
                    <JsonForms
                        schema={schema}
                        uischema={uischema}
                        data={data}
                        renderers={materialRenderers}
                        cells={materialCells}
                        onChange={({ errors, data }) => setData(data)}
                    />
                </div>

                {/* Which required fields are still missing or not valid, once the customer has started typing */}
                <MissingFields data={data} />

                {/* Button Section */}
                <div className="flex justify-center gap-3 mt-4">
                    <button type="submit"
                        // Same rules as checkout and the server: street, postal code, city and country
                        disabled={!parseShippingAddress(data)}
                        className="bg-hit-pink-500 text-blog-black rounded-lg px-6 py-2 transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-fun-blue-400 focus:ring-offset-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => createAddress()}>
                        <FormattedMessage
                            id="address-customer-save-btn"
                            description="Save"
                            defaultMessage="Save"
                        />
                    </button>
                    <button 
                        className="bg-gray-200 dark:bg-fun-blue-600 text-blog-black dark:text-blog-white rounded-lg px-6 py-2 transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-fun-blue-400 focus:ring-offset-2 text-sm font-semibold" 
                        type="button" 
                        onClick={clearAddress}>
                        <FormattedMessage
                            id="address-customer-cancel-btn"
                            description="Cancel"
                            defaultMessage="Cancel"
                        />
                    </button>
                </div>
            </div>
        </div>
      </>
    );
  };
  
  export default AddressForm;

/** Lists the fields that still stop Save, e.g. "Still needed: postal code (like 10115 or SW1A 1AA)" */
function MissingFields({ data }: { data: unknown }) {
    const intl = useIntl();
    const source = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
    const started = Object.values(source).some((value) => typeof value === "string" && value.trim() !== "");
    const problems = addressProblems(data);
    if (!started || problems.length === 0) return null;

    const label: Record<AddressField, string> = {
        address_line1: intl.formatMessage({ id: "address-missing-street", description: "Address form: street field still needed", defaultMessage: "street and house number" }),
        postal_code: intl.formatMessage({ id: "address-missing-postcode", description: "Address form: postal code still needed or not valid", defaultMessage: "postal code (like 10115 or SW1A 1AA)" }),
        city: intl.formatMessage({ id: "address-missing-city", description: "Address form: city still needed", defaultMessage: "city" }),
        country: intl.formatMessage({ id: "address-missing-country", description: "Address form: country still needed", defaultMessage: "country" }),
    };
    return (
        <p className="mt-1 text-sm text-center" role="status" data-testid="address-missing">
            <FormattedMessage
                id="address-missing-fields"
                description="Address form: which required fields are still missing before Save works"
                defaultMessage="Still needed: {fields}"
                values={{ fields: intl.formatList(problems.map((key) => label[key]), { type: "conjunction" }) }}
            />
        </p>
    );
}

