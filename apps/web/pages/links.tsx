import DownloadCountrySelect from '../components/DownloadCountrySelect';
import PriceNote from '../components/PriceNote';
import { useEffect, useState } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { FormattedMessage, useIntl } from 'react-intl';
import { GetStaticProps } from 'next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import CheckoutButton from '../components/CheckoutButton';
import { ConsentCheck, OrderTerms, privacyLink } from '../components/LegalNotes';
import { recordLinkClick, recordPageView } from '../lib/pageEvents';
import { createClient } from '@supabase/supabase-js';
import { formatFileSize } from '../lib/product/digital';
import {
  faCalendarCheck,
  faShoppingCart,
  faPlayCircle,
  faBriefcase,
  faEnvelope,
  faArrowRight,
  faExternalLinkAlt,
  faDownload,
} from '@fortawesome/free-solid-svg-icons';
import {
  faLinkedin,
  faGithub,
  faInstagram,
} from '@fortawesome/free-brands-svg-icons';

// ============================================================================
// TYPES
// ============================================================================

interface LinkItem {
  id: string;
  title: string;
  description: string;
  url: string;
  icon: typeof faCalendarCheck;
  isAffiliate: boolean;
  isPrimary: boolean;
}

interface DigitalProduct {
  id: string;
  name: string;
  price: number;
  file_format: string | null;
  file_size_bytes: number | null;
}

interface LinksPageProps {
  locale: string;
  digitalProducts: DigitalProduct[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

const PROFILE_IMAGE_URL =
  'https://dbydvpdhbaqudqqjteoq.supabase.co/storage/v1/object/sign/avatars/profile.png?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1cmwiOiJhdmF0YXJzL3Byb2ZpbGUucG5nIiwiaWF0IjoxNzIyMDMzMzMwLCJleHAiOjIwMzczOTMzMzB9.2fCp8-hDw_e05QacUp-MRSDYVp08Z-4TJzJ8RJqmyKo';

// "My Tech Gear" shows only when NEXT_PUBLIC_TECH_GEAR_URL is set in Vercel
// (e.g. your Amazon storefront link). Empty or unset hides the row. The
// value is read at build time, so redeploy after changing it.
const TECH_GEAR_URL = (process.env.NEXT_PUBLIC_TECH_GEAR_URL || '').trim();

const ALL_LINKS: LinkItem[] = [
  {
    id: 'consultation',
    title: 'Book 1:1 Call',
    description: 'Schedule a personal consultation with me',
    url: '#',
    icon: faCalendarCheck,
    isAffiliate: false,
    isPrimary: true,
  },
  {
    id: 'website-pricing',
    title: 'Website Development',
    description: 'Custom website solutions & pricing',
    url: '/pricing',
    icon: faBriefcase,
    isAffiliate: false,
    isPrimary: false,
  },
  {
    id: 'digital-downloads',
    title: 'Digital Downloads',
    description: 'Wallpapers & files, sent to your inbox',
    url: '/products?category=downloads',
    icon: faDownload,
    isAffiliate: false,
    isPrimary: false,
  },
  {
    id: 'affiliate-gear',
    title: 'My Tech Gear',
    description: 'Tools & gadgets I use daily (Amazon)',
    url: TECH_GEAR_URL,
    icon: faShoppingCart,
    isAffiliate: true,
    isPrimary: false,
  },
  {
    id: 'youtube-latest',
    title: 'Latest YouTube Video',
    description: 'Watch my newest tech content',
    url: 'https://youtube.com/@srivastava-swapnil?si=s_N9hiut8vZX1KRW',
    icon: faPlayCircle,
    isAffiliate: false,
    isPrimary: false,
  },
];

const LINKS = ALL_LINKS.filter((link) => link.id !== 'affiliate-gear' || TECH_GEAR_URL.startsWith('https://'));

const SOCIAL_LINKS = [
  {
    id: 'linkedin',
    url: 'https://www.linkedin.com/in/swapnilsrivastava',
    icon: faLinkedin,
    label: 'LinkedIn',
  },
  {
    id: 'github',
    url: 'https://github.com/swapnil-srivastava',
    icon: faGithub,
    label: 'GitHub',
  },
  {
    id: 'instagram',
    url: 'https://www.instagram.com/swapnilsrivastava',
    icon: faInstagram,
    label: 'Instagram',
  },
];

// ============================================================================
// JSON-LD STRUCTURED DATA
// ============================================================================

const jsonLdData = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: {
    '@type': 'Person',
    name: 'Swapnil Srivastava',
    alternateName: 'swapnilsrivastava',
    description:
      'Architect & Full Stack Engineer. Building modern web applications with Next.js, React, TypeScript, Spring Boot, Apache Kafka, and cloud technologies (GCP, Azure, AWS). Specialized in solutions architecture, microservices, and end-to-end development.',
    url: 'https://swapnilsrivastava.eu',
    image: PROFILE_IMAGE_URL,
    sameAs: [
      'https://www.linkedin.com/in/swapnilsrivastava',
      'https://github.com/swapnil-srivastava',
      'https://www.instagram.com/swapnilsrivastava',
      'https://youtube.com/@srivastava-swapnil',
    ],
    jobTitle: 'Architect & Full Stack Engineer',
    worksFor: {
      '@type': 'Organization',
      name: 'Tech Industry',
    },
    knowsAbout: [
      'Next.js',
      'TypeScript',
      'React',
      'Node.js',
      'Spring Boot',
      'Apache Kafka',
      'Google Cloud Platform',
      'Microsoft Azure',
      'Amazon Web Services',
      'Cloud Architecture',
      'Full Stack Development',
      'Solutions Architecture',
      'Web Development',
      'Software Engineering',
      'Microservices',
    ],
  },
};

const webPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Swapnil Srivastava - Architect & Full Stack Engineer | Links',
  description:
    'Connect with Swapnil Srivastava. Book consultations, explore tech recommendations, watch latest videos, and view portfolio.',
  url: 'https://swapnilsrivastava.eu/links',
  inLanguage: 'en-US',
  isPartOf: {
    '@type': 'WebSite',
    name: "Swapnil's Odyssey",
    url: 'https://swapnilsrivastava.eu',
  },
  breadcrumb: {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://swapnilsrivastava.eu',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Links',
        item: 'https://swapnilsrivastava.eu/links',
      },
    ],
  },
  potentialAction: {
    '@type': 'ReadAction',
    target: 'https://swapnilsrivastava.eu/links',
  },
};

