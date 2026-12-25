import { SITE_HOST } from "../host";
import * as fr from "../fr";
import * as hi from "../hi";
import type { Business, LegalBlock, LegalPageSource } from "../types";

// The wording follows the statutory models: German from Anlage 1 and 2 to
// Art. 246a EGBGB, English from Annex I of Directive 2011/83/EU. Using the
// model text unchanged is what makes it safe, so don't "improve" it.

const de = (b: Business, start: string, extra: LegalBlock[], goods = false): LegalBlock[] => [
  { h3: "Widerrufsrecht" },
  "Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.",
  `Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag${start}`,
  `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${b.name}, ${b.address}, Telefon: ${b.phone}, E-Mail: ${b.email}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.`,
  `Sie können Ihr Widerrufsrecht auch online unter [${SITE_HOST}/withdraw](/withdraw) ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) unverzüglich eine Eingangsbestätigung mit Informationen zum Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.`,
  "Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.",
  { h3: "Folgen des Widerrufs" },
  `Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.${
    goods ? " Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem, welches der frühere Zeitpunkt ist." : ""
  }`,
  ...extra,
];

const en = (b: Business, start: string, extra: LegalBlock[], goods = false): LegalBlock[] => [
  { h3: "Right of withdrawal" },
  "You have the right to withdraw from this contract within 14 days without giving any reason.",
  `The withdrawal period will expire after 14 days from the day ${start}`,
  `To exercise the right of withdrawal, you must inform us (${b.name}, ${b.address}, phone: ${b.phone}, email: ${b.email}) of your decision to withdraw from this contract by an unequivocal statement (e.g. a letter sent by post or e-mail). You may use the attached model withdrawal form, but it is not obligatory.`,
  `You can also exercise your right of withdrawal online at [${SITE_HOST}/withdraw](/withdraw). If you use this online feature, we will send you an acknowledgement of receipt of the withdrawal on a durable medium (e.g. by email), including its content and the date and time of its submission, without undue delay.`,
  "To meet the withdrawal deadline, it is sufficient for you to send your communication concerning your exercise of the right of withdrawal before the withdrawal period has expired.",
  { h3: "Effects of withdrawal" },
  `If you withdraw from this contract, we shall reimburse to you all payments received from you, including the costs of delivery (with the exception of the supplementary costs resulting from your choice of a type of delivery other than the least expensive type of standard delivery offered by us), without undue delay and in any event not later than 14 days from the day on which we are informed about your decision to withdraw from this contract. We will carry out such reimbursement using the same means of payment as you used for the initial transaction, unless you have expressly agreed otherwise; in any event, you will not incur any fees as a result of such reimbursement.${
    goods ? " We may withhold reimbursement until we have received the goods back or you have supplied evidence of having sent back the goods, whichever is the earliest." : ""
  }`,
  ...extra,
];

