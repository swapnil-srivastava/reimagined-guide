/** Sent by the footer's fingerprint button, handled by CookiesBanner */
export const COOKIE_SETTINGS_EVENT = "cookie-settings:toggle";

export const toggleCookieSettings = () => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
