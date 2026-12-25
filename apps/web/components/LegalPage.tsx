import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { Fragment, ReactNode } from "react";
import type { LegalPageProps } from "../lib/legal";
import type { LegalBlock, LegalLang } from "../lib/legal/types";

const LANGUAGES: { lang: LegalLang; locale: string; name: string }[] = [
  { lang: "de", locale: "de-DE", name: "Deutsch" },
  { lang: "en", locale: "en-US", name: "English" },
  { lang: "fr", locale: "fr-FR", name: "Français" },
  { lang: "hi", locale: "hi-IN", name: "हिन्दी" },
];

const TEXT: Record<LegalLang, { languages: string; draft: string; translation?: string }> = {
  de: {
    languages: "Sprache dieser Seite",
    draft: "Entwurf: Angaben in eckigen Klammern fehlen noch. Dieser Text ist eine Vorlage und keine Rechtsberatung.",
  },
  en: {
    languages: "Language of this page",
    draft: "Draft: details in square brackets are still missing. This text is a template, not legal advice.",
  },
  fr: {
    languages: "Langue de cette page",
    draft: "Brouillon : les informations entre crochets manquent encore. Ce texte est un modèle et non un conseil juridique.",
    translation: "Ce texte est une traduction. En cas de différence, la version allemande s'applique.",
  },
  hi: {
    languages: "इस पेज की भाषा",
    draft: "मसौदा: चौकोर कोष्ठक में दी गई जानकारी अभी बाकी है। यह एक नमूना है, कानूनी सलाह नहीं।",
    translation: "यह एक अनुवाद है। अंतर होने पर जर्मन संस्करण लागू होता है।",
  },
};

const linkClass = "underline underline-offset-2 hover:no-underline";

/** Turns [text](/path) into a link; everything else stays plain text */
function inline(text: string): ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (!link) return <Fragment key={i}>{part}</Fragment>;
    const [, label, href] = link;
    // Files and other sites are plain links; pages go through the router
    return /^https?:|\.txt$/.test(href) ? (
      <a key={i} href={href} className={linkClass}>{label}</a>
    ) : (
      <Link key={i} href={href} className={linkClass}>{label}</Link>
    );
  });
}

function Block({ block, label }: { block: LegalBlock; label: string }) {
  if (typeof block === "string") return <p className="mb-4 break-words">{inline(block)}</p>;
  if ("h3" in block) return <h3 className="mb-2 mt-6 text-lg">{block.h3}</h3>;
  if ("list" in block) {
    return (
      <ul className="mb-4 list-disc space-y-1 pl-6">
        {block.list.map((item) => <li key={item} className="break-words">{inline(item)}</li>)}
      </ul>
    );
  }
  const { head, rows } = block.table;
  // Focusable, so keyboard users can scroll a wide table sideways on a phone
  return (
    <div role="region" aria-label={label} tabIndex={0} className="mb-6 overflow-x-auto rounded-lg border border-[var(--border-subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--text-primary)]">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <thead className="bg-[var(--surface-inset)]">
          <tr>{head.map((cell) => <th key={cell} scope="col" className="p-3 align-top">{cell}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t border-[var(--border-subtle)]">
              {row.map((cell, i) => <td key={i} className="break-words p-3 align-top">{inline(cell)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LegalPage({ page, lang, draft }: LegalPageProps) {
  const { pathname } = useRouter();
  const text = TEXT[lang];
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 font-poppins text-[var(--text-primary)]">
      <Head>
        <title>{`${page.title} - swapnilsrivastava.eu`}</title>
        <meta name="description" content={page.description} />
        {draft && <meta name="robots" content="noindex" />}
      </Head>
      <article lang={lang} className="mx-auto max-w-4xl">
        <nav aria-label={text.languages} className="mb-4 flex flex-wrap gap-x-5 text-sm">
          {LANGUAGES.map((l) => (
            <Link
              key={l.lang}
              href={pathname}
              locale={l.locale}
              lang={l.lang}
              hrefLang={l.lang}
              aria-current={l.lang === lang ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center ${l.lang === lang ? "border-b-2 border-current" : linkClass}`}
            >
              {l.name}
            </Link>
          ))}
        </nav>
        <h1 className="mb-6 break-words text-3xl [hyphens:auto]">{page.title}</h1>
        {draft && (
          <p role="note" className="mb-6 rounded-lg border-2 border-[var(--status-warning)] bg-[var(--surface-raised)] p-4">
            {text.draft}
          </p>
        )}
        {text.translation && <p className="mb-4 text-sm text-[var(--text-muted)]">{text.translation}</p>}
        {page.intro?.map((block, i) => <Block key={i} block={block} label={page.title} />)}
        {page.sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="mb-3 text-2xl">{section.heading}</h2>
            {section.body.map((block, i) => <Block key={i} block={block} label={section.heading} />)}
          </section>
        ))}
      </article>
    </div>
  );
}
