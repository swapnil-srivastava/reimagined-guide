import { FormEvent, ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { FormattedMessage, defineMessages, useIntl } from "react-intl";
import { PRIVACY_KINDS, REQUEST_LIMITS, RequestKind, receivedText } from "../lib/legalRequest";
import { useAnonymousAuth } from "../lib/use-anonymous-auth";
import { PrivacyNote } from "./LegalNotes";

const kinds = defineMessages({
  access: { id: "privacy-request-access", description: "Privacy request: get a copy of the data", defaultMessage: "Send me a copy of my data" },
  correction: { id: "privacy-request-correction", description: "Privacy request: correct wrong data", defaultMessage: "Correct my data" },
  deletion: { id: "privacy-request-deletion", description: "Privacy request: delete the data", defaultMessage: "Delete my data" },
  objection: { id: "privacy-request-objection", description: "Privacy request: restrict or object to processing", defaultMessage: "Restrict or object to how my data is used" },
});

const errors = defineMessages({
  name: { id: "legal-request-error-name", description: "Form error: name", defaultMessage: "Please enter your name." },
  email: { id: "legal-request-error-email", description: "Form error: email", defaultMessage: "Please check the email address." },
  orderRef: { id: "legal-request-error-order", description: "Form error: order number or product missing", defaultMessage: "Please enter your order number, or what you bought and when." },
  message: { id: "legal-request-error-message", description: "Form error: message too long", defaultMessage: "Your message is too long." },
  rate_limited: { id: "legal-request-error-limit", description: "Form error: too many tries", defaultMessage: "Too many tries. Please wait ten minutes, or write to us at the address in the Impressum." },
  failed: { id: "legal-request-error-failed", description: "Form error: the request did not arrive", defaultMessage: "This didn't reach us. Please try again, or write to us at the address in the Impressum." },
});

const field =
  "mt-1 block w-full rounded-lg border border-[var(--border-control)] bg-[var(--surface-inset)] px-3 py-2 min-h-[44px] text-base text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]";

function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      {label}
      {children}
      {hint && <span className="mt-1 block text-sm text-[var(--text-muted)]">{hint}</span>}
    </label>
  );
}

type Done = { receivedAt: string; receiptSent: boolean };

/** Sends a contract withdrawal or a privacy request. Works without an account. */
export default function LegalRequestForm({ withdrawal = false }: { withdrawal?: boolean }) {
  const intl = useIntl();
  const { query } = useRouter();
  const { user } = useAnonymousAuth();
  const [kind, setKind] = useState<RequestKind>(withdrawal ? "withdrawal" : "access");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [orderRef, setOrderRef] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<keyof typeof errors | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  // From "My orders", and from the account; both can be changed
  const order = typeof query.order === "string" ? query.order.slice(0, 40) : "";
  useEffect(() => {
    if (withdrawal && order) setOrderRef((current) => current || order);
  }, [withdrawal, order]);
  useEffect(() => {
    if (user?.email) setEmail((current) => current || user.email!);
  }, [user?.email]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/legal-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name, email, orderRef, message, locale: intl.locale }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok) setDone(body);
      else setError(body.field in errors ? body.field : body.error === "rate_limited" ? "rate_limited" : "failed");
    } catch {
      setError("failed");
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div role="status" className="rounded-lg border-2 border-[var(--status-success)] bg-[var(--surface-raised)] p-5">
        <p className="mb-2 text-lg">
          {withdrawal ? (
            <FormattedMessage id="withdraw-done" description="After a contract withdrawal was sent" defaultMessage="We received your withdrawal on {date}." values={{ date: receivedText(new Date(done.receivedAt), intl.locale) }} />
          ) : (
            <FormattedMessage id="privacy-request-done" description="After a privacy request was sent" defaultMessage="We received your request on {date}. We answer within one month." values={{ date: receivedText(new Date(done.receivedAt), intl.locale) }} />
          )}
        </p>
        <p className="break-words">
          {done.receiptSent ? (
            <FormattedMessage id="legal-request-receipt" description="A confirmation email was sent" defaultMessage="A confirmation is on its way to {email}." values={{ email }} />
          ) : (
            <FormattedMessage id="legal-request-no-receipt" description="The confirmation email could not be sent" defaultMessage="We couldn't send the confirmation to {email}. Please take a screenshot of this page and write to us at the address in the Impressum." values={{ email }} />
          )}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      {!withdrawal && (
        <Field label={<FormattedMessage id="privacy-request-kind" description="Label of the choice of privacy request" defaultMessage="What would you like?" />}>
          <select value={kind} onChange={(e) => setKind(e.target.value as RequestKind)} className={field}>
            {PRIVACY_KINDS.map((k) => (
              <option key={k} value={k}>{intl.formatMessage(kinds[k])}</option>
            ))}
          </select>
        </Field>
      )}
      <Field label={<FormattedMessage id="legal-request-name" description="Form label: name" defaultMessage="Your name" />}>
        <input required autoComplete="name" maxLength={REQUEST_LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </Field>
      {withdrawal && (
        <Field
          label={<FormattedMessage id="withdraw-order" description="Form label: which contract is withdrawn" defaultMessage="Order number, or what you bought and when" />}
          hint={<FormattedMessage id="withdraw-order-hint" description="Help under the order field" defaultMessage="To withdraw from part of an order only, name the products." />}
        >
          <input required maxLength={REQUEST_LIMITS.order_ref} value={orderRef} onChange={(e) => setOrderRef(e.target.value)} className={field} />
        </Field>
      )}
      <Field
        label={<FormattedMessage id="legal-request-email" description="Form label: email" defaultMessage="Your email" />}
        hint={<FormattedMessage id="legal-request-email-hint" description="Help under the email field" defaultMessage="We send the confirmation here." />}
      >
        <input required type="email" autoComplete="email" maxLength={REQUEST_LIMITS.email} value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </Field>
      <Field label={<FormattedMessage id="legal-request-message" description="Form label: optional message" defaultMessage="Message (optional)" />}>
        <textarea rows={3} maxLength={REQUEST_LIMITS.message} value={message} onChange={(e) => setMessage(e.target.value)} className={field} />
      </Field>
      <PrivacyNote className="mb-4 text-[var(--text-muted)]" />
      {error && <p role="alert" className="mb-4 rounded-lg border-2 border-[var(--status-danger)] p-3">{intl.formatMessage(errors[error])}</p>}
      <button
        type="submit"
        disabled={sending}
        className="min-h-[44px] rounded-lg bg-[var(--color-primary-deep)] px-5 py-2 text-[var(--text-on-primary)] hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {withdrawal ? (
          <FormattedMessage id="withdraw-confirm" description="Button that sends the withdrawal. The law (§ 356a BGB) asks for this wording; German: Widerruf bestätigen" defaultMessage="Confirm withdrawal" />
        ) : (
          <FormattedMessage id="privacy-request-send" description="Button that sends a privacy request" defaultMessage="Send request" />
        )}
      </button>
    </form>
  );
}
