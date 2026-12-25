// Every item the site keeps in a visitor's browser. The cookie page is built
// from this list, and lib/legal/legal.test.ts fails when the code uses a
// storage key that is missing here.
import type { LegalBlock, LegalLang } from "./types";

type Text = Record<LegalLang, string>;

export interface StorageItem {
  name: string;
  where: Text;
  purpose: Text;
  duration: Text;
  provider: string;
}

const LOCAL: Text = { de: "Local Storage", en: "Local storage", fr: "Stockage local", hi: "लोकल स्टोरेज" };
const SESSION: Text = { de: "Session Storage", en: "Session storage", fr: "Stockage de session", hi: "सेशन स्टोरेज" };
const COOKIE: Text = { de: "Cookie", en: "Cookie", fr: "Cookie", hi: "कुकी" };
const OWN = "swapnilsrivastava.eu";

export const NECESSARY: StorageItem[] = [
  {
    name: "sb-…-auth-token",
    where: LOCAL,
    purpose: { de: "Hält Sie angemeldet, auch als Gast während einer Bestellung", en: "Keeps you signed in, also as a guest while you place an order", fr: "Vous garde connecté, y compris comme invité pendant une commande", hi: "आपको साइन इन रखता है, ऑर्डर करते समय मेहमान के रूप में भी" },
    duration: { de: "Bis zur Abmeldung", en: "Until you sign out", fr: "Jusqu'à la déconnexion", hi: "साइन आउट करने तक" },
    provider: `${OWN} (Supabase)`,
  },
  {
    name: "theme",
    where: LOCAL,
    purpose: { de: "Merkt sich das gewählte Farbschema", en: "Remembers the colour theme you picked", fr: "Mémorise le thème de couleurs choisi", hi: "आपका चुना हुआ रंग थीम याद रखता है" },
    duration: { de: "Bis Sie es löschen", en: "Until you delete it", fr: "Jusqu'à ce que vous le supprimiez", hi: "जब तक आप इसे न मिटाएँ" },
    provider: OWN,
  },
  {
    name: "consent",
    where: LOCAL,
    purpose: { de: "Merkt sich Ihre Entscheidung zu externen Medien", en: "Remembers your choice about external media", fr: "Mémorise votre choix sur les médias externes", hi: "बाहरी मीडिया के बारे में आपकी पसंद याद रखता है" },
    duration: { de: "1 Jahr", en: "1 year", fr: "1 an", hi: "1 साल" },
    provider: OWN,
  },
  {
    name: "login-return-to",
    where: LOCAL,
    purpose: { de: "Führt Sie nach der Anmeldung zur vorherigen Seite zurück", en: "Takes you back to the page you came from after signing in", fr: "Vous ramène à la page précédente après la connexion", hi: "साइन इन के बाद आपको पिछले पेज पर वापस ले जाता है" },
    duration: { de: "30 Minuten", en: "30 minutes", fr: "30 minutes", hi: "30 मिनट" },
    provider: OWN,
  },
  {
    name: "guest-cart",
    where: SESSION,
    purpose: { de: "Warenkorb ohne Anmeldung (Produktnummern und Mengen)", en: "Your cart when you are not signed in (product numbers and quantities)", fr: "Votre panier lorsque vous n'êtes pas connecté (numéros de produit et quantités)", hi: "साइन इन न होने पर आपका कार्ट (उत्पाद संख्या और मात्रा)" },
    duration: { de: "Bis der Tab geschlossen wird, höchstens 24 Stunden ohne Änderung", en: "Until you close the tab, at most 24 hours without a change", fr: "Jusqu'à la fermeture de l'onglet, au plus 24 heures sans modification", hi: "टैब बंद करने तक, बिना बदलाव के ज़्यादा से ज़्यादा 24 घंटे" },
    provider: OWN,
  },
  {
    name: "guest-cart-handoff",
    where: LOCAL,
    purpose: { de: "Nimmt den Warenkorb über den Anmeldelink aus der E-Mail mit", en: "Carries your cart through the sign-in link we email you", fr: "Conserve votre panier lorsque vous utilisez le lien de connexion reçu par e-mail", hi: "ईमेल वाले साइन-इन लिंक के साथ आपका कार्ट ले जाता है" },
    duration: { de: "1 Stunde", en: "1 hour", fr: "1 heure", hi: "1 घंटा" },
    provider: OWN,
  },
  {
    name: "cart-checkout",
    where: SESSION,
    purpose: { de: "Ordnet eine Zahlung dem richtigen Warenkorb zu", en: "Links a payment to the right cart", fr: "Associe un paiement au bon panier", hi: "भुगतान को सही कार्ट से जोड़ता है" },
    duration: { de: "Bis der Tab geschlossen wird", en: "Until you close the tab", fr: "Jusqu'à la fermeture de l'onglet", hi: "टैब बंद करने तक" },
    provider: OWN,
  },
  {
    name: "sentryReplaySession",
    where: SESSION,
    purpose: { de: "Fehleranalyse: ordnet eine Aufzeichnung einem Fehler zu", en: "Error analysis: links a recording to an error", fr: "Analyse d'erreurs : associe un enregistrement à une erreur", hi: "त्रुटि विश्लेषण: रिकॉर्डिंग को त्रुटि से जोड़ता है" },
    duration: { de: "Bis der Tab geschlossen wird", en: "Until you close the tab", fr: "Jusqu'à la fermeture de l'onglet", hi: "टैब बंद करने तक" },
    provider: `${OWN} (Sentry)`,
  },
];