// ============================================================================
// ANALYTICS HELPER
// ============================================================================

// Saved per visitor and day (see pages/api/views/event.ts). Every LINKS and
// SOCIAL_LINKS item is counted under its own id, so give new links a unique id
// and keep it stable: renaming an id starts its count again.
const trackLinkClick = (linkId: string) => {
  recordLinkClick('links', linkId);
};

// ============================================================================
// SSG: STATIC SITE GENERATION
// ============================================================================

// Downloads you can buy straight from this page. Read at build time and
// every hour after (revalidate). Saving a product in the admin forms also
// rebuilds the page at once (pages/api/admin/refresh-links.ts).
async function loadDigitalProducts(): Promise<DigitalProduct[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const { data, error } = await createClient(url, key, { auth: { persistSession: false } })
      .from('products')
      .select('id, name, price, file_format, file_size_bytes')
      .eq('kind', 'digital')
      .eq('hidden', false)
      .gt('stock', 0)
      .order('created_at', { ascending: false })
      .limit(3);
    if (error) throw error;
    return (data ?? []) as DigitalProduct[];
  } catch (error) {
    console.error('links: digital products not loaded', error);
    return [];
  }
}

export const getStaticProps: GetStaticProps<LinksPageProps> = async ({ locale }) => {
  return {
    props: {
      locale: locale || 'en-US',
      digitalProducts: await loadDigitalProducts(),
    },
    revalidate: 3600, // Revalidate every hour for fresh content
  };
};

// ============================================================================
// COMPONENT
// ============================================================================

