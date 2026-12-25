import * as fr from "../fr";
import * as hi from "../hi";
import type { LegalPageSource } from "../types";
import { EXTERNAL_MEDIA, NECESSARY, ON_USE, storageTable } from "../storage";

export const cookies: LegalPageSource = (lang, b) =>
  lang === "fr"
    ? fr.cookies(b)
    : lang === "hi"
    ? hi.cookies(b)
    : lang === "de"
    ? {
        title: "Cookies und Browser-Speicher",
        description: "Alles, was swapnilsrivastava.eu in Ihrem Browser speichert",
        intro: ["Diese Seite nennt jeden Eintrag, den diese Website in Ihrem Browser speichert. Es gibt keine Werbe- und keine Analyse-Cookies."],
        sections: [
          {
            heading: "Notwendig",
            body: ["Ohne diese Einträge funktionieren Anmeldung, Warenkorb oder Ihre Einstellungen nicht. Eine Einwilligung ist dafür nicht erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).", storageTable(lang, NECESSARY)],
          },
          {
            heading: "Nur, wenn Sie die Funktion nutzen",
            body: ["Diese Anbieter werden erst geladen, wenn Sie bezahlen, sich anmelden oder als Gast bestellen.", storageTable(lang, ON_USE)],
          },
          {
            heading: "Externe Medien",
            body: [
              "Diese Inhalte werden erst geladen, wenn Sie darauf klicken oder externe Medien erlauben (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO). „Externe Medien erlauben“ gilt für Giphy und Spotify; Videos starten immer erst nach einem Klick.",
              storageTable(lang, EXTERNAL_MEDIA),
            ],
          },
          {
            heading: "Auswahl ändern",
            body: ["Sie können Ihre Auswahl jederzeit über die Schaltfläche mit dem Fingerabdruck oder in den [Datenschutz-Einstellungen](/user-preferences) ändern. In den Einstellungen Ihres Browsers können Sie außerdem alle Einträge löschen."],
          },
        ],
      }
    : {
        title: "Cookies and browser storage",
        description: "Everything swapnilsrivastava.eu stores in your browser",
        intro: ["This page lists every item this website stores in your browser. There are no advertising cookies and no analytics cookies."],
        sections: [
          {
            heading: "Necessary",
            body: ["Signing in, the cart or your settings can't work without these items. They don't need your consent (§ 25(2) no. 2 TDDDG).", storageTable(lang, NECESSARY)],
          },
          {
            heading: "Only when you use the feature",
            body: ["These providers load only when you pay, sign in or order as a guest.", storageTable(lang, ON_USE)],
          },
          {
            heading: "External media",
            body: [
              "This content loads only after you click it or allow external media (§ 25(1) TDDDG, Art. 6(1)(a) GDPR). “Allow external media” covers Giphy and Spotify; videos always wait for a click.",
              storageTable(lang, EXTERNAL_MEDIA),
            ],
          },
          {
            heading: "Change your choice",
            body: ["You can change your choice at any time with the fingerprint button or in the [privacy settings](/user-preferences). You can also delete every item in your browser's settings."],
          },
        ],
      };