export const withdrawal: LegalPageSource = (lang, b) =>
  lang === "fr"
    ? fr.withdrawal(b)
    : lang === "hi"
    ? hi.withdrawal(b)
    : lang === "de"
    ? {
        title: "Widerrufsbelehrung",
        description: "Ihr 14-tägiges Widerrufsrecht und das Muster-Widerrufsformular",
        intro: ["Das Widerrufsrecht gilt für Verbraucher. Verbraucher ist, wer überwiegend zu privaten Zwecken kauft. Bitte lesen Sie den Abschnitt, der zu Ihrer Bestellung passt."],
        sections: [
          {
            heading: "Für Waren",
            body: de(
              b,
              ", an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw. hat. Werden mehrere Waren einer einheitlichen Bestellung getrennt geliefert, beginnt die Frist mit dem Tag, an dem Sie die letzte Ware in Besitz genommen haben.",
              [
                "Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von vierzehn Tagen absenden.",
                "[PLATZHALTER: „Sie tragen“ oder „Wir tragen“] die unmittelbaren Kosten der Rücksendung der Waren.",
                "Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.",
              ],
              true
            ),
          },
          {
            heading: "Für Downloads (digitale Inhalte)",
            body: de(b, " des Vertragsabschlusses.", [
              { h3: "Vorzeitiges Erlöschen des Widerrufsrechts" },
              "Das Widerrufsrecht erlischt, wenn wir mit der Ausführung des Vertrags begonnen haben, nachdem Sie ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist beginnen, Sie Ihre Kenntnis davon bestätigt haben, dass Sie dadurch Ihr Widerrufsrecht verlieren, und wir Ihnen eine Bestätigung des Vertrags zur Verfügung gestellt haben (§ 356 BGB).",
            ]),
          },
          {
            heading: "Für Dienstleistungen (Gespräche und Pakete)",
            body: de(b, " des Vertragsabschlusses.", [
              "Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen sollen, so haben Sie uns einen angemessenen Betrag zu zahlen, der dem Anteil der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des Widerrufsrechts hinsichtlich dieses Vertrags unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.",
              "Das Widerrufsrecht erlischt mit der vollständigen Erbringung der Dienstleistung, wenn Sie vorher ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist beginnen, und Ihre Kenntnis davon bestätigt haben, dass Ihr Widerrufsrecht mit vollständiger Vertragserfüllung erlischt (§ 356 BGB).",
            ]),
          },
          {
            heading: "Ausnahmen",
            body: ["Kein Widerrufsrecht besteht unter anderem bei Waren, die nach Ihren persönlichen Vorgaben angefertigt werden (§ 312g Abs. 2 BGB)."],
          },
          {
            heading: "Muster-Widerrufsformular",
            body: [
              "(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)",
              {
                list: [
                  `An ${b.name}, ${b.address}, E-Mail: ${b.email}:`,
                  "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)",
                  "Bestellt am (*)/erhalten am (*)",
                  "Name des/der Verbraucher(s)",
                  "Anschrift des/der Verbraucher(s)",
                  "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)",
                  "Datum",
                ],
              },
              "(*) Unzutreffendes streichen.",
            ],
          },
        ],
      }
    : {
        title: "Right of withdrawal",
        description: "Your 14-day right of withdrawal and the model withdrawal form",
        intro: ["The right of withdrawal applies to consumers, meaning people who buy mainly for private purposes. Please read the section that fits your order."],
        sections: [
          {
            heading: "For goods",
            body: en(
              b,
              "on which you acquire, or a third party other than the carrier and indicated by you acquires, physical possession of the goods. If several goods from one order are delivered separately, the period starts on the day you acquire physical possession of the last good.",
              [
                "You shall send back the goods or hand them over to us without undue delay and in any event not later than 14 days from the day on which you communicate your withdrawal from this contract to us. The deadline is met if you send back the goods before the period of 14 days has expired.",
                "[PLACEHOLDER: “You” or “We”] will have to bear the direct cost of returning the goods.",
                "You are only liable for any diminished value of the goods resulting from the handling other than what is necessary to establish the nature, characteristics and functioning of the goods.",
              ],
              true
            ),
          },
          {
            heading: "For downloads (digital content)",
            body: en(b, "of the conclusion of the contract.", [
              { h3: "When the right of withdrawal ends early" },
              "The right of withdrawal ends once we have begun to perform the contract after you expressly agreed that we begin before the withdrawal period ends, you confirmed that you know you thereby lose your right of withdrawal, and we gave you a confirmation of the contract (§ 356 BGB).",
            ]),
          },
          {
            heading: "For services (calls and packages)",
            body: en(b, "of the conclusion of the contract.", [
              "If you requested to begin the performance of services during the withdrawal period, you shall pay us an amount which is in proportion to what has been provided until you have communicated us your withdrawal from this contract, in comparison with the full coverage of the contract.",
              "The right of withdrawal ends once the service has been fully provided, if you expressly agreed beforehand that we begin before the withdrawal period ends and confirmed that you know you lose your right of withdrawal once we have fully performed the contract (§ 356 BGB).",
            ]),
          },
          {
            heading: "Exceptions",
            body: ["There is no right of withdrawal, among other cases, for goods made to your personal specifications (§ 312g(2) BGB)."],
          },
          {
            heading: "Model withdrawal form",
            body: [
              "(Complete and return this form only if you wish to withdraw from the contract.)",
              {
                list: [
                  `To ${b.name}, ${b.address}, email: ${b.email}:`,
                  "I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*)/for the provision of the following service (*),",
                  "Ordered on (*)/received on (*),",
                  "Name of consumer(s),",
                  "Address of consumer(s),",
                  "Signature of consumer(s) (only if this form is notified on paper),",
                  "Date",
                ],
              },
              "(*) Delete as appropriate.",
            ],
          },
        ],
      };