export default function LinksPage({ locale, digitalProducts = [] }: LinksPageProps) {
  // en-US is the default locale and has no prefix
  const pageUrl = `https://swapnilsrivastava.eu${locale && locale !== 'en-US' ? `/${locale}` : ''}/links`;
  const intl = useIntl();
  const [email, setEmail] = useState('');
  // Honeypot: hidden from people, filled in by bots
  const [website, setWebsite] = useState('');
  const [consent, setConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);

  useEffect(() => {
    recordPageView('links');
  }, []);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubscribeError(null);

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website, consent, locale, source: 'links' }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error || 'subscribe failed');
      }
      setSubmitted(true);
      setEmail('');
      setConsent(false);
    } catch (error: any) {
      setSubscribeError(
        error?.message && error.message !== 'subscribe failed'
          ? error.message
          : intl.formatMessage({
              id: 'links-subscribe-error',
              description: 'Newsletter signup failed',
              defaultMessage: 'Something went wrong. Please try again.',
            })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* SEO Meta Tags */}
      <Head>
        <title>Swapnil Srivastava | Links - Architect & Full Stack Engineer</title>
        <meta
          name="description"
          content="Connect with Swapnil Srivastava - Architect & Full Stack Engineer specializing in Next.js, React, TypeScript, Spring Boot, Apache Kafka, and Cloud Solutions (GCP, Azure, AWS). Book 1:1 consultations, explore recommended tech gear, watch latest development tutorials, and view portfolio projects."
        />
        <meta name="robots" content="index, follow" />
        <meta name="author" content="Swapnil Srivastava" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" content="#00539c" />

        {/* Keywords for SEO */}
        <meta
          name="keywords"
          content="Swapnil Srivastava, Architect, Full Stack Engineer, Solutions Architect, Next.js, TypeScript, React, Spring Boot, Apache Kafka, GCP, Azure, AWS, Cloud Platform, Web Development, Software Engineering, Tech Consultation, Microservices"
        />

        {/* Open Graph */}
        <meta property="og:type" content="profile" />
        <meta property="og:title" content="Swapnil Srivastava | Links - Architect & Full Stack Engineer" />
        <meta
          property="og:description"
          content="Connect with Swapnil Srivastava - Architect & Full Stack Engineer. Book consultations, explore tech gear, and view portfolio."
        />
        <meta property="og:image" content={PROFILE_IMAGE_URL} />
        <meta property="og:image:secure_url" content={PROFILE_IMAGE_URL} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="400" />
        <meta property="og:image:height" content="400" />
        <meta property="og:image:alt" content="Swapnil Srivastava - Architect & Full Stack Engineer" />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:site_name" content="Swapnil's Odyssey" />
        <meta property="og:locale" content={locale} />
        <meta property="profile:first_name" content="Swapnil" />
        <meta property="profile:last_name" content="Srivastava" />
        <meta property="profile:username" content="swapnilsrivastava" />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="@swapnilsrivas" />
        <meta name="twitter:creator" content="@swapnilsrivas" />
        <meta name="twitter:title" content="Swapnil Srivastava | Links" />
        <meta
          name="twitter:description"
          content="Connect with Swapnil Srivastava - Architect & Full Stack Engineer."
        />
        <meta name="twitter:image" content={PROFILE_IMAGE_URL} />
        <meta name="twitter:image:alt" content="Swapnil Srivastava - Architect & Full Stack Engineer" />

        {/* Additional SEO */}
        <link rel="canonical" href={pageUrl} />
        <link rel="alternate" hrefLang="en" href="https://swapnilsrivastava.eu/links" />
        <link rel="alternate" hrefLang="de" href="https://swapnilsrivastava.eu/de-DE/links" />
        <link rel="alternate" hrefLang="fr" href="https://swapnilsrivastava.eu/fr-FR/links" />
        <link rel="alternate" hrefLang="hi" href="https://swapnilsrivastava.eu/hi-IN/links" />
        <link rel="alternate" hrefLang="x-default" href="https://swapnilsrivastava.eu/links" />

        {/* Preconnect to external domains */}
        <link rel="preconnect" href="https://youtube.com" />
        <link rel="dns-prefetch" href="https://www.linkedin.com" />
        <link rel="dns-prefetch" href="https://github.com" />
        <link rel="dns-prefetch" href="https://www.instagram.com" />

        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
        />
      </Head>

      {/* Main Container */}
      <main className="font-poppins min-h-screen bg-blog-white dark:bg-fun-blue-500 flex flex-col items-center px-4 py-8 sm:py-12 pb-24 text-blog-black dark:text-blog-white">
        {/* Hero Section */}
        <section className="flex flex-col items-center text-center mb-6 animate-fadeIn">
          {/* Profile Image */}
          <div className="relative w-[120px] h-[120px] mb-4">
            <Image
              src={PROFILE_IMAGE_URL}
              alt="Swapnil Srivastava - Architect and Full Stack Engineer"
              fill
              priority
              className="rounded-full object-cover ring-4 ring-hit-pink-500 dark:ring-caribbean-green-500 shadow-lg hover:ring-[6px] transition-all duration-300"
              sizes="120px"
            />
          </div>

          {/* Name */}
          <h1 className="text-2xl sm:text-3xl font-bold text-blog-black dark:text-blog-white mb-2">
            Swapnil Srivastava
          </h1>

          {/* Bio */}
          <p className="text-blog-black dark:text-blog-white text-sm sm:text-base max-w-xs leading-relaxed mb-2">
            <FormattedMessage
              id="links-bio-line1"
              description="Bio first line"
              defaultMessage="Architect & Full Stack Engineer"
            />
            <br />
            <FormattedMessage
              id="links-bio-line2"
              description="Bio second line"
              defaultMessage="Building modern web experiences with passion"
            />
          </p>
          <p className="text-blog-black dark:text-blog-white text-xs sm:text-sm max-w-sm leading-relaxed">
            <FormattedMessage
              id="links-bio-line3"
              description="Bio third line"
              defaultMessage="Next.js • React • Spring Boot • Kafka • GCP • Azure • AWS"
            />
          </p>
        </section>

        {/* Links Stack */}
        <section className="w-full max-w-md flex flex-col gap-2 sm:gap-3 mb-8" aria-label="Quick Links">
          <h2 className="sr-only">
            <FormattedMessage
              id="links-section-heading"
              description="Links section heading for screen readers"
              defaultMessage="Quick Access Links"
            />
          </h2>
          {LINKS.map((link, index) => {
            // Special handling for consultation link with CheckoutButton
            if (link.id === 'consultation') {
              return (
                <div
                  key={link.id}
                  className={`
                    flex flex-col sm:flex-row sm:items-center gap-4 w-full p-4 rounded-xl
                    transition-all duration-300 transform motion-safe:hover:scale-[1.02]
                    drop-shadow-lg hover:drop-shadow-xl
                    bg-gradient-to-r from-hit-pink-500 to-hit-pink-600 hover:from-hit-pink-600 hover:to-hit-pink-700 text-blog-black
                  `}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {/* Icon and Text Content - Grouped on Mobile */}
                  <div className="flex items-center gap-4 flex-1">
                    {/* Icon */}
                    <div
                      className={`
                        flex items-center justify-center w-12 h-12 rounded-full flex-shrink-0
                        bg-white/20 text-[#0a0a0a]
                      `}
                    >
                      <FontAwesomeIcon icon={link.icon} className="w-5 h-5" />
                    </div>

                    {/* Text Content */}
                    <div className="flex-1 text-left">
                      <h2 className="font-semibold text-base text-[#0a0a0a]">
                        <FormattedMessage
                          id={`links-${link.id}-title`}
                          description={`Link title for ${link.id}`}
                          defaultMessage={link.title}
                        />
                      </h2>
                      <p className="text-sm text-[#0a0a0a]/70">
                        <FormattedMessage
                          id={`links-${link.id}-description`}
                          description={`Link description for ${link.id}`}
                          defaultMessage={link.description}
                        />
                      </p>
                    </div>
                  </div>

                  {/* CheckoutButton - Full Width on Mobile */}
                  <div
                    className="w-full sm:w-auto sm:flex-shrink-0"
                    onClickCapture={() => trackLinkClick(link.id)}
                  >
                    <CheckoutButton priceId={'price_1PepBzRomQdDoc7IMPkYqS78'} />
                    <OrderTerms className="text-gray-700 sm:max-w-[14rem]" />
                  </div>
                </div>
              );
            }

            // Downloads: buy straight from here, the same way as the 1:1 call
            // (captcha, guest account, Stripe). Priced on the server.
            if (link.id === 'digital-downloads' && digitalProducts.length > 0) {
              return (
                <DigitalDownloadsCard
                  key={link.id}
                  link={link}
                  products={digitalProducts}
                  delayMs={index * 100}
                />
              );
            }

            const isExternal = link.url.startsWith('http');
                const linkProps = {
              href: link.url,
              onClick: (e: React.MouseEvent) => {
                trackLinkClick(link.id);
                if (link.id === 'consultation') {
                  e.preventDefault();
                }
              },
              className: `
                flex items-center gap-4 w-full p-4 rounded-xl
                transition-all duration-300 transform motion-safe:hover:scale-[1.02]
                drop-shadow-lg hover:drop-shadow-xl
                ${
                  link.isPrimary
                    ? 'bg-gradient-to-r from-hit-pink-500 to-hit-pink-600 hover:from-hit-pink-600 hover:to-hit-pink-700 text-blog-black'
                    : 'bg-white card--white dark:bg-fun-blue-600 text-blog-black dark:text-blog-white hover:brightness-110'
                }
              `,
              style: { animationDelay: `${index * 100}ms` },
            };

            const linkContent = (
              <>
                {/* Icon */}
                <div
                  className={`
                    flex items-center justify-center w-12 h-12 rounded-full flex-shrink-0
                    ${
                      link.isPrimary
                        ? 'bg-white/20 text-blog-black'
                        : 'bg-fun-blue-100 dark:bg-fun-blue-700 text-fun-blue-600 dark:text-caribbean-green-400'
                    }
                  `}
                >
                  <FontAwesomeIcon icon={link.icon} className="w-5 h-5" />
                </div>

                {/* Text Content */}
                <div className="flex-1 text-left">
                  <h2
                    className={`font-semibold text-base ${link.isPrimary ? 'text-blog-black' : ''}`}
                  >
                    <FormattedMessage
                      id={`links-${link.id}-title`}
                      description={`Link title for ${link.id}`}
                      defaultMessage={link.title}
                    />
                  </h2>
                  <p
                    className={`text-sm ${
                      link.isPrimary
                        ? 'text-blog-black/70'
                        : 'text-gray-500 dark:text-blog-white'
                    }`}
                  >
                    <FormattedMessage
                      id={`links-${link.id}-description`}
                      description={`Link description for ${link.id}`}
                      defaultMessage={link.description}
                    />
                  </p>
                </div>

                {/* Arrow Icon */}
                <FontAwesomeIcon
                  icon={isExternal ? faExternalLinkAlt : faArrowRight}
                  className={`w-4 h-4 flex-shrink-0 ${
                    link.isPrimary
                      ? 'text-blog-black/60'
                      : 'text-gray-400 dark:text-blog-white'
                  }`}
                />
              </>
            );

            // External links with proper rel attributes
            if (isExternal) {
              return (
                <a
                  key={link.id}
                  {...linkProps}
                  target="_blank"
                  rel={
                    link.isAffiliate
                      ? 'noopener noreferrer nofollow'
                      : 'noopener noreferrer'
                  }
                >
                  {linkContent}
                </a>
              );
            }

            // Internal links using Next.js Link
            return (
              <Link key={link.id} {...linkProps}>
                {linkContent}
              </Link>
            );
          })}
        </section>

        {/* Lead Magnet Section */}
        <section className="w-full max-w-md mb-8" aria-labelledby="newsletter-heading">
          <div className="bg-white card--white dark:bg-fun-blue-600 rounded-xl p-6 drop-shadow-lg hover:drop-shadow-xl transition-all duration-300 border-l-4 border-caribbean-green-500">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-caribbean-green-100 dark:bg-caribbean-green-900/30">
                <FontAwesomeIcon
                  icon={faEnvelope}
                  className="w-5 h-5 text-caribbean-green-600 dark:text-caribbean-green-400"
                />
              </div>
              <div>
                <h3 id="newsletter-heading" className="font-semibold text-blog-black dark:text-blog-white text-base">
                  <FormattedMessage
                    id="links-lead-magnet-title"
                    description="Lead magnet section title"
                    defaultMessage="Get Weekly Tech Insights"
                  />
                </h3>
                <p className="text-sm text-gray-500 dark:text-blog-white">
                  <FormattedMessage
                    id="links-lead-magnet-subtitle"
                    description="Lead magnet section subtitle"
                    defaultMessage="Weekly tech insights, no spam"
                  />
                </p>
              </div>
            </div>

            {!submitted ? (
              <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
                {/* Honeypot: off-screen and skipped by keyboard and screen readers */}
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="absolute -left-[9999px] w-px h-px opacity-0"
                />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={intl.formatMessage({
                    id: 'links-email-placeholder',
                    description: 'Email input placeholder',
                    defaultMessage: 'Enter your email',
                  })}
                  required
                  aria-label={intl.formatMessage({
                    id: 'links-email-input-label',
                    description: 'Email input accessibility label',
                    defaultMessage: 'Email address for newsletter subscription',
                  })}
                  className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-fun-blue-700 
                           text-blog-black dark:text-blog-white 
                           placeholder-gray-400 dark:placeholder-gray-500
                           border border-gray-200 dark:border-fun-blue-500
                           focus:outline-none focus:ring-2 focus:ring-caribbean-green-500 
                           focus:border-transparent transition-all duration-200"
                />
                <ConsentCheck checked={consent} onChange={setConsent} className="text-blog-black">
                  <FormattedMessage
                    id="links-newsletter-consent"
                    description="Newsletter sign-up: consent, required"
                    defaultMessage="I am 16 or older and want the newsletter by email. I can unsubscribe at any time with the link in every email. More in the <link>privacy policy</link>."
                    values={{ link: privacyLink }}
                  />
                </ConsentCheck>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-label={intl.formatMessage({
                    id: 'links-subscribe-button-label',
                    description: 'Subscribe button accessibility label',
                    defaultMessage: 'Subscribe to weekly newsletter',
                  })}
                  className="font-poppins w-full bg-caribbean-green-500 hover:bg-caribbean-green-600 
                           text-blog-black font-semibold py-3 px-4 rounded-lg
                           transition-all duration-200 hover:brightness-110
                           focus:outline-none focus:ring-2 focus:ring-caribbean-green-400 focus:ring-offset-2
                           disabled:opacity-50 disabled:cursor-not-allowed
                           flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="animate-spin w-5 h-5 border-2 border-blog-black border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <FormattedMessage
                        id="links-subscribe-button"
                        description="Subscribe button text"
                        defaultMessage="Subscribe Free"
                      />
                      <FontAwesomeIcon icon={faArrowRight} className="w-4 h-4" />
                    </>
                  )}
                </button>
                {subscribeError && (
                  <p role="alert" className="text-sm text-red-600">
                    {subscribeError}
                  </p>
                )}
              </form>
            ) : (
              <div className="text-center py-4" role="status">
                <p className="text-caribbean-green-600 dark:text-caribbean-green-400 font-semibold">
                  <FormattedMessage
                    id="links-subscribe-check-inbox"
                    description="Shown after signing up: a confirmation email was sent"
                    defaultMessage="Almost done! Check your inbox and click the link to confirm."
                  />
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Social Links Footer */}
        <nav className="flex items-center justify-center gap-4 sm:gap-6 mb-12" aria-label="Social Media Links">
          {SOCIAL_LINKS.map((social) => (
            <a
              key={social.id}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackLinkClick(`social_${social.id}`)}
              aria-label={intl.formatMessage({
                id: `links-social-${social.id}-label`,
                description: `Social link label for ${social.label}`,
                defaultMessage: `Follow on ${social.label}`,
              })}
              className="w-14 h-14 flex items-center justify-center rounded-full
                       bg-white card--white dark:bg-fun-blue-600 
                       text-gray-600 dark:text-blog-white
                       hover:text-fun-blue-500 dark:hover:text-caribbean-green-400
                       drop-shadow-lg hover:drop-shadow-xl
                       transition-all duration-300 motion-safe:hover:scale-110"
            >
              <FontAwesomeIcon icon={social.icon} className="w-6 h-6" />
            </a>
          ))}
        </nav>

        {/* Attribution */}
        <p className="text-xs text-blog-black opacity-70 mb-8">
          <FormattedMessage
            id="links-attribution"
            description="Page attribution"
            defaultMessage="swapnilsrivastava.eu"
          />
        </p>
      </main>
    </>
  );
}

