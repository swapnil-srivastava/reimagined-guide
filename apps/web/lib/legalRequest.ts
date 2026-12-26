// Withdrawals from a contract (section 356a BGB) and privacy requests sent
// through the site: checking the form and writing the receipt. Pure, so it can
// be tested without a database.

export const PRIVACY_KINDS = ["access", "correction", "deletion", "objection"] as const;
export type RequestKind = "withdrawal" | (typeof PRIVACY_KINDS)[number];

export interface LegalRequest {
  kind: RequestKind;
  name: string;
  email: string;
  order_ref: string | null;
  message: string | null;
  locale: string;
}

export const REQUEST_LIMITS = { name: 120, email: 254, order_ref: 300, message: 2000 };

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const LOCALES = ["en-US", "de-DE", "fr-FR", "hi-IN"];

/** Trimmed text, "" when missing, null when it is not text or too long */
function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : null;
}

/** The request to save, or the name of the field that is wrong */
export function parseLegalRequest(body: unknown): { request: LegalRequest } | { invalid: string } {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const kind = (["withdrawal", ...PRIVACY_KINDS] as RequestKind[]).find((k) => k === input.kind);
  if (!kind) return { invalid: "kind" };
  // One line only: the name also goes into an email subject
  const name = text(input.name, REQUEST_LIMITS.name)?.replace(/\s+/g, " ");
  if (!name) return { invalid: "name" };
  const email = text(input.email, REQUEST_LIMITS.email);
  if (!email || !EMAIL.test(email)) return { invalid: "email" };
  const orderRef = text(input.orderRef, REQUEST_LIMITS.order_ref);
  // The law asks for something that identifies the contract
  if (orderRef === null || (kind === "withdrawal" && !orderRef)) return { invalid: "orderRef" };
  const message = text(input.message, REQUEST_LIMITS.message);
  if (message === null) return { invalid: "message" };
  const locale = LOCALES.find((l) => l === input.locale) ?? "en-US";
  return { request: { kind, name, email, order_ref: orderRef || null, message: message || null, locale } };
}

interface ReceiptText {
  withdrawalSubject: string;
  privacySubject: string;
  withdrawalTitle: string;
  privacyTitle: string;
  withdrawalIntro: string;
  privacyIntro: string;
  statement: string;
  received: string;
  name: string;
  email: string;
  contract: string;
  message: string;
  request: string;
  kinds: Record<(typeof PRIVACY_KINDS)[number], string>;
  withdrawalNote: string;
  privacyNote: string;
}

