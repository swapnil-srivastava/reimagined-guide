import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { NextPage } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { FormattedMessage } from 'react-intl';

const PrivacyPolicy: NextPage = () => {
  return (
    <>
      <Head>
        <title>Privacy & Cookie Policy - swapnilsrivastava.eu</title>
        <meta name="description" content="Our privacy and cookie policy explains how we use cookies and process your data." />
      </Head>
      <div className="container mx-auto px-4 py-8 text-blog-black dark:text-blog-white bg-blog-white dark:bg-fun-blue-500 min-h-screen">
        <h1 className="text-3xl font-bold mb-6 text-blog-black dark:text-blog-white">
          <FormattedMessage
            id="privacy-policy-title"
            description="Privacy & Cookie Policy"
            defaultMessage="Privacy & Cookie Policy"
          />
        </h1>
        
        <section className="mb-8">
          <h2 className="text-2xl font-bold mb-4 dark:text-blog-white">
            <FormattedMessage
              id="privacy-policy-overview-title"
              description="Overview"
              defaultMessage="Overview"
            />
          </h2>
          <p className="mb-4 dark:text-blog-white">
            <FormattedMessage
              id="privacy-policy-overview-text"
              description="This Privacy & Cookie Policy explains how we collect, use, and protect your information when you visit our website. We are committed to ensuring the privacy and security of your data."
              defaultMessage="This Privacy & Cookie Policy explains how we collect, use, and protect your information when you visit our website. We are committed to ensuring the privacy and security of your data."
            />
          </p>
        </section>
        
        <section className="mb-8">
          <h2 className="text-2xl font-bold mb-4 dark:text-blog-white">Cookie Policy</h2>
          <p className="mb-4 dark:text-blog-white">
            Our website uses cookies to enhance your browsing experience. Here&apos;s how we use them:
          </p>
          
          <h3 className="text-xl font-semibold mb-2 dark:text-blog-white">Necessary Cookies</h3>
          <p className="mb-4 dark:text-blog-white">
            These cookies are essential for the website to function properly. They enable core 
            functionality such as security, account management, and session management. You cannot 
            disable these cookies through our system.
          </p>
          
          <table className="w-full border-collapse mb-6">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700">
                <th className="border p-2 text-left dark:border-gray-600">Name</th>
                <th className="border p-2 text-left dark:border-gray-600">Purpose</th>
                <th className="border p-2 text-left dark:border-gray-600">Duration</th>
              </tr>
            </thead>
            <tbody>
              <tr className="dark:bg-gray-800">
                <td className="border p-2 dark:border-gray-600">sb-access-token</td>
                <td className="border p-2 dark:border-gray-600">Supabase authentication</td>
                <td className="border p-2 dark:border-gray-600">Session</td>
              </tr>
              <tr className="dark:bg-gray-800">
                <td className="border p-2 dark:border-gray-600">sb-refresh-token</td>
                <td className="border p-2 dark:border-gray-600">Supabase authentication refresh</td>
                <td className="border p-2 dark:border-gray-600">30 days</td>
              </tr>
            </tbody>
          </table>
          
          <h3 className="text-xl font-semibold mb-2 dark:text-blog-white">
            <FormattedMessage id="privacy.media_title" description="Privacy policy heading" defaultMessage="External Media" />
          </h3>
          <p className="mb-4 dark:text-blog-white">
            <FormattedMessage
              id="privacy.media_body"
              description="Privacy policy text on content from other companies and the saved choice"
              defaultMessage="Content from Giphy and Spotify loads only if you allow it. They then receive your IP address and may set their own cookies. Your choice is saved in this browser under the name “consent” for one year. The legal basis is your consent (Art. 6(1)(a) GDPR, § 25(1) TDDDG), which you can withdraw at any time."
            />
          </p>

          <h3 className="text-xl font-semibold mb-2 dark:text-blog-white">Managing Your Cookie Preferences</h3>
          <p className="dark:text-blog-white">
            You can change your cookie preferences at any time by clicking the round fingerprint
            button at the bottom left corner of any page.
          </p>

          <h3 className="text-xl font-semibold mt-6 mb-2 dark:text-blog-white">
            <FormattedMessage id="privacy.article_views_title" defaultMessage="Article View Counts" />
          </h3>
          <p className="dark:text-blog-white">
            <FormattedMessage
              id="privacy.article_views_body"
              defaultMessage="When you open an article, we count one view per reader per day. To tell readers apart without cookies, the server combines your IP address with a key that changes every day and stores only the resulting one-way hash. Your IP address is never stored, the hash can't be linked to you or across days, and view records are deleted after 90 days."
            />
          </p>

          <h3 className="text-xl font-semibold mt-6 mb-2 dark:text-blog-white">
            <FormattedMessage id="privacy.cart_title" defaultMessage="Shopping Cart" />
          </h3>
          <p className="mb-4 dark:text-blog-white">
            <FormattedMessage
              id="privacy.cart_guest_body"
              defaultMessage="If you shop without signing in, your cart (product numbers and quantities only) is kept in your own browser tab, and only after you add a product. It is deleted when you close the tab, when you pay, or after 24 hours without a change. If you ask for a sign-in link by email, a copy waits in your browser for up to one hour so the link can bring your cart along. No consent is needed for this, because the cart can't work without it (§ 25(2) no. 2 TDDDG)."
            />
          </p>
          <p className="dark:text-blog-white">
            <FormattedMessage
              id="privacy.cart_account_body"
              defaultMessage="If you are signed in, your cart is saved in your account so you find it on all your devices (Art. 6(1)(b) GDPR). When you sign in, products from your guest cart are added to it. We store product numbers and quantities, use them only to show your cart and never for advertising, and delete them after 90 days without a change or together with your account. The data is stored by our provider Supabase in Frankfurt, Germany."
            />
          </p>
        </section>
        
        <div className="mt-8">
          <Link href="/" legacyBehavior>
            <a className="text-fun-blue-100 hover:text-[#385dc5] dark:text-[#12dea8] dark:hover:text-[#385dc5] flex items-center gap-2">
              <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
              <span>
                <FormattedMessage id="privacy.back_to_home" defaultMessage="Back to Home" />
              </span>
            </a>
          </Link>
        </div>
      </div>
    </>
  );
};

export default PrivacyPolicy;
