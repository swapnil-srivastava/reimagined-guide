'use client';

import { useEffect, useState } from "react";
import { faFingerprint } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { FormattedMessage, useIntl } from "react-intl";
import Link from 'next/link';

import { getLocalStorage, setLocalStorage } from "../lib/library";
import { removeNonNecessaryCookies } from "../lib/cookies/cookieManager";

// https://www.cookiebot.com/ Refer this link in the future

const CookiesBanner = () => {
    const intl = useIntl();
    const [cookiesVisible, setCookiesVisible] = useState<boolean>(false);
    const [cookieConsent, setCookieConsent] = useState<boolean>(true);
    
    // Get the cookie choice value from localStorage during component initialization
    useEffect(() => {
        const hasUserConsent = getLocalStorage("cookie_consent", null);
        
        // If no consent value stored yet, show the banner immediately
        if (hasUserConsent === null) {
            setCookiesVisible(true);
        } else {
            // If we have a stored preference, use it
            setCookieConsent(hasUserConsent === 'granted');
        }
    }, []);


    // While someone types in a form field the button steps aside on phones, so it
    // never covers the field (shop audit S14)
    const [typing, setTyping] = useState<boolean>(false);
    useEffect(() => {
        const isField = (target: EventTarget | null) =>
            target instanceof HTMLElement &&
            target.matches("textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])");
        const onFocusIn = (event: FocusEvent) => setTyping(isField(event.target));
        const onFocusOut = (event: FocusEvent) => setTyping(isField(event.relatedTarget));
        document.addEventListener("focusin", onFocusIn);
        document.addEventListener("focusout", onFocusOut);
        return () => {
            document.removeEventListener("focusin", onFocusIn);
            document.removeEventListener("focusout", onFocusOut);
        };
    }, []);

    // Update localStorage whenever consent changes
    useEffect(() => {
        const newValue = cookieConsent ? 'granted' : 'denied';
        
        // Only store the value if a choice has been made (banner was shown and interacted with)
        if (cookiesVisible === false) {
            setLocalStorage("cookie_consent", newValue);
        }
    }, [cookieConsent, cookiesVisible]);
    

    return (
      <>
       <div className="fixed left-0 bottom-0 z-50 font-poppins">
            {/* Advise  */}
            <div className={`fixed sm:left-4 bottom-24 sm:bottom-20 rounded-lg bg-[var(--surface-raised)] border border-[var(--border-subtle)] shadow-2xl w-full sm:w-1/2 xl:w-1/4 max-w-[450px] overflow-hidden transform transition-transform duration-300 ease-in-out ${cookiesVisible ? 'translate-y-0' : 'translate-y-full hidden'}`}>
                    <div className="relative overflow-hidden px-8 pt-8">
                        <div className="w-20 h-16 absolute -top-10 -right-10 text-[var(--color-primary-light)]">
                            <svg width="120" height="119" viewBox="0 0 120 119" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path opacity="0.3"
                                    d="M6.38128 49.1539C3.20326 32.893 13.809 17.1346 30.0699 13.9566L70.3846 6.07751C86.6455 2.89948 102.404 13.5052 105.582 29.7661L113.461 70.0808C116.639 86.3417 106.033 102.1 89.7724 105.278L49.4577 113.157C33.1968 116.335 17.4384 105.729 14.2604 89.4686L6.38128 49.1539Z"
                                    fill="currentColor"/>
                            </svg>
                        </div>
                    </div>

                {/* Text */}
                <div className="flex flex-col md:ml-12">
                    <div className="p-4">
                        <div className="text-2xl flex flex-col pb-4 text-[var(--text-primary)]">
                            <small>
                                <FormattedMessage
                                    id="cookies_small_text"
                                    description="Cookies Small Text" // Description should be a string literal
                                    defaultMessage="Your Privacy Matters" // Message should be a string literal
                                    />
                            </small>
                            <span className="block font-bold text-2xl">
                                <FormattedMessage
                                    id="cookies_heading"
                                    description="Cookies Heading" // Description should be a string literal
                                    defaultMessage="Cookie Preferences" // Message should be a string literal
                                    />
                            </span>
                        </div>
                        <div className="pb-4">
                            <p className="text-[var(--text-muted)]">
                                <FormattedMessage
                                    id="cookies_description"
                                    description="Cookies Description" // Description should be a string literal
                                    defaultMessage="We use cookies to enhance your browsing experience, analyze site traffic, and personalize content. Necessary cookies enable core functionality while optional cookies help us improve our services. By clicking 'Accept All', you consent to our use of cookies as described in our Privacy Policy." // Message should be a string literal
                                    />
                            </p>
                            <p className="mt-5">
                                <Link 
                                    href="/privacy-policy" 
                                    className="text-[var(--text-primary)] underline underline-offset-2 hover:no-underline"
                                    onClick={() => setCookiesVisible(false)}
                                    prefetch={false}
                                >
                                    <FormattedMessage
                                        id="cookies_privacy_link"
                                        description="Privacy Policy Link" 
                                        defaultMessage="Read our Privacy Policy for more information"
                                    />
                                </Link>
                            </p>
                        </div>
                    </div>

                </div>

                {/* Button */}
                <div className="w-full flex justify-center items-center border-t border-solid border-[var(--border-subtle)]">
                    <button 
                        className="border-r border-[var(--border-subtle)] flex-1 px-4 py-3 text-[var(--text-on-primary)] bg-[var(--color-primary-deep)] hover:brightness-110 duration-150" 
                        onClick={() => { 
                            setCookieConsent(false); 
                            setCookiesVisible(false);
                            // Remove any non-essential cookies when user declines
                            removeNonNecessaryCookies();
                        }}
                    >
                                                <FormattedMessage
                        id="cookies_deny_button"
                        description="Cookies Deny Button" // Description should be a string literal
                        defaultMessage="Necessary Only" // Message should be a string literal
                        />
                    </button>
                    <button 
                        className="flex-1 px-4 py-3 text-[#0a0a0a] bg-hit-pink-500 hover:brightness-110 duration-150" 
                        onClick={() => { 
                            setCookieConsent(true); 
                            setCookiesVisible(false);
                            // Additional code can be added here to set specific cookies when consent is granted
                        }}
                    >
                        <FormattedMessage
                            id="cookies_accept_button"
                            description="Cookies Accept Button" // Description should be a string literal
                            defaultMessage="Accept All" // Message should be a string literal
                        />
                    </button>
                </div>
            </div>

            {/* Floating button: opens and closes the cookie settings */}
            <button
                type="button"
                className={`${typing ? "hidden md:block" : "block"} fixed left-4 bottom-4 z-50 text-sm px-4 py-4 bg-[#004b8c] text-white rounded-full transition-all duration-300 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]`}
                onClick={() => setCookiesVisible(!cookiesVisible)}
                aria-label={intl.formatMessage({
                    id: "cookies-manage-preferences-aria",
                    description: "Manage Cookie Preferences",
                    defaultMessage: "Manage Cookie Preferences"
                })}
            >
                <FontAwesomeIcon icon={faFingerprint} size="2x" />
            </button>
       </div>
      </>
    );
  };
  
  export default CookiesBanner;