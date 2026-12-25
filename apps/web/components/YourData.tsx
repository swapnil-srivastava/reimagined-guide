import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { FormattedMessage, defineMessages, useIntl } from "react-intl";
import { supaClient } from "../supa-client";
import { useAnonymousAuth } from "../lib/use-anonymous-auth";
import LegalRequestForm from "./LegalRequestForm";

const errors = defineMessages({
  signed_out: { id: "your-data-error-signed-out", description: "The session has ended", defaultMessage: "Your session has expired. Please sign in again." },
  rate_limited: { id: "your-data-error-limit", description: "Too many tries", defaultMessage: "Too many tries. Please wait ten minutes." },
  admin: { id: "your-data-error-admin", description: "Admin accounts can't be deleted here", defaultMessage: "Admin accounts can't be deleted here." },
  patient: { id: "your-data-error-patient", description: "Accounts with patient records are handled by hand", defaultMessage: "Your account has patient records that we must keep. Please use the form below, and we will sort it out with you." },
  failed: { id: "your-data-error-failed", description: "Export or deletion failed", defaultMessage: "That didn't work, and nothing was changed. Please try again, or use the form below." },
});

const button =
  "min-h-[44px] rounded-lg px-5 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
const card = "mb-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5";

async function post(path: string, body?: object): Promise<Response> {
  const { data } = await supaClient.auth.getSession();
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify(body ?? {}),
  });
}

/** Get, correct or delete your data: buttons for the account, a form for everyone */
export default function YourData() {
  const intl = useIntl();
  const router = useRouter();
  const { user, isAnonymous } = useAnonymousAuth();
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);
  const [error, setError] = useState<keyof typeof errors | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  // This part loads after the page, so a link to #your-data has to scroll here itself
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.location.hash === "#your-data") section.current?.scrollIntoView();
  }, []);

  const fail = async (response: Response) => {
    const { error: reason } = await response.json().catch(() => ({ error: "failed" }));
    setError(reason in errors ? reason : "failed");
  };

  const run = async (what: "export" | "delete", action: () => Promise<void>) => {
    setBusy(what);
    setError(null);
    try {
      await action();
    } catch {
      setError("failed");
    } finally {
      setBusy(null);
    }
  };

  const download = () =>
    run("export", async () => {
      const response = await post("/api/account/export");
      if (!response.ok) return fail(response);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "my-data.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

  const remove = () =>
    run("delete", async () => {
      const response = await post("/api/account/delete", { confirm: true });
      if (!response.ok) return fail(response);
      // The account no longer exists, so only this browser needs signing out
      await supaClient.auth.signOut({ scope: "local" }).catch(() => undefined);
      // A full page load, so nothing of the account stays in memory
      window.location.assign(router.locale && router.locale !== router.defaultLocale ? `/${router.locale}` : "/");
    });

  return (
    <section ref={section} id="your-data" className="mt-10">
      <h2 className="mb-4 text-2xl">
        <FormattedMessage id="your-data-title" description="Heading: get, correct or delete your data" defaultMessage="Your data" />
      </h2>

      {error && <p role="alert" className="mb-4 rounded-lg border-2 border-[var(--status-danger)] p-3">{intl.formatMessage(errors[error])}</p>}

      {user && (
        <>
          <div className={card}>
            <h3 className="mb-2 text-lg">
              <FormattedMessage id="your-data-export-title" description="Heading: download your data" defaultMessage="Download your data" />
            </h3>
            <p className="mb-4">
              <FormattedMessage id="your-data-export-text" description="What the download holds" defaultMessage="A file with everything saved about your account: profile, addresses, orders, bookings, favourites and posts." />
            </p>
            <button type="button" onClick={download} disabled={busy !== null} className={`${button} bg-[var(--color-primary-deep)] text-[var(--text-on-primary)] hover:brightness-110`}>
              {busy === "export" ? (
                <FormattedMessage id="your-data-export-busy" description="The download is being prepared" defaultMessage="Preparing…" />
              ) : (
                <FormattedMessage id="your-data-export-button" description="Button: download your data" defaultMessage="Download my data" />
              )}
            </button>
          </div>

          <div className={card}>
            <h3 className="mb-2 text-lg">
              <FormattedMessage id="your-data-delete-title" description="Heading: delete the account" defaultMessage="Delete your account" />
            </h3>
            <p className="mb-2">
              {isAnonymous ? (
                <FormattedMessage id="your-data-delete-guest" description="What is deleted for a guest" defaultMessage="You are using a guest account. This deletes it with your saved addresses and favourites." />
              ) : (
                <FormattedMessage id="your-data-delete-text" description="What is deleted with the account" defaultMessage="This deletes your profile, addresses, cart, favourites, posts and reactions, your newsletter sign-up and your invite replies." />
              )}
            </p>
            <p className="mb-4">
              <FormattedMessage id="your-data-delete-kept" description="What is kept after deleting the account" defaultMessage="We keep orders, with their downloads and booked calls, for the periods in our privacy policy, mainly because tax law requires it. They are no longer linked to an account. You won't see them under “My orders” any more, so download your data first." />
            </p>
            <label className="mb-4 flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
              <span>
                <FormattedMessage id="your-data-delete-confirm" description="Checkbox before deleting the account" defaultMessage="I understand that this can't be undone." />
              </span>
            </label>
            <button type="button" onClick={remove} disabled={!confirmed || busy !== null} className={`${button} border-2 border-[var(--status-danger)] text-[var(--text-primary)] hover:bg-[var(--surface-inset)]`}>
              {busy === "delete" ? (
                <FormattedMessage id="your-data-delete-busy" description="The account is being deleted" defaultMessage="Deleting…" />
              ) : (
                <FormattedMessage id="your-data-delete-button" description="Button: delete the account" defaultMessage="Delete my account" />
              )}
            </button>
          </div>
        </>
      )}

      <div className={card}>
        <h3 className="mb-2 text-lg">
          <FormattedMessage id="your-data-request-title" description="Heading: privacy request form" defaultMessage="Send a request" />
        </h3>
        <p className="mb-4">
          <FormattedMessage id="your-data-request-text" description="Who the privacy request form is for" defaultMessage="For example if you ordered or replied to an invitation without an account." />
        </p>
        <LegalRequestForm />
      </div>
    </section>
  );
}
