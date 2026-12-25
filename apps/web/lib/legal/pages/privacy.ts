import * as fr from "../fr";
import * as hi from "../hi";
import type { LegalPageSource } from "../types";

export const privacy: LegalPageSource = (lang, b) =>
  lang === "fr"
    ? fr.privacy(b)
    : lang === "hi"
    ? hi.privacy(b)
    : lang === "de"
    ? {
        title: "Datenschutzerklärung",
        description: "Welche Daten swapnilsrivastava.eu verarbeitet, wozu, wie lange und welche Rechte Sie haben",
        sections: [
          {
            heading: "Verantwortlicher",
            body: [`${b.name}, ${b.address}`, `E-Mail: ${b.email}`, "[PLATZHALTER: Name und Kontakt des Datenschutzbeauftragten, falls einer bestellt ist, sonst diesen Satz streichen]"],
          },
          {
            heading: "Welche Daten wir verarbeiten",
            body: [
              "„Vertrag“ bedeutet Art. 6 Abs. 1 lit. b DSGVO, „Einwilligung“ Art. 6 Abs. 1 lit. a, „gesetzliche Pflicht“ Art. 6 Abs. 1 lit. c und „berechtigtes Interesse“ Art. 6 Abs. 1 lit. f.",
              {
                table: {
                  head: ["Daten", "Zweck", "Rechtsgrundlage", "Speicherdauer"],
                  rows: [
                    ["Verbindungsdaten wie IP-Adresse, Zeitpunkt, aufgerufene Seite und Browser", "Auslieferung und Sicherheit der Website", "Berechtigtes Interesse (sicherer Betrieb)", "[PLATZHALTER: Speicherdauer der Server-Protokolle bei Vercel und Supabase]"],
                    ["Konto: E-Mail-Adresse, Passwort (nur als Hash) oder Google-Kennung", "Anmeldung und Konto", "Vertrag", "Bis zur Löschung des Kontos"],
                    ["Profil: Benutzername, Name, Bild, Website (öffentlich sichtbar)", "Öffentliches Profil", "Vertrag", "Bis zur Löschung des Kontos"],
                    ["Gespeicherte Anschrift", "Lieferung", "Vertrag", "Bis Sie sie löschen oder das Konto gelöscht wird"],
                    ["Bestellung: Name, E-Mail, Lieferanschrift, Produkte, Preise, Zahlungsart und Zahlungskennung", "Abwicklung, Erstattung, Buchführung", "Vertrag; gesetzliche Pflicht (§ 147 AO, § 257 HGB)", "Buchungsbelege 8 Jahre, Geschäftsbriefe 6 Jahre, jeweils ab Jahresende"],
                    ["Download: E-Mail, Wohnsitzland (in Kanada auch die Provinz), Land der Rechnungsadresse, Datei, Anzahl der Abrufe", "Auslieferung digitaler Produkte, Umsatzsteuer", "Vertrag", "Zusammen mit der Bestellung"],
                    ["Terminbuchung: Name, E-Mail, Zeitzone, Notizen, Termin", "Durchführung des Gesprächs und Erinnerungen", "Vertrag", "[PLATZHALTER: Speicherdauer, z. B. 3 Jahre ab Jahresende]"],
                    ["Warenkorb im Konto: Produktnummern und Mengen", "Derselbe Warenkorb auf allen Geräten", "Vertrag", "90 Tage ohne Änderung oder bis zur Löschung des Kontos"],
                    ["Favoriten", "Merkliste im Konto", "Vertrag", "Bis Sie sie entfernen oder das Konto gelöscht wird"],
                    ["Newsletter: E-Mail, Sprache, Zeitpunkte von Anmeldung, Bestätigung und Abmeldung, IP-Adresse als Einweg-Hash", "Versand nach Bestätigung per E-Mail (Double-Opt-in), Schutz vor Missbrauch", "Einwilligung; Nachweis und Missbrauchsschutz: berechtigtes Interesse", "Bis zum Widerruf; danach Nachweis der Einwilligung [PLATZHALTER: z. B. 3 Jahre]"],
                    ["Antwort auf eine Einladung: Familienname, Namen und Alter der Kinder, Allergien, E-Mail, Telefon, Nachricht", "Planung der Feier", "Einwilligung; für Allergien (Gesundheitsdaten) ausdrückliche Einwilligung nach Art. 9 Abs. 2 lit. a DSGVO", "[PLATZHALTER: z. B. 30 Tage nach der Feier]"],
                    ["Aufrufe von Artikeln, Seiten und Links: täglich wechselnder Einweg-Hash der IP-Adresse", "Zählen, ohne Personen zu erkennen", "Berechtigtes Interesse (Reichweite verstehen)", "90 Tage, danach nur Summen"],
                    ["Schutz vor zu vielen Anfragen: Einweg-Hash der IP-Adresse", "Schutz vor Missbrauch", "Berechtigtes Interesse (Sicherheit)", "Höchstens 2 Tage"],
                    ["Widerruf oder Datenschutzanfrage über unser Formular: Name, E-Mail, Bestellung, Nachricht, Sprache, Zeitpunkt", "Bearbeitung und Eingangsbestätigung", "Gesetzliche Pflicht (§ 356a BGB, Art. 12 DSGVO)", "Widerruf: 6 Jahre ab Jahresende; Datenschutzanfrage: [PLATZHALTER: z. B. 3 Jahre ab Jahresende]"],
                    ["Fehlerberichte: Fehlermeldung, Browser, Seite ohne Suchparameter; bei einem Fehler eine Aufzeichnung mit unkenntlich gemachten Texten und Bildern", "Fehler finden und beheben", "Berechtigtes Interesse (stabile Website)", "Höchstens 90 Tage"],
                  ],
                },
              },
              "Angaben, die für eine Bestellung, Buchung oder Anmeldung nötig sind, sind als Pflichtfelder gekennzeichnet. Ohne sie können wir den Vertrag nicht schließen oder erfüllen. Alle anderen Angaben sind freiwillig. Wir treffen keine automatisierten Entscheidungen und erstellen keine Profile.",
            ],
          },
          {
            heading: "Kinder in Einladungsantworten",
            body: ["Angaben zu Kindern dürfen nur Sorgeberechtigte machen. Nennen Sie Allergien nur, wenn wir sie für die Feier kennen sollen."],
          },
          {
            heading: "Wer Daten erhält",
            body: [
              "Dienstleister, die in unserem Auftrag arbeiten, sind vertraglich gebunden (Art. 28 DSGVO). Zahlungsdienste und Google handeln teilweise in eigener Verantwortung.",
              {
                table: {
                  head: ["Anbieter", "Aufgabe", "Ort"],
                  rows: [
                    ["Supabase", "Datenbank, Anmeldung, Dateien", "Speicherung in Frankfurt am Main; Anbieter mit Sitz außerhalb der EU möglich"],
                    ["Vercel", "Hosting", "Server in Frankfurt am Main und weltweites Auslieferungsnetz; Sitz USA"],
                    ["Stripe", "Kartenzahlung", "Irland, USA"],
                    ["PayPal", "Zahlung mit PayPal", "Luxemburg, USA"],
                    ["Postmark (ActiveCampaign)", "Versand von E-Mails", "USA"],
                    ["Sentry", "Fehlerberichte", "Speicherung in der EU; Sitz USA"],
                    ["hCaptcha (Intuition Machines)", "Schutz vor Bots", "USA"],
                    ["Google", "Nur bei „Mit Google anmelden“", "Irland, USA"],
                    ["Giphy, Spotify, YouTube, Vimeo, Loom, Dailymotion", "Externe Medien, nur nach Klick oder Einwilligung", "EU, USA"],
                    ["Versanddienst Ihrer Wahl (DHL, Hermes oder UPS)", "Lieferung", "EU"],
                  ],
                },
              },
              "[PLATZHALTER: Für jeden Anbieter außerhalb der EU die Grundlage der Übermittlung bestätigen: EU-US Data Privacy Framework (Art. 45 DSGVO) oder Standardvertragsklauseln (Art. 46 DSGVO)]",
            ],
          },
          {
            heading: "Cookies und externe Medien",
            body: ["Welche Einträge in Ihrem Browser gespeichert werden, steht auf der Seite [Cookies](/cookies). Ihre Einwilligung können Sie jederzeit in den [Datenschutz-Einstellungen](/user-preferences) mit Wirkung für die Zukunft widerrufen."],
          },
          {
            heading: "Ihre Rechte",
            body: [
              "Sie haben das Recht auf:",
              { list: ["Auskunft über Ihre Daten und eine Kopie (Art. 15 DSGVO)", "Berichtigung (Art. 16 DSGVO)", "Löschung (Art. 17 DSGVO)", "Einschränkung der Verarbeitung (Art. 18 DSGVO)", "Datenübertragbarkeit (Art. 20 DSGVO)", "Widerruf einer Einwilligung, jederzeit und mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO)"] },
              `Unter [Ihre Daten](/user-preferences#your-data) können Sie Ihre Daten herunterladen, Ihr Konto löschen oder uns eine Anfrage senden, auch ohne Konto. Oder schreiben Sie an ${b.email}. Profil und Anschrift können Sie im Konto selbst ändern.`,
              { h3: "Widerspruchsrecht (Art. 21 DSGVO)" },
              "Sie können einer Verarbeitung auf Grundlage eines berechtigten Interesses jederzeit aus Gründen widersprechen, die sich aus Ihrer besonderen Situation ergeben.",
              { h3: "Beschwerde" },
              "Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel an Ihrem Wohnort oder an unserem Sitz (Art. 77 DSGVO).",
            ],
          },
          { heading: "Stand", body: ["Dezember 2026"] },
        ],
      }
    : {
        title: "Privacy policy",
        description: "What data swapnilsrivastava.eu processes, why, for how long, and your rights",
        sections: [
          {
            heading: "Controller",
            body: [`${b.name}, ${b.address}`, `Email: ${b.email}`, "[PLACEHOLDER: name and contact of the data protection officer if one is appointed, otherwise delete this sentence]"],
          },
          {
            heading: "What data we process",
            body: [
              "“Contract” means Art. 6(1)(b) GDPR, “consent” Art. 6(1)(a), “legal duty” Art. 6(1)(c) and “legitimate interest” Art. 6(1)(f).",
              {
                table: {
                  head: ["Data", "Purpose", "Legal basis", "Kept for"],
                  rows: [
                    ["Connection data such as IP address, time, page and browser", "Delivering and securing the website", "Legitimate interest (safe operation)", "[PLACEHOLDER: how long Vercel and Supabase keep server logs]"],
                    ["Account: email address, password (only as a hash) or Google identifier", "Sign-in and account", "Contract", "Until the account is deleted"],
                    ["Profile: username, name, picture, website (publicly visible)", "Public profile", "Contract", "Until the account is deleted"],
                    ["Saved address", "Delivery", "Contract", "Until you delete it or the account is deleted"],
                    ["Order: name, email, delivery address, products, prices, payment method and payment reference", "Fulfilment, refunds, accounting", "Contract; legal duty (§ 147 AO, § 257 HGB)", "Accounting records 8 years, business letters 6 years, each from the end of the year"],
                    ["Download: email, country you live in (in Canada also the province), billing country, file, number of downloads", "Delivering digital products, VAT", "Contract", "Together with the order"],
                    ["Booking: name, email, time zone, notes, appointment", "Holding the call and sending reminders", "Contract", "[PLACEHOLDER: period, e.g. 3 years from the end of the year]"],
                    ["Cart in your account: product numbers and quantities", "The same cart on all your devices", "Contract", "90 days without a change, or until the account is deleted"],
                    ["Favourites", "Your saved products", "Contract", "Until you remove them or the account is deleted"],
                    ["Newsletter: email, language, times of sign-up, confirmation and unsubscribing, IP address as a one-way hash", "Sending it after you confirm by email (double opt-in), preventing misuse", "Consent; proof and misuse protection: legitimate interest", "Until you withdraw consent; then proof of consent [PLACEHOLDER: e.g. 3 years]"],
                    ["Reply to an invitation: family name, children's names and ages, allergies, email, phone, message", "Planning the party", "Consent; for allergies (health data) explicit consent under Art. 9(2)(a) GDPR", "[PLACEHOLDER: e.g. 30 days after the party]"],
                    ["Views of articles, pages and links: a one-way hash of the IP address that changes every day", "Counting without recognising people", "Legitimate interest (understanding reach)", "90 days, then totals only"],
                    ["Limit on too many requests: one-way hash of the IP address", "Preventing misuse", "Legitimate interest (security)", "At most 2 days"],
                    ["Withdrawal or privacy request sent with our form: name, email, order, message, language, time", "Handling it and confirming receipt", "Legal duty (§ 356a BGB, Art. 12 GDPR)", "Withdrawal: 6 years from the end of the year; privacy request: [PLACEHOLDER: e.g. 3 years from the end of the year]"],
                    ["Error reports: error message, browser, page without query parameters; after an error, a recording with texts and images masked", "Finding and fixing errors", "Legitimate interest (a stable website)", "At most 90 days"],
                  ],
                },
              },
              "Details needed for an order, booking or account are marked as required. Without them we can't enter into or perform the contract. Everything else is voluntary. We make no automated decisions and build no profiles.",
            ],
          },
          {
            heading: "Children in invitation replies",
            body: ["Only a parent or guardian may give details about a child. Mention allergies only if we should know about them for the party."],
          },
          {
            heading: "Who receives data",
            body: [
              "Providers who work on our behalf are bound by contract (Art. 28 GDPR). Payment services and Google partly act under their own responsibility.",
              {
                table: {
                  head: ["Provider", "Task", "Place"],
                  rows: [
                    ["Supabase", "Database, sign-in, files", "Stored in Frankfurt am Main; the provider may be based outside the EU"],
                    ["Vercel", "Hosting", "Servers in Frankfurt am Main and a worldwide delivery network; based in the USA"],
                    ["Stripe", "Card payments", "Ireland, USA"],
                    ["PayPal", "PayPal payments", "Luxembourg, USA"],
                    ["Postmark (ActiveCampaign)", "Sending emails", "USA"],
                    ["Sentry", "Error reports", "Stored in the EU; based in the USA"],
                    ["hCaptcha (Intuition Machines)", "Protection from bots", "USA"],
                    ["Google", "Only if you choose “Sign in with Google”", "Ireland, USA"],
                    ["Giphy, Spotify, YouTube, Vimeo, Loom, Dailymotion", "External media, only after a click or consent", "EU, USA"],
                    ["The carrier you choose (DHL, Hermes or UPS)", "Delivery", "EU"],
                  ],
                },
              },
              "[PLACEHOLDER: for each provider outside the EU, confirm the basis for the transfer: EU-US Data Privacy Framework (Art. 45 GDPR) or standard contractual clauses (Art. 46 GDPR)]",
            ],
          },
          {
            heading: "Cookies and external media",
            body: ["The items stored in your browser are listed on the [cookies](/cookies) page. You can withdraw your consent for the future at any time in the [privacy settings](/user-preferences)."],
          },
          {
            heading: "Your rights",
            body: [
              "You have the right to:",
              { list: ["access your data and get a copy (Art. 15 GDPR)", "have it corrected (Art. 16 GDPR)", "have it deleted (Art. 17 GDPR)", "restrict its processing (Art. 18 GDPR)", "take it with you (Art. 20 GDPR)", "withdraw consent at any time for the future (Art. 7(3) GDPR)"] },
              `Under [Your data](/user-preferences#your-data) you can download your data, delete your account or send us a request, even without an account. Or write to ${b.email}. You can change your profile and address yourself in your account.`,
              { h3: "Right to object (Art. 21 GDPR)" },
              "You can object at any time, for reasons arising from your particular situation, to processing based on a legitimate interest.",
              { h3: "Complaints" },
              "You can complain to a data protection authority, for example where you live or where we are based (Art. 77 GDPR).",
            ],
          },
          { heading: "Last updated", body: ["December 2026"] },
        ],
      };