/** Only when you use the feature: pay, or prove you are not a bot */
export const ON_USE: StorageItem[] = [
  {
    name: "__stripe_mid, __stripe_sid",
    where: COOKIE,
    purpose: { de: "Betrugsprävention bei Kartenzahlung, sobald Sie die Zahlung starten", en: "Fraud prevention for card payments, once you start to pay", fr: "Prévention de la fraude pour les paiements par carte, dès que vous commencez à payer", hi: "कार्ड भुगतान में धोखाधड़ी से बचाव, जब आप भुगतान शुरू करते हैं" },
    duration: { de: "1 Jahr / 30 Minuten", en: "1 year / 30 minutes", fr: "1 an / 30 minutes", hi: "1 साल / 30 मिनट" },
    provider: "Stripe",
  },
  {
    name: "PayPal",
    where: { de: "Cookies und Local Storage", en: "Cookies and local storage", fr: "Cookies et stockage local", hi: "कुकीज़ और लोकल स्टोरेज" },
    purpose: { de: "Zahlung mit PayPal und Betrugsprävention, wenn die Kasse geöffnet ist", en: "Paying with PayPal and fraud prevention, when the checkout is open", fr: "Paiement avec PayPal et prévention de la fraude, lorsque la caisse est ouverte", hi: "PayPal से भुगतान और धोखाधड़ी से बचाव, जब चेकआउट खुला हो" },
    duration: { de: "Legt PayPal fest", en: "Set by PayPal", fr: "Fixée par PayPal", hi: "PayPal तय करता है" },
    provider: "PayPal",
  },
  {
    name: "hCaptcha",
    where: { de: "Cookies und Local Storage", en: "Cookies and local storage", fr: "Cookies et stockage local", hi: "कुकीज़ और लोकल स्टोरेज" },
    purpose: { de: "Schutz vor Bots bei der Anmeldung und bei Gastbestellungen", en: "Protection from bots at sign-in and guest checkout", fr: "Protection contre les robots lors de la connexion et des commandes en tant qu'invité", hi: "साइन-इन और मेहमान ऑर्डर पर बॉट से सुरक्षा" },
    duration: { de: "Legt hCaptcha fest", en: "Set by hCaptcha", fr: "Fixée par hCaptcha", hi: "hCaptcha तय करता है" },
    provider: "Intuition Machines (hCaptcha)",
  },
];

/** Only after consent or a click on "Load" / "Play" */
export const EXTERNAL_MEDIA: StorageItem[] = ["Giphy", "Spotify", "YouTube", "Vimeo", "Loom", "Dailymotion"].map((provider) => ({
  name: provider,
  where: { de: "Cookies und Local Storage", en: "Cookies and local storage", fr: "Cookies et stockage local", hi: "कुकीज़ और लोकल स्टोरेज" },
  purpose: { de: "Zeigt eingebettete Inhalte an", en: "Shows embedded content", fr: "Affiche des contenus intégrés", hi: "एम्बेड की गई सामग्री दिखाता है" },
  duration: { de: `Legt ${provider} fest`, en: `Set by ${provider}`, fr: `Fixée par ${provider}`, hi: `${provider} तय करता है` },
  provider,
}));

const HEAD: Record<LegalLang, string[]> = {
  de: ["Name", "Art", "Zweck", "Dauer", "Anbieter"],
  en: ["Name", "Type", "Purpose", "Duration", "Provider"],
  fr: ["Nom", "Type", "Finalité", "Durée", "Fournisseur"],
  hi: ["नाम", "प्रकार", "उद्देश्य", "अवधि", "प्रदाता"],
};

export const storageTable = (lang: LegalLang, items: StorageItem[]): LegalBlock => ({
  table: {
    head: HEAD[lang],
    rows: items.map((i) => [i.name, i.where[lang], i.purpose[lang], i.duration[lang], i.provider]),
  },
});
