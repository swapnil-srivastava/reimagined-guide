'use client';

import Link from 'next/link';
import { FormattedMessage } from 'react-intl';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faGlobe, faShield, faCog, faFingerprint } from '@fortawesome/free-solid-svg-icons';

import { toggleCookieSettings } from '../lib/cookies/cookieSettings';

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]';
const linkClass = `inline-flex items-center gap-2 min-h-[44px] text-sm text-[var(--text-primary)] underline-offset-4 hover:underline rounded ${focusRing}`;

export default function Footer() {
  return (
    <footer className="mt-auto w-full font-poppins bg-blog-white text-[var(--text-primary)] border-t border-[var(--border-subtle)]">
      <div className="px-4 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <nav className="flex flex-wrap items-center justify-center gap-x-6">
            <Link href="/privacy-policy" className={linkClass}>
              <FontAwesomeIcon icon={faShield} className="w-4 h-4" />
              <FormattedMessage
                id="footer.privacy-policy"
                description="Privacy Policy link"
                defaultMessage="Privacy"
              />
            </Link>

            <Link href="/user-preferences" className={linkClass}>
              <FontAwesomeIcon icon={faCog} className="w-4 h-4" />
              <FormattedMessage
                id="footer.preferences"
                description="User preferences link"
                defaultMessage="Settings"
              />
            </Link>

            <Link href="/#technology" className={linkClass}>
              <FontAwesomeIcon icon={faGlobe} className="w-4 h-4" />
              <FormattedMessage
                id="footer.technology"
                description="Technology stack link"
                defaultMessage="Tech"
              />
            </Link>
          </nav>

          <div className="flex flex-col items-center gap-1 text-xs text-[var(--text-muted)] sm:items-end">
            <p>
              &copy; {new Date().getFullYear()} swapnilsrivastava.eu •{' '}
              <FormattedMessage
                id="footer.rights"
                description="All rights reserved text"
                defaultMessage="All rights reserved"
              />
            </p>
            <p className="flex items-center gap-1">
              <FormattedMessage
                id="footer.built-with-love"
                description="Built with love message"
                defaultMessage="Built with"
              />
              <FontAwesomeIcon
                icon={faHeart}
                className="text-red-500 animate-pulse motion-reduce:animate-none w-3 h-3"
              />
              <FormattedMessage
                id="footer.by-swapnil"
                description="By Swapnil Srivastava"
                defaultMessage="by Swapnil Srivastava"
              />
            </p>
          </div>
        </div>
      </div>

      {/* Bottom row: cookie settings on the left. The right side stays empty
          because the fixed Buy me a coffee button rests there (BuyMeCoffee.tsx). */}
      <div className="flex items-center min-h-[4.5rem] px-4 py-3 pr-52">
        <button
          type="button"
          onClick={toggleCookieSettings}
          className={`inline-flex items-center gap-2 font-poppins font-normal text-sm text-left rounded-full ${focusRing}`}
        >
          <span className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-[#004b8c] text-white">
            <FontAwesomeIcon icon={faFingerprint} size="lg" />
          </span>
          <FormattedMessage
            id="footer.cookies"
            description="Footer: opens the cookie settings"
            defaultMessage="Cookie settings"
          />
        </button>
      </div>
    </footer>
  );
}
