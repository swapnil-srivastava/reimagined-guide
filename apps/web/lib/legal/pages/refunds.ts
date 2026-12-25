import * as fr from "../fr";
import * as hi from "../hi";
import type { LegalPageSource } from "../types";

export const refunds: LegalPageSource = (lang, b) =>
  lang === "fr"
    ? fr.refunds(b)
    : lang === "hi"
    ? hi.refunds(b)
    : lang === "de"
    ? {
        title: "Erstattung und Stornierung",
        description: "So stornieren Sie eine Bestellung und bekommen Ihr Geld zurück",
        intro: ["Diese Seite erklärt den Ablauf. Ihre gesetzlichen Rechte, vor allem das [Widerrufsrecht](/withdrawal) und die Rechte bei Mängeln, gelten immer."],
        sections: [
          { heading: "Waren", body: ["Sie können innerhalb von 14 Tagen nach Erhalt ohne Angabe von Gründen widerrufen und die Ware zurücksenden."] },
          { heading: "Downloads", body: ["An der Kasse stimmen Sie zu, dass der Download sofort beginnt, und bestätigen, dass Ihr Widerrufsrecht damit endet. Ist eine Datei fehlerhaft, melden Sie sich bitte bei uns. Ihre Rechte bei Mängeln bleiben bestehen."] },
          { heading: "Gespräche", body: ["Über den Link in Ihrer Bestätigung können Sie einen Termin bis zu der dort genannten Frist selbst verschieben oder absagen. Eine Absage allein löst keine Erstattung aus: Sie können einen neuen Termin wählen oder innerhalb der Widerrufsfrist den Vertrag widerrufen."] },
          { heading: "Pakete", body: ["Sie können innerhalb von 14 Tagen nach Vertragsschluss widerrufen. Haben wir auf Ihren Wunsch schon begonnen, zahlen Sie nur den bereits erbrachten Teil."] },
          {
            heading: "So geht es",
            body: [{ list: [`Nutzen Sie das Formular [Vertrag widerrufen](/withdraw) oder schreiben Sie an ${b.email} und nennen Sie Ihre Bestellnummer.`, "Bei Waren: Senden Sie sie innerhalb von 14 Tagen nach Ihrer Nachricht zurück.", "Wir erstatten spätestens 14 Tage nach Eingang Ihres Widerrufs auf demselben Zahlungsweg. Bei Waren dürfen wir warten, bis sie zurück sind oder Sie den Versand nachweisen."] }],
          },
          { heading: "Beschädigt oder falsch geliefert", body: ["Bitte schreiben Sie uns, am besten mit einem Foto. Wir liefern Ersatz oder erstatten nach den gesetzlichen Regeln und tragen die Kosten."] },
        ],
      }
    : {
        title: "Refunds and cancellation",
        description: "How to cancel an order and get your money back",
        intro: ["This page explains the steps. Your statutory rights, above all the [right of withdrawal](/withdrawal) and your rights for defects, always apply."],
        sections: [
          { heading: "Goods", body: ["You can withdraw within 14 days of receiving the goods, without giving a reason, and send them back."] },
          { heading: "Downloads", body: ["At the checkout you agree that the download starts straight away and confirm that your right of withdrawal ends with it. If a file is faulty, please contact us. You keep your rights for defects."] },
          { heading: "Calls", body: ["With the link in your confirmation you can move or cancel a call yourself until the deadline stated there. Cancelling a call does not trigger a refund by itself: you can pick a new time or, within the withdrawal period, withdraw from the contract."] },
          { heading: "Packages", body: ["You can withdraw within 14 days of the conclusion of the contract. If we have already started at your request, you pay only for the part already provided."] },
          {
            heading: "How to do it",
            body: [{ list: [`Use the form [Withdraw from contract](/withdraw), or write to ${b.email} and include your order number.`, "For goods: send them back within 14 days of your message.", "We refund you at the latest 14 days after receiving your withdrawal, using the same payment method. For goods we may wait until they are back or you prove you sent them."] }],
          },
          { heading: "Damaged or wrong delivery", body: ["Please write to us, ideally with a photo. We replace the item or refund you under the statutory rules and bear the costs."] },
        ],
      };
