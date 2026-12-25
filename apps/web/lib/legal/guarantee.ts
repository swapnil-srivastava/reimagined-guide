// The EU notice on the legal guarantee (Implementing Regulation (EU) 2025/1960),
// which shops must show before goods are bought and in the order confirmation.
// The pictures are the official colour files; the rules forbid changing them
// in any way, so show them as they are (no next/image, no filters):
// https://commission.europa.eu/publications/practical-guidelines-and-high-resolution-vector-files-eu-notice-and-label-product-guarantees_en
const NOTICES = {
  de: { image: "/guarantee/notice-de.png", href: "https://europa.eu/youreurope/garantien" },
  en: { image: "/guarantee/notice-en.png", href: "https://europa.eu/youreurope/guarantees" },
  fr: { image: "/guarantee/notice-fr.png", href: "https://europa.eu/youreurope/garanties" },
};
export const NOTICE_SIZE = { width: 1654, height: 2339 };

/** The notice for a site language. It only exists in EU languages, so Hindi gets the English one. */
export function guaranteeNotice(locale: string | undefined) {
  const lang = (locale ?? "").slice(0, 2);
  const key = lang === "de" || lang === "fr" ? lang : "en";
  return { lang: key, ...NOTICES[key] };
}

/** Adds the notice to the end of an order confirmation that has goods to ship. */
export function withGuaranteeNotice(html: string, ships: boolean, siteUrl: string): string {
  if (!ships) return html;
  const { image, href } = guaranteeNotice("en");
  const block = `<div style="max-width: 600px; margin: 24px auto 0 auto; font-family: 'Poppins', Arial, sans-serif;">
  <p style="color: #374151; font-size: 14px; margin: 0 0 12px 0;">Your legal guarantee rights for goods: <a href="${href}">${href}</a></p>
  <a href="${href}"><img src="${siteUrl}${image}" alt="EU notice on the legal guarantee: at least two years for goods sold in the European Union" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;"></a>
</div>`;
  return html.replace("</body>", () => `${block}</body>`);
}

export function withGuaranteeText(text: string, ships: boolean): string {
  return ships ? `${text}\n\nGoods have a legal guarantee of at least two years in the EU. Your rights: ${guaranteeNotice("en").href}` : text;
}