// ============================================================================
// DIGITAL DOWNLOADS CARD
// ============================================================================

function DigitalDownloadsCard({ link, products, delayMs }: { link: LinkItem; products: DigitalProduct[]; delayMs: number }) {
  return (
    <div
      className="flex flex-col gap-3 w-full p-4 rounded-xl drop-shadow-lg bg-white card--white text-blog-black"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center justify-center w-12 h-12 rounded-full flex-shrink-0 bg-fun-blue-100 text-fun-blue-600">
          <FontAwesomeIcon icon={link.icon} className="w-5 h-5" />
        </div>
        <div className="flex-1 text-left">
          <h2 className="font-semibold text-base">
            <FormattedMessage id={`links-${link.id}-title`} description={`Link title for ${link.id}`} defaultMessage={link.title} />
          </h2>
          <p className="text-sm text-gray-600">
            <FormattedMessage id={`links-${link.id}-description`} description={`Link description for ${link.id}`} defaultMessage={link.description} />
          </p>
        </div>
      </div>

      {products.map((product) => (
        <DigitalBuyRow key={product.id} product={product} />
      ))}

      <Link
        href={link.url}
        onClick={() => trackLinkClick(link.id)}
        className="self-start inline-flex items-center gap-2 text-sm font-medium underline underline-offset-2 py-2"
      >
        <FormattedMessage id="links-digital-downloads-see-all" description="Link from the links page to all downloads in the shop" defaultMessage="See all downloads" />
        <FontAwesomeIcon icon={faArrowRight} className="w-3 h-3" />
      </Link>
    </div>
  );
}

