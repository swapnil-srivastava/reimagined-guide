import * as fr from "../fr";
import * as hi from "../hi";
import type { LegalPageSource } from "../types";

export const impressum: LegalPageSource = (lang, b) =>
  lang === "fr"
    ? fr.impressum(b)
    : lang === "hi"
    ? hi.impressum(b)
    : lang === "de"
    ? {
        title: "Impressum",
        description: "Anbieterkennzeichnung von swapnilsrivastava.eu",
        sections: [
          { heading: "Angaben gemäß § 5 DDG", body: [b.name, b.address] },
          { heading: "Kontakt", body: [`E-Mail: ${b.email}`, `Telefon: ${b.phone}`] },
          ...(b.taxId ? [{ heading: "Steuerliche Angaben", body: [`Umsatzsteuer-Identifikationsnummer oder Wirtschafts-Identifikationsnummer: ${b.taxId}`] }] : []),
          { heading: "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV", body: [`${b.name}, ${b.address}`] },
          {
            heading: "Verbraucherstreitbeilegung",
            body: ["[PLATZHALTER: Erklärung nach § 36 VSBG, ob Sie an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilnehmen]"],
          },
          { heading: "Bildnachweise und Lizenzen", body: ["Verwendete Software, Schriften und Symbole stehen auf der Seite [Lizenzen](/credits)."] },
        ],
      }
    : {
        title: "Legal notice (Impressum)",
        description: "Who runs swapnilsrivastava.eu",
        sections: [
          { heading: "Information under § 5 DDG", body: [b.name, b.address] },
          { heading: "Contact", body: [`Email: ${b.email}`, `Phone: ${b.phone}`] },
          ...(b.taxId ? [{ heading: "Tax details", body: [`VAT ID or business identification number: ${b.taxId}`] }] : []),
          { heading: "Responsible for the content under § 18(2) MStV", body: [`${b.name}, ${b.address}`] },
          {
            heading: "Consumer dispute resolution",
            body: ["[PLACEHOLDER: statement under § 36 VSBG on whether you take part in dispute resolution before a consumer arbitration board]"],
          },
          { heading: "Credits and licences", body: ["The software, fonts and icons used are listed on the [licences](/credits) page."] },
        ],
      };
