import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { BlogPost } from "@shared/schema";
import { useCopy, useFormatDate } from "@/i18n";
import { blogPostCopy } from "@/i18n/pages/blog-post";

// The article comes from the database in English, so its title, excerpt and body carry
// lang="en"; only the page chrome around it is translated. No usePageMeta here: the
// server titles each article from the post itself.

// Article typography. h1/h2 pick up the light serif from the site theme.
const MD = {
  h2: "mt-12 mb-4 text-[28px]",
  h3: "mt-9 mb-3 text-[19px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]",
  p: "my-5 text-[17px] leading-[1.7] text-[color:var(--nd-ink-70)]",
  ul: "my-5 ml-5 list-disc space-y-2 text-[17px] leading-[1.7] text-[color:var(--nd-ink-70)] marker:text-[color:var(--nd-ink-50)]",
  ol: "my-5 ml-5 list-decimal space-y-2 text-[17px] leading-[1.7] text-[color:var(--nd-ink-70)] marker:text-[color:var(--nd-ink-50)]",
  blockquote:
    "my-7 border-l border-[color:var(--nd-line)] pl-5 text-[17px] leading-[1.7] text-[color:var(--nd-ink)]",
  a: "text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]",
  strong: "font-medium text-[color:var(--nd-ink)]",
};

const isBullet = (line: string) => line.startsWith("- ") || line.startsWith("* ");
const isNumbered = (line: string) => /^\d+\.\s/.test(line);
const isQuote = (line: string) => line.startsWith("> ") || line === ">";

function MarkdownContent({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith("### ")) {
      elements.push(
        <h3 key={i} className={MD.h3}>
          {renderInlineMarkdown(line.slice(4))}
        </h3>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2 key={i} className={MD.h2}>
          {renderInlineMarkdown(line.slice(3))}
        </h2>
      );
    } else if (line.startsWith("# ")) {
      // The page already has its h1 (the post title); demote like the server shell does.
      elements.push(
        <h2 key={i} className={MD.h2}>
          {renderInlineMarkdown(line.slice(2))}
        </h2>
      );
    } else if (isBullet(line)) {
      const items: string[] = [line.slice(2)];
      while (i + 1 < lines.length && isBullet(lines[i + 1])) {
        i++;
        items.push(lines[i].slice(2));
      }
      elements.push(
        <ul key={i} className={MD.ul}>
          {items.map((item, j) => (
            <li key={j}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
    } else if (isNumbered(line)) {
      const items: string[] = [line.replace(/^\d+\.\s+/, "")];
      while (i + 1 < lines.length && isNumbered(lines[i + 1])) {
        i++;
        items.push(lines[i].replace(/^\d+\.\s+/, ""));
      }
      elements.push(
        <ol key={i} className={MD.ol}>
          {items.map((item, j) => (
            <li key={j}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      );
    } else if (isQuote(line)) {
      const parts: string[] = [line.slice(1).trim()];
      while (i + 1 < lines.length && isQuote(lines[i + 1])) {
        i++;
        parts.push(lines[i].slice(1).trim());
      }
      elements.push(
        <blockquote key={i} className={MD.blockquote}>
          {renderInlineMarkdown(parts.filter(Boolean).join(" "))}
        </blockquote>
      );
    } else if (line.trim() === "") {
      continue;
    } else {
      elements.push(
        <p key={i} className={MD.p}>
          {renderInlineMarkdown(line)}
        </p>
      );
    }
  }

  return <div>{elements}</div>;
}

// Only link to web, mail, phone and same-site targets.
function isSafeHref(href: string) {
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href);
}

function renderInlineMarkdown(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className={MD.strong}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (!isSafeHref(href)) return label;
      const external = /^https?:\/\//i.test(href);
      return (
        <a
          key={i}
          href={href}
          className={MD.a}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {label}
        </a>
      );
    }
    return part;
  });
}

const COLUMN = "mx-auto w-full max-w-[68ch]";

function BackLink() {
  const t = useCopy(blogPostCopy);
  return (
    <Link href="/blog" data-testid="link-back-to-blog" className="nd-btn nd-btn-ghost text-[14px]">
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      {t.backToAll}
    </Link>
  );
}

export default function BlogPostPage() {
  const t = useCopy(blogPostCopy);
  const formatDate = useFormatDate();
  const [, params] = useRoute("/blog/:slug");
  const slug = params?.slug;

  const { data: post, isLoading, error } = useQuery<BlogPost>({
    queryKey: [`/api/posts/${slug}`],
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div data-testid="page-blog-post" className="min-h-screen">
        <div className="nd-container nd-section" aria-busy="true">
          <div className={COLUMN + " animate-pulse"}>
            <div className="h-3 w-32 rounded-full bg-[color:var(--nd-line)]" />
            <div className="mt-8 h-9 w-3/4 rounded-full bg-[color:var(--nd-line)]" />
            <div className="mt-10 space-y-4">
              <div className="h-3.5 w-full rounded-full bg-[color:var(--nd-line)]" />
              <div className="h-3.5 w-5/6 rounded-full bg-[color:var(--nd-line)]" />
              <div className="h-3.5 w-4/5 rounded-full bg-[color:var(--nd-line)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div data-testid="page-blog-post" className="min-h-screen">
        <div className="nd-container nd-section">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.notFound.eyebrow}</span>
            <h1 className="nd-display text-[clamp(34px,4.6vw,52px)]">
              {t.notFound.title}{" "}
              <span className="nd-soft">{t.notFound.titleSoft}</span>
            </h1>
            <p className="nd-lead">{t.notFound.body}</p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/blog" data-testid="button-back-to-blog" className="nd-btn nd-btn-primary">
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t.backToAll}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="page-blog-post" className="min-h-screen">
      <section className="nd-section pb-0">
        <div className="nd-container">
          <header className={COLUMN}>
            <BackLink />

            <time className="mt-10 block text-[13px] text-[color:var(--nd-ink-50)]">
              {formatDate(post.publishedAt as unknown as string)}
            </time>

            <h1 lang="en" data-testid="text-post-title" className="mt-4 text-[clamp(34px,4.6vw,52px)]">
              {post.title}
            </h1>

            <p lang="en" className="nd-lead mt-6 max-w-none text-[19px] leading-[1.55]">{post.excerpt}</p>

            {t.englishNote ? (
              <p data-testid="text-post-english-note" className="mt-6 text-[13px] text-[color:var(--nd-ink-50)]">
                {t.englishNote}
              </p>
            ) : null}

            <hr className="nd-divider mt-10" />
          </header>
        </div>
      </section>

      <section className="pb-[clamp(64px,9vw,128px)] pt-4">
        <div className="nd-container">
          <article lang="en" data-testid="text-post-content" className={COLUMN + " prose-custom"}>
            <MarkdownContent content={post.content} />
          </article>
        </div>
      </section>

      <section data-testid="section-post-cta" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-card">
            <div className="nd-center py-4 md:py-8">
              <span className="nd-eyebrow">{t.cta.eyebrow}</span>
              <h2 className="nd-title">
                {t.cta.title}{" "}
                <span className="nd-soft">{t.cta.titleSoft}</span>
              </h2>
              <p className="nd-lead">
                {t.cta.body}
              </p>
              <div className="nd-actions mt-2 justify-center">
                <Link href="/blog" data-testid="button-post-more-articles" className="nd-btn nd-btn-ghost">
                  {t.cta.moreArticles}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/contact" data-testid="button-post-contact" className="nd-btn nd-btn-primary">
                  {t.cta.requestInfo}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