const TEXT: Record<string, ReceiptText> = {
  "en-US": {
    withdrawalSubject: "We received your withdrawal",
    privacySubject: "We received your privacy request",
    withdrawalTitle: "Your withdrawal has arrived",
    privacyTitle: "Your request has arrived",
    withdrawalIntro: "This email confirms that we received your withdrawal. Please keep it.",
    privacyIntro: "This email confirms that we received your request. We answer within one month.",
    statement: "I withdraw from the contract named below.",
    received: "Received on",
    name: "Name",
    email: "Email",
    contract: "Contract",
    message: "Message",
    request: "Request",
    kinds: { access: "A copy of my data", correction: "Correct my data", deletion: "Delete my data", objection: "Restrict or object to processing" },
    withdrawalNote: "We will check your order and get back to you about the refund and, for goods, the return.",
    privacyNote: "We may first ask you to confirm that this email address is yours. If you didn't send this request, you can ignore this email.",
  },
  "de-DE": {
    withdrawalSubject: "Eingangsbestätigung Ihres Widerrufs",
    privacySubject: "Eingangsbestätigung Ihrer Datenschutzanfrage",
    withdrawalTitle: "Ihr Widerruf ist eingegangen",
    privacyTitle: "Ihre Anfrage ist eingegangen",
    withdrawalIntro: "Diese E-Mail bestätigt den Eingang Ihres Widerrufs. Bitte bewahren Sie sie auf.",
    privacyIntro: "Diese E-Mail bestätigt den Eingang Ihrer Anfrage. Wir antworten innerhalb eines Monats.",
    statement: "Hiermit widerrufe ich den unten genannten Vertrag.",
    received: "Eingegangen am",
    name: "Name",
    email: "E-Mail",
    contract: "Vertrag",
    message: "Nachricht",
    request: "Anfrage",
    kinds: { access: "Kopie meiner Daten", correction: "Meine Daten berichtigen", deletion: "Meine Daten löschen", objection: "Verarbeitung einschränken oder widersprechen" },
    withdrawalNote: "Wir prüfen Ihre Bestellung und melden uns wegen der Erstattung und, bei Waren, der Rücksendung.",
    privacyNote: "Möglicherweise bitten wir Sie zuerst zu bestätigen, dass diese E-Mail-Adresse Ihnen gehört. Haben Sie die Anfrage nicht gestellt, können Sie diese E-Mail ignorieren.",
  },
  "fr-FR": {
    withdrawalSubject: "Accusé de réception de votre rétractation",
    privacySubject: "Accusé de réception de votre demande sur vos données",
    withdrawalTitle: "Votre rétractation est bien arrivée",
    privacyTitle: "Votre demande est bien arrivée",
    withdrawalIntro: "Cet e-mail confirme la réception de votre rétractation. Veuillez le conserver.",
    privacyIntro: "Cet e-mail confirme la réception de votre demande. Nous répondons dans un délai d'un mois.",
    statement: "Je me rétracte du contrat indiqué ci-dessous.",
    received: "Reçu le",
    name: "Nom",
    email: "E-mail",
    contract: "Contrat",
    message: "Message",
    request: "Demande",
    kinds: { access: "Une copie de mes données", correction: "Rectifier mes données", deletion: "Supprimer mes données", objection: "Limiter le traitement ou s'y opposer" },
    withdrawalNote: "Nous vérifions votre commande et vous recontactons au sujet du remboursement et, pour les biens, du renvoi.",
    privacyNote: "Nous pouvons d'abord vous demander de confirmer que cette adresse e-mail est la vôtre. Si vous n'avez pas envoyé cette demande, ignorez cet e-mail.",
  },
  "hi-IN": {
    withdrawalSubject: "अनुबंध वापसी की आपकी सूचना हमें मिल गई",
    privacySubject: "आपका डेटा अनुरोध हमें मिल गया",
    withdrawalTitle: "अनुबंध वापसी की आपकी सूचना मिल गई",
    privacyTitle: "आपका अनुरोध मिल गया",
    withdrawalIntro: "यह ईमेल पुष्टि करता है कि अनुबंध वापसी की आपकी सूचना हमें मिल गई है। कृपया इसे संभालकर रखें।",
    privacyIntro: "यह ईमेल पुष्टि करता है कि आपका अनुरोध हमें मिल गया है। हम एक महीने के भीतर जवाब देते हैं।",
    statement: "मैं नीचे बताया गया अनुबंध वापस लेता/लेती हूँ।",
    received: "मिलने का समय",
    name: "नाम",
    email: "ईमेल",
    contract: "अनुबंध",
    message: "संदेश",
    request: "अनुरोध",
    kinds: { access: "मेरे डेटा की कॉपी", correction: "मेरा डेटा ठीक करें", deletion: "मेरा डेटा हटाएँ", objection: "डेटा का इस्तेमाल सीमित करें या आपत्ति" },
    withdrawalNote: "हम आपका ऑर्डर जाँचेंगे और रिफ़ंड के बारे में, और सामान होने पर उसे लौटाने के बारे में, आपसे संपर्क करेंगे।",
    privacyNote: "हो सकता है कि हम पहले आपसे पुष्टि करने को कहें कि यह ईमेल पता आपका है। अगर आपने यह अनुरोध नहीं भेजा, तो इस ईमेल को अनदेखा करें।",
  },
};

/** Date and time in Germany, where the business is, with the time zone */
export function receivedText(at: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "long", timeZone: "Europe/Berlin" }).format(at);
}

export interface Receipt {
  subject: string;
  title: string;
  intro: string;
  /** Label and value of everything the customer sent, and when it arrived */
  rows: [string, string][];
  note: string;
}

/** What goes into the confirmation email. The law asks for the content of the withdrawal, the date and the time. */
export function receiptFor(request: LegalRequest, at: Date): Receipt {
  const t = TEXT[request.locale] ?? TEXT["en-US"];
  const withdrawal = request.kind === "withdrawal";
  const rows: [string, string][] = [
    [t.received, receivedText(at, request.locale)],
    [t.request, request.kind === "withdrawal" ? t.statement : t.kinds[request.kind]],
    [t.name, request.name],
    [t.email, request.email],
  ];
  if (request.order_ref) rows.push([t.contract, request.order_ref]);
  if (request.message) rows.push([t.message, request.message]);
  return {
    subject: withdrawal ? t.withdrawalSubject : t.privacySubject,
    title: withdrawal ? t.withdrawalTitle : t.privacyTitle,
    intro: withdrawal ? t.withdrawalIntro : t.privacyIntro,
    rows,
    note: withdrawal ? t.withdrawalNote : t.privacyNote,
  };
}
