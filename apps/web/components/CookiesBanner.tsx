'use client';

import { useEffect, useRef, useState } from "react";
import { faFingerprint } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { FormattedMessage, useIntl } from "react-intl";
import Link from 'next/link';
import { useRouter } from 'next/router';

import { removeOldConsentData, useConsent } from "../lib/consent";
import ConsentChoices from "./ConsentChoices";

const CookiesBanner = () => {
    const intl = useIntl();
    const consent = useConsent();
    // Rendered in the browser only (see _app.tsx), so the choice is known here
    const [visible, setVisible] = useState<boolean>(consent === null);
    const panelRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(removeOldConsentData, []);

    // A choice made elsewhere (settings page, another tab) closes the banner
    useEffect(() => {
        if (consent) setVisible(false);
    }, [consent]);

    // The settings page shows the same choices itself
    const { pathname } = useRouter();
    useEffect(() => {
        if (pathname === "/user-preferences") setVisible(false);
    }, [pathname]);

    // Closing without a choice saves nothing, so the banner returns next visit
    const toggle = () => {
        if (!visible) requestAnimationFrame(() => panelRef.current?.focus());
        setVisible(!visible);
    };
    const close = () => {
        setVisible(false);
        buttonRef.current?.focus();
    };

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

    return (
      <>
       <div className="fixed left-0 bottom-0 z-50 font-poppins">
            {visible && (
                <div
                    ref={panelRef}
                    role="dialog"
                    aria-labelledby="consent-heading"
                    tabIndex={-1}
                    onKeyDown={(event) => { if (event.key === "Escape") close(); }}
                    className="fixed inset-x-2 sm:left-4 sm:right-auto bottom-24 max-h-[calc(100vh-8rem)] sm:w-[420px] overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 shadow-2xl focus:outline-none"
                >
                    <h2 id="consent-heading" className="text-xl text-[var(--text-primary)]">
                        <FormattedMessage id="consent-heading" description="Heading of the privacy banner" defaultMessage="Your privacy" />
                    </h2>
                    <p className="my-3 text-sm text-[var(--text-primary)]">
                        <FormattedMessage
                            id="consent-body"
                            description="Privacy banner text"
                            defaultMessage="This site stores only what it needs to work. A few pages can also show content from Giphy and Spotify. May that load without asking each time? You can change this whenever you like with the fingerprint button."
                        />{" "}
                        <Link href="/privacy-policy" prefetch={false} className="underline underline-offset-2 hover:no-underline">
                            <FormattedMessage id="consent-privacy-link" description="Link to the privacy policy in the privacy banner" defaultMessage="Privacy policy" />
                        </Link>
                    </p>
                    <ConsentChoices open={consent !== null} onSaved={close} />
                </div>
            )}

            {/* Floating button: opens and closes the cookie settings */}
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={visible}
                className={`${typing ? "hidden md:block" : "block"} fixed left-4 bottom-4 z-50 text-sm px-4 py-4 bg-[#004b8c] text-white rounded-full transition-all duration-300 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]`}
                onClick={toggle}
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