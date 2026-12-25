import type { Business, LegalDocument, LegalLang, LegalPageSource } from "./types";

/** The language of a site locale such as de-DE; anything unknown gets English */
export const legalLang = (locale: string | undefined): LegalLang =>
  (["de", "fr", "hi"] as const).find((lang) => locale?.toLowerCase().startsWith(lang)) ?? "en";

const DETAILS = {
  name: { env: "LEGAL_NAME", de: "vollständiger Name oder Firma", en: "full legal or business name", fr: "nom complet ou raison sociale", hi: "पूरा नाम या व्यवसाय का नाम" },
  address: { env: "LEGAL_ADDRESS", de: "ladungsfähige Postanschrift", en: "postal address", fr: "adresse postale", hi: "डाक पता" },
  email: { env: "LEGAL_EMAIL", de: "E-Mail-Adresse", en: "contact email", fr: "adresse e-mail", hi: "ईमेल पता" },
  phone: { env: "LEGAL_PHONE", de: "Telefonnummer", en: "phone number", fr: "numéro de téléphone", hi: "फ़ोन नंबर" },
} as const;

/** Read from the environment, so an address never lands in the public repository */
export function readBusiness(lang: LegalLang, env: Record<string, string | undefined> = process.env): Business {
  const detail = (key: keyof typeof DETAILS) =>
    env[DETAILS[key].env]?.trim() || placeholder(lang, DETAILS[key][lang]);
  return {
    name: detail("name"),
    address: detail("address"),
    email: detail("email"),
    phone: detail("phone"),
    taxId: env.LEGAL_TAX_ID?.trim() || null,
  };
}

const MARK: Record<LegalLang, string> = { de: "PLATZHALTER:", en: "PLACEHOLDER:", fr: "À COMPLÉTER :", hi: "भरना बाकी:" };

export const placeholder = (lang: LegalLang, what: string) => `[${MARK[lang]} ${what}]`;

/** A page with an open placeholder is a draft: it says so and stays out of search engines */
export const isDraft = (page: LegalDocument) => Object.values(MARK).some((mark) => JSON.stringify(page).includes(`[${mark}`));

export interface LegalPageProps {
  page: LegalDocument;
  lang: LegalLang;
  draft: boolean;
}

/** getStaticProps for a legal page */
export const legalStaticProps =
  (source: LegalPageSource) =>
  async ({ locale }: { locale?: string }): Promise<{ props: LegalPageProps }> => {
    const lang = legalLang(locale);
    const page = source(lang, readBusiness(lang));
    return { props: { page, lang, draft: isDraft(page) } };
  };
