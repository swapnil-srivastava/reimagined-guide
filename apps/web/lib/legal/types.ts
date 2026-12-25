// The legal pages are data, so tests can compare the languages. Plain strings may hold links written as [text](/path).
export type LegalLang = "de" | "en" | "fr" | "hi";

export type LegalBlock =
  | string
  | { h3: string }
  | { list: string[] }
  | { table: { head: string[]; rows: string[][] } };

export interface LegalDocument {
  title: string;
  description: string;
  intro?: LegalBlock[];
  sections: { heading: string; body: LegalBlock[] }[];
}

/** Who runs the site. A missing detail is a visible placeholder. */
export interface Business {
  name: string;
  address: string;
  email: string;
  phone: string;
  /** VAT ID or business ID (W-IdNr); only shown when there is one */
  taxId: string | null;
}

export type LegalPageSource = (lang: LegalLang, business: Business) => LegalDocument;
