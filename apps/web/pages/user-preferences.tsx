import { NextPage } from "next";
import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import { FormattedMessage, useIntl } from "react-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

// The choice lives in the browser, so there is nothing to render on the server
const ConsentChoices = dynamic(() => import("../components/ConsentChoices"), { ssr: false });

const YourData = dynamic(() => import("../components/YourData"), { ssr: false });

const UserPreferences: NextPage = () => {
  const intl = useIntl();
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 font-poppins text-[var(--text-primary)]">
      <Head>
        <title>
          {intl.formatMessage({
            id: "privacy-settings-title",
            description: "Title of the privacy settings page",
            defaultMessage: "Privacy settings",
          })}
        </title>
      </Head>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-4 text-3xl">
          <FormattedMessage id="privacy-settings-title" description="Title of the privacy settings page" defaultMessage="Privacy settings" />
        </h1>
        <p className="mb-6">
          <FormattedMessage
            id="privacy-settings-intro"
            description="Introduction on the privacy settings page"
            defaultMessage="Choose what this site may load. Your choice is saved in this browser for one year."
          />
        </p>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <ConsentChoices open />
        </div>
        <YourData />
        <Link href="/" className="mt-8 inline-flex min-h-[44px] items-center gap-2 underline-offset-4 hover:underline">
          <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
          <FormattedMessage id="preferences.back_to_home" description="Link back to the home page" defaultMessage="Back to Home" />
        </Link>
      </div>
    </div>
  );
};

export default UserPreferences;
