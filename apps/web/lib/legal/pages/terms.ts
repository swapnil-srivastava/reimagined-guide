import * as fr from "../fr";
import * as hi from "../hi";
import type { LegalPageSource } from "../types";
import { TEST_SHOP, VAT_MODE } from "../../shopMode";

const vat = {
  none: {
    de: "Als Kleinunternehmer im Sinne von § 19 UStG weisen wir keine Umsatzsteuer aus.",
    en: "As a small business under § 19 UStG we do not charge or show VAT.",
  },
  included: { de: "Alle Preise enthalten die gesetzliche Umsatzsteuer.", en: "All prices include statutory VAT." },
}[VAT_MODE];

export const terms: LegalPageSource = (lang, b) =>
  lang === "fr"
    ? fr.terms(b)
    : lang === "hi"
    ? hi.terms(b)
    : lang === "de"
    ? {
        title: "Allgemeine Geschäftsbedingungen",
        description: "Bedingungen für Bestellungen, Downloads, Gespräche und Pakete auf swapnilsrivastava.eu",
        intro: TEST_SHOP
          ? ["Dieser Shop ist derzeit ein Testshop. Es wird kein echtes Geld eingezogen, nichts versendet und kein Kaufvertrag geschlossen. Die folgenden Bedingungen gelten ab dem Start des Shops."]
          : undefined,
        sections: [
          {
            heading: "1. Geltung und Vertragspartner",
            body: [`Diese Bedingungen gelten für alle Bestellungen auf swapnilsrivastava.eu. Ihr Vertragspartner ist ${b.name}, ${b.address}. Alle Kontaktdaten stehen im [Impressum](/impressum).`, "Zwingende Verbraucherrechte bleiben von diesen Bedingungen unberührt."],
          },
          {
            heading: "2. Mindestalter",
            body: ["Bestellen dürfen Personen ab 18 Jahren. Jüngere Personen brauchen die Zustimmung ihrer Sorgeberechtigten. Den Newsletter können Personen ab 16 Jahren abonnieren."],
          },
          {
            heading: "3. Bestellung und Vertragsschluss",
            body: [
              "Die Darstellung der Produkte ist noch kein verbindliches Angebot. So bestellen Sie:",
              { list: ["Sie legen Produkte in den Warenkorb und wählen bei Waren Anschrift und Versand.", "An der Kasse prüfen Sie alle Angaben und können sie noch ändern.", "Mit dem Abschluss der Zahlung bei Stripe oder PayPal geben Sie eine verbindliche Bestellung ab."] },
              "Der Vertrag kommt zustande, wenn wir Ihre Bestellung per E-Mail bestätigen oder die Ware versenden, je nachdem, was zuerst geschieht. Können wir eine Bestellung nicht annehmen, erhalten Sie Ihr Geld unverzüglich zurück.",
              "Wir speichern Ihre Bestellung. Angemeldete Kunden sehen sie unter [Meine Bestellungen](/orders). Vertragssprachen sind Deutsch und Englisch.",
            ],
          },
          {
            heading: "4. Preise, Versand und Zahlung",
            body: [
              `Es gelten die angezeigten Preise in Euro. ${vat.de}`,
              "Versandkosten werden vor der Bestellung angezeigt. Sie zahlen per Karte über Stripe oder mit PayPal, jeweils sofort bei der Bestellung.",
            ],
          },
          {
            heading: "5. Lieferung von Waren",
            body: ["Waren liefern wir derzeit nur an Adressen in Deutschland.", "Die Lieferzeit beträgt [PLATZHALTER: z. B. 3 bis 5 Werktage] ab Vertragsschluss.", "Die Ware bleibt bis zur vollständigen Bezahlung unser Eigentum."],
          },
          {
            heading: "6. Downloads",
            body: [
              "Downloads verkaufen wir derzeit nur an Kundinnen und Kunden mit Wohnsitz in der EU, der Schweiz, den USA, Kanada (außer Saskatchewan), Australien und Neuseeland. Stammt Ihr Zahlungsmittel von einem anderen Ort, können wir die Bestellung stornieren; Ihnen wird dann nichts berechnet.",
              "Den Download-Link erhalten Sie per E-Mail. Die mögliche Zahl der Abrufe steht beim Produkt oder in der E-Mail.",
              "Sie erhalten ein einfaches, nicht übertragbares Recht, die Datei privat zu nutzen, soweit beim Produkt nichts anderes steht. Sie dürfen die Datei nicht weiterverkaufen, veröffentlichen oder an Dritte weitergeben.",
            ],
          },
          {
            heading: "7. Gespräche und Pakete",
            body: [
              "Inhalt und Umfang ergeben sich aus der Beschreibung auf der Seite [Preise](/pricing). Den Termin für ein Gespräch wählen Sie über den Link in Ihrer E-Mail. Bis zu der dort genannten Frist können Sie ihn selbst verschieben oder absagen.",
              "Wir schulden eine sorgfältige Beratung und Leistung, aber keinen bestimmten wirtschaftlichen Erfolg, soweit nichts anderes vereinbart ist.",
            ],
          },
          { heading: "8. Widerrufsrecht", body: ["Verbraucher haben ein gesetzliches Widerrufsrecht. Einzelheiten und das Formular stehen in der [Widerrufsbelehrung](/withdrawal). Wie Erstattungen ablaufen, steht unter [Erstattung und Stornierung](/refunds)."] },
          {
            heading: "9. Gewährleistung",
            body: ["Es gelten die gesetzlichen Mängelrechte. Für neue Waren beträgt die Frist für Verbraucher zwei Jahre ab Lieferung. Für digitale Produkte gelten die §§ 327 ff. BGB."],
          },
          {
            heading: "10. Haftung",
            body: [
              "Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit, nach dem Produkthaftungsgesetz und soweit wir eine Garantie übernommen haben.",
              "Bei leichter Fahrlässigkeit haften wir nur, wenn wir eine wesentliche Vertragspflicht verletzen, also eine Pflicht, auf deren Einhaltung Sie regelmäßig vertrauen dürfen. Die Haftung ist dann auf den vorhersehbaren, vertragstypischen Schaden begrenzt.",
            ],
          },
          {
            heading: "11. Schlussbestimmungen",
            body: ["Es gilt deutsches Recht ohne das UN-Kaufrecht. Als Verbraucher behalten Sie den Schutz der zwingenden Vorschriften des Staates, in dem Sie Ihren gewöhnlichen Aufenthalt haben.", "Ist eine Bestimmung unwirksam, bleiben die übrigen wirksam."],
          },
          { heading: "Stand", body: ["Dezember 2026"] },
        ],
      }
    : {
        title: "Terms and conditions",
        description: "Terms for orders, downloads, calls and packages on swapnilsrivastava.eu",
        intro: [
          ...(TEST_SHOP ? ["This is currently a test shop. No real money is taken, nothing is shipped and no contract of sale is made. The terms below apply once the shop opens."] : []),
          "This English version is a translation. If the two differ, the German version applies.",
        ],
        sections: [
          {
            heading: "1. Scope and contracting party",
            body: [`These terms apply to all orders on swapnilsrivastava.eu. Your contracting party is ${b.name}, ${b.address}. All contact details are in the [legal notice](/impressum).`, "Mandatory consumer rights are not affected by these terms."],
          },
          {
            heading: "2. Minimum age",
            body: ["You must be at least 18 to order. Younger people need the consent of a parent or guardian. You must be at least 16 to subscribe to the newsletter."],
          },
          {
            heading: "3. Ordering and conclusion of contract",
            body: [
              "Showing products on the site is not yet a binding offer. This is how you order:",
              { list: ["You add products to your cart and, for goods, choose an address and delivery option.", "At the checkout you check your details and can still change them.", "By completing the payment with Stripe or PayPal you place a binding order."] },
              "The contract is concluded when we confirm your order by email or ship the goods, whichever happens first. If we can't accept an order, you get your money back without delay.",
              "We store your order. Signed-in customers can see it under [My orders](/orders). The contract languages are German and English.",
            ],
          },
          {
            heading: "4. Prices, delivery costs and payment",
            body: [
              `The prices shown apply, in euros. ${vat.en}`,
              "Delivery costs are shown before you order. You pay by card through Stripe or with PayPal, in each case immediately when you order.",
            ],
          },
          {
            heading: "5. Delivery of goods",
            body: ["We currently deliver goods to addresses in Germany only.", "Delivery takes [PLACEHOLDER: e.g. 3 to 5 working days] from the conclusion of the contract.", "The goods remain our property until they are paid for in full."],
          },
          {
            heading: "6. Downloads",
            body: [
              "We currently sell downloads only to customers who live in the EU, Switzerland, the USA, Canada (except Saskatchewan), Australia or New Zealand. If your means of payment is from anywhere else, we may cancel the order; you will then not be charged.",
              "You receive the download link by email. The number of downloads allowed is stated with the product or in the email.",
              "You receive a simple, non-transferable right to use the file privately, unless the product says otherwise. You may not resell the file, publish it or pass it on.",
            ],
          },
          {
            heading: "7. Calls and packages",
            body: [
              "The content and scope are described on the [pricing](/pricing) page. You choose the time of a call with the link in your email. Until the deadline stated there, you can move or cancel it yourself.",
              "We owe careful advice and work, but no particular business result, unless agreed otherwise.",
            ],
          },
          { heading: "8. Right of withdrawal", body: ["Consumers have a statutory right of withdrawal. The details and the form are on the [right of withdrawal](/withdrawal) page. How refunds work is explained under [refunds and cancellation](/refunds)."] },
          {
            heading: "9. Statutory warranty",
            body: ["The statutory rights for defects apply. For new goods, the period for consumers is two years from delivery. For digital products, §§ 327 ff. BGB apply."],
          },
          {
            heading: "10. Liability",
            body: [
              "We are liable without limit for intent and gross negligence, for injury to life, body or health, under the Product Liability Act and where we have given a guarantee.",
              "For slight negligence we are liable only if we breach an essential contractual duty, meaning a duty you may normally rely on. Liability is then limited to the foreseeable damage typical for the contract.",
            ],
          },
          {
            heading: "11. Final provisions",
            body: ["German law applies, excluding the UN Convention on Contracts for the International Sale of Goods. As a consumer you keep the protection of the mandatory rules of the country where you habitually live.", "If a provision is invalid, the others remain valid."],
          },
          { heading: "Last updated", body: ["December 2026"] },
        ],
      };
