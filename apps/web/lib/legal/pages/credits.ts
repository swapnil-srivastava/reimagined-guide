import type { LegalPageSource } from "../types";

const NOTICES = "/third-party-notices.txt";

const fonts = (free: string) => [
  ["Poppins", "The Poppins Project Authors", "[SIL Open Font License 1.1](https://openfontlicense.org)"],
  ["Noto Sans", "The Noto Project Authors", "[SIL Open Font License 1.1](https://openfontlicense.org)"],
  ["Cookie", "Ania Kruk", "[SIL Open Font License 1.1](https://openfontlicense.org)"],
  ["Roboto", "The Roboto Project Authors", "[SIL Open Font License 1.1](https://openfontlicense.org)"],
  [`[Font Awesome Free](https://fontawesome.com) (${free})`, "Fonticons, Inc.", "[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)"],
  ["Material Icons", "Google", "[Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)"],
];

export const credits: LegalPageSource = (lang) =>
  lang === "fr"
    ? {
        title: "Licences et crédits",
        description: "Polices, icônes et logiciels libres sur swapnilsrivastava.eu",
        sections: [
          { heading: "Polices et icônes", body: [{ table: { head: ["Nom", "Auteur", "Licence"], rows: fonts("icônes, non modifiées") } }] },
          {
            heading: "Logiciels libres",
            body: [
              `Ce site utilise des logiciels libres. Tous les paquets et leurs textes de licence figurent dans la [liste des licences tierces](${NOTICES}).`,
              "Les images sont traitées sur le serveur avec libvips (LGPL 3.0 ou ultérieure, [code source](https://github.com/libvips/libvips)). Les données de navigateur proviennent de caniuse.com (CC BY 4.0).",
            ],
          },
          { heading: "Marques", body: ["Les noms et logos d'autres entreprises et projets appartiennent à leurs propriétaires. Ils montrent les outils utilisés et n'impliquent ni partenariat ni recommandation."] },
        ],
      }
    : lang === "hi"
    ? {
        title: "लाइसेंस और श्रेय",
        description: "swapnilsrivastava.eu पर इस्तेमाल किए गए फ़ॉन्ट, आइकन और ओपन-सोर्स सॉफ़्टवेयर",
        sections: [
          { heading: "फ़ॉन्ट और आइकन", body: [{ table: { head: ["नाम", "निर्माता", "लाइसेंस"], rows: fonts("आइकन, बिना बदलाव") } }] },
          {
            heading: "ओपन-सोर्स सॉफ़्टवेयर",
            body: [
              `यह वेबसाइट ओपन-सोर्स सॉफ़्टवेयर इस्तेमाल करती है। हर पैकेज और उसका लाइसेंस [तीसरे पक्ष के लाइसेंस की सूची](${NOTICES}) में है।`,
              "तस्वीरें सर्वर पर libvips से प्रोसेस होती हैं (LGPL 3.0 या बाद का, [सोर्स कोड](https://github.com/libvips/libvips))। ब्राउज़र डेटा caniuse.com से है (CC BY 4.0)।",
            ],
          },
          { heading: "ट्रेडमार्क", body: ["दूसरी कंपनियों और प्रोजेक्ट के नाम और लोगो उनके मालिकों के हैं। वे दिखाते हैं कि किन चीज़ों के साथ काम होता है, और किसी साझेदारी या सिफ़ारिश का संकेत नहीं हैं।"] },
        ],
      }
    : lang === "de"
    ? {
        title: "Lizenzen und Danksagung",
        description: "Schriften, Symbole und freie Software auf swapnilsrivastava.eu",
        sections: [
          { heading: "Schriften und Symbole", body: [{ table: { head: ["Name", "Urheber", "Lizenz"], rows: fonts("Symbole, unverändert") } }] },
          {
            heading: "Freie Software",
            body: [
              `Diese Website nutzt freie Software. Alle Pakete mit ihren Lizenztexten stehen in der [Liste der Drittanbieter-Lizenzen](${NOTICES}).`,
              "Bilder werden auf dem Server mit libvips verarbeitet (LGPL 3.0 oder neuer, [Quellcode](https://github.com/libvips/libvips)). Browserdaten stammen von caniuse.com (CC BY 4.0).",
            ],
          },
          { heading: "Marken", body: ["Namen und Logos anderer Unternehmen und Projekte gehören ihren Inhabern. Sie zeigen, womit gearbeitet wird, und bedeuten keine Partnerschaft oder Empfehlung."] },
        ],
      }
    : {
        title: "Licences and credits",
        description: "Fonts, icons and open-source software on swapnilsrivastava.eu",
        sections: [
          { heading: "Fonts and icons", body: [{ table: { head: ["Name", "Author", "Licence"], rows: fonts("icons, unchanged") } }] },
          {
            heading: "Open-source software",
            body: [
              `This website uses open-source software. Every package and its licence text is in the [third-party notices](${NOTICES}).`,
              "Images are processed on the server with libvips (LGPL 3.0 or later, [source code](https://github.com/libvips/libvips)). Browser data comes from caniuse.com (CC BY 4.0).",
            ],
          },
          { heading: "Trademarks", body: ["Names and logos of other companies and projects belong to their owners. They show what I work with and don't imply a partnership or endorsement."] },
        ],
      };
