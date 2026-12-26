import { Fragment } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { LEGAL_DATE, type LegalBlock, type LegalDoc } from "@/lib/legal";

/** Text with [words](link) turned into links. */
function Rich({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    const cls = "font-medium text-foreground underline underline-offset-2";
    return m[2].startsWith("/") ? (
      <Link key={i} href={m[2]} className={cls}>
        {m[1]}
      </Link>
    ) : (
      <a key={i} href={m[2]} className={cls}>
        {m[1]}
      </a>
    );
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string")
    return (
      <p>
        <Rich text={block} />
      </p>
    );
  if ("list" in block)
    return (
      <ul className="list-disc space-y-2 pl-5">
        {block.list.map((item, i) => (
          <li key={i}>
            {typeof item === "string" ? (
              <Rich text={item} />
            ) : (
              <>
                <strong className="font-semibold text-foreground">{item[0]}</strong> <Rich text={item[1]} />
              </>
            )}
          </li>
        ))}
      </ul>
    );
  return (
    <dl className="divide-y divide-border rounded-card border border-border bg-surface">
      {block.rows.map(([what, examples]) => (
        <div key={what} className="px-4 py-3 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt className="font-semibold text-foreground">{what}</dt>
          <dd>{examples}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The Terms or the Privacy Policy. Open to everyone, signed in or not. */
export function LegalPage({ doc, other }: { doc: LegalDoc; other: { href: string; label: string } }) {
  return (
    <div className="mx-auto max-w-2xl px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-16">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Cactus home">
          <Wordmark />
        </Link>
        <Link href={other.href} className="text-sm font-semibold text-muted hover:text-foreground">
          {other.label}
        </Link>
      </header>
      <h1 className="mt-10 text-3xl font-semibold tracking-tight">{doc.title}</h1>
      <p className="mt-1 text-sm text-muted">Effective {LEGAL_DATE}</p>
      <div className="mt-6 text-[15px] leading-relaxed text-muted">
        <Block block={doc.intro} />
        {doc.sections.map((s, i) => (
          <section key={s.title} className="mt-8 space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {i + 1}. {s.title}
            </h2>
            {s.blocks.map((b, j) => (
              <Block key={j} block={b} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
