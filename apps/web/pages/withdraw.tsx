import type { NextPage } from "next";
import Link from "next/link";
import { ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import LegalRequestForm from "../components/LegalRequestForm";
import Metatags from "../components/Metatags";

// The withdrawal function every shop in the EU needs (§ 356a BGB). It is linked
// from the footer of every page and works without an account.
const Withdraw: NextPage = () => {
  const intl = useIntl();
  const title = intl.formatMessage({
    id: "withdraw-title",
    description: "Withdrawal function: page title, footer button and link on an order. The law asks for this wording; German: Vertrag widerrufen",
    defaultMessage: "Withdraw from contract",
  });
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 font-poppins text-[var(--text-primary)]">
      <Metatags title={title} />
      <div className="mx-auto max-w-xl">
        <h1 className="mb-4 break-words text-3xl">{title}</h1>
        <p className="mb-6">
          <FormattedMessage
            id="withdraw-intro"
            description="Introduction of the withdrawal page"
            defaultMessage="Fill in this form to withdraw from an order. You don't need to give a reason. When it applies and what happens next is explained under <link>right of withdrawal</link>."
            values={{ link: (chunks: ReactNode) => <Link href="/withdrawal" className="underline underline-offset-2 hover:no-underline">{chunks}</Link> }}
          />
        </p>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <LegalRequestForm withdrawal />
        </div>
      </div>
    </div>
  );
};

export default Withdraw;
