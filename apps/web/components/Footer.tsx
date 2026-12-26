'use client';

import Link from 'next/link';
import { defineMessage, defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faGlobe, faCog, faRotateLeft } from '@fortawesome/free-solid-svg-icons';

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]';
const linkClass = `inline-flex items-center gap-2 min-h-[44px] text-sm text-[var(--text-primary)] underline-offset-4 hover:underline rounded ${focusRing}`;

const labels = defineMessages({
  impressum: { id: 'footer.impressum', description: 'Footer link to the legal notice; keep the word Impressum', defaultMessage: 'Impressum' },
  privacy: { id: 'footer.privacy-policy', description: 'Privacy Policy link', defaultMessage: 'Privacy' },
  cookies: { id: 'footer.cookies', description: 'Footer link to the cookie list', defaultMessage: 'Cookies' },
  terms: { id: 'footer.terms', description: 'Footer link to the terms and conditions', defaultMessage: 'Terms' },
  withdrawal: { id: 'footer.withdrawal', description: 'Footer link to the right of withdrawal', defaultMessage: 'Right of withdrawal' },
  refunds: { id: 'footer.refunds', description: 'Footer link to refunds and cancellation', defaultMessage: 'Refunds' },
  credits: { id: 'footer.credits', description: 'Footer link to licences and credits', defaultMessage: 'Licences' },
});

const withdrawLabel = defineMessage({
  id: 'withdraw-title',
  description: 'Withdrawal function: page title, footer button and link on an order. The law asks for this wording; German: Vertrag widerrufen',
  defaultMessage: 'Withdraw from contract',
});

const legalLinks = [
  { href: '/impressum', label: labels.impressum },
  { href: '/privacy-policy', label: labels.privacy },
  { href: '/cookies', label: labels.cookies },
  { href: '/terms', label: labels.terms },
  { href: '/withdrawal', label: labels.withdrawal },
  { href: '/refunds', label: labels.refunds },
  { href: '/credits', label: labels.credits },
];

export default function Footer() {
  const intl = useIntl();
  return (
    <footer className="mt-auto w-full font-poppins bg-blog-white text-[var(--text-primary)] border-t border-[var(--border-subtle)]">
      <div className="px-4 pt-4 sm:px-6 lg:px-8">
        <nav
          aria-label={intl.formatMessage({ id: 'footer.legal-nav', description: 'Name of the group of legal links in the footer', defaultMessage: 'Legal' })}
          className="mb-4 flex flex-wrap items-center justify-center gap-x-5 border-b pb-4 border-[var(--border-subtle)] sm:justify-start"
        >
          {legalLinks.map(({ href, label }) => (
            <Link key={href} href={href} prefetch={false} className={linkClass}>
              {intl.formatMessage(label)}
            </Link>
          ))}
          {/* The law (§ 356a BGB) wants this one to stand out and be on every page */}
          <Link href="/withdraw" prefetch={false} className={`group inline-flex min-h-[44px] items-center rounded-full text-sm ${focusRing}`}>
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-ink)] px-4 py-1.5 text-[color-mix(in_srgb,var(--bg-primary)_90%,black)] transition-opacity group-hover:opacity-90 motion-reduce:transition-none">
              <FontAwesomeIcon icon={faRotateLeft} className="w-3.5 h-3.5" />
              {intl.formatMessage(withdrawLabel)}
            </span>
          </Link>
        </nav>
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <nav className="flex flex-wrap items-center justify-center gap-x-6">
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

      {/* Free space where the two fixed buttons rest at the end of the page:
          cookie settings (left) and Buy me a coffee (right) */}
      <div className="h-24" aria-hidden="true" />
    </footer>
  );
}
