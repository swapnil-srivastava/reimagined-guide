// Error page for server and client errors that are not a 404 (pages/404.tsx).
// getInitialProps reports the error to Sentry before Next.js renders this page.
import * as Sentry from "@sentry/nextjs";
import type { NextPage } from "next";
import type { ErrorProps } from "next/error";
import NextError from "next/error";
import Link from "next/link";
import { FormattedMessage } from "react-intl";

const CustomErrorPage: NextPage<ErrorProps> = ({ statusCode }) => {
  return (
    <main className="font-poppins bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen flex flex-col gap-y-6 items-center justify-center px-4 text-center">
      <h1 className="text-2xl">
        {statusCode ? (
          <FormattedMessage
            id="error-page-server"
            description="Error page title when the server failed"
            defaultMessage="{statusCode} - Something went wrong on our side."
            values={{ statusCode }}
          />
        ) : (
          <FormattedMessage
            id="error-page-client"
            description="Error page title when the page failed in the browser"
            defaultMessage="Something went wrong on this page."
          />
        )}
      </h1>
      <p className="text-[var(--text-muted)]">
        <FormattedMessage
          id="error-page-reported"
          description="Error page text saying the error was reported"
          defaultMessage="The problem has been reported. Please try again in a moment."
        />
      </p>
      <Link
        href="/"
        className="bg-[var(--color-primary)] text-[var(--text-on-primary)] rounded-lg px-4 py-2 text-sm font-semibold transition-filter duration-500 hover:brightness-125 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:ring-offset-2"
      >
        <FormattedMessage id="error-page-go-home" description="Error page go home button" defaultMessage="Go home" />
      </Link>
    </main>
  );
};

CustomErrorPage.getInitialProps = async (contextData) => {
  // Await so Sentry can send the event before a serverless function exits.
  await Sentry.captureUnderscoreErrorException(contextData);
  return NextError.getInitialProps(contextData);
};

export default CustomErrorPage;