function DigitalBuyRow({ product }: { product: DigitalProduct }) {
  const intl = useIntl();
  const [waiver, setWaiver] = useState(false);
  const [country, setCountry] = useState('');
  const ready = waiver && country !== '';
  const price = intl.formatNumber(product.price, { style: 'currency', currency: 'EUR' });
  const facts = [product.file_format, formatFileSize(product.file_size_bytes)].filter(Boolean).join(' · ');
  const tickId = `links-waiver-${product.id}`;

  return (
    <div className="rounded-lg border border-gray-200 p-3 flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <Link href={`/product-detail/${product.id}`} className="font-medium hover:underline underline-offset-2">
          {product.name}
        </Link>
        <span className="font-semibold whitespace-nowrap">{price}</span>
      </div>
      <PriceNote className="text-xs text-gray-600" />
      {facts && <p className="text-xs text-gray-600">{facts}</p>}
      <DownloadCountrySelect
        value={country}
        onChange={setCountry}
        className="text-xs text-gray-700"
        selectClassName="border-gray-300 bg-white text-gray-900"
      />
      <label htmlFor={tickId} className="flex items-start gap-2 text-xs text-gray-700 cursor-pointer">
        <input
          id={tickId}
          type="checkbox"
          checked={waiver}
          onChange={(e) => setWaiver(e.target.checked)}
          className="mt-0.5 h-5 w-5 flex-shrink-0 accent-fun-blue-600"
        />
        <span>
          <FormattedMessage
            id="checkout-withdrawal-waiver"
            description="Checkbox the buyer must tick before buying a download (EU digital content rule)"
            defaultMessage="I want my download straight away. I agree that it starts before the 14-day withdrawal period ends, and I understand that I lose my right of withdrawal once it starts."
          />
        </span>
      </label>
      <div className="w-full" onClickCapture={() => ready && trackLinkClick('digital-downloads-buy')}>
        <CheckoutButton
          items={[{ id: product.id, quantity: 1 }]}
          withdrawalWaiver={waiver}
          downloadCountry={country}
          disabled={!ready}
          text={intl.formatMessage(
            { id: 'links-digital-downloads-buy', description: 'Buy button for a download on the links page', defaultMessage: 'Buy {price}' },
            { price }
          )}
        />
        <OrderTerms className="text-gray-700" />
      </div>
    </div>
  );
}
