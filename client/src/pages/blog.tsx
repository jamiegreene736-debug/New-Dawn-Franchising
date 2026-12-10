import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BlogPost } from "@shared/schema";
import { useCopy, useFormatDate, usePageMeta } from "@/i18n";
import { blogCopy } from "@/i18n/pages/blog";
import blogMeta from "@/i18n/pages/blog/meta";

// Posts come from the database in English, so their titles and excerpts carry lang="en";
// only the page chrome around them is translated.
export default function BlogPage() {
  const t = useCopy(blogCopy);
  const formatDate = useFormatDate();
  usePageMeta(blogMeta);
  const { data: posts, isLoading } = useQuery<BlogPost[]>({
    queryKey: ["/api/posts"],
  });

  return (
    <div data-testid="page-blog" className="min-h-screen">
      <section data-testid="section-blog-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.eyebrow}</span>
            <h1 data-testid="blog-title" className="nd-display">
              {t.title}{" "}
              <span className="nd-soft">{t.titleSoft}</span>
            </h1>
            <p data-testid="blog-subtitle" className="nd-lead">
              {t.subtitle}
            </p>
            {t.englishNote ? (
              <p data-testid="text-blog-english-note" className="text-[13px] text-[color:var(--nd-ink-50)]">
                {t.englishNote}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section data-testid="section-blog-list" className="nd-section pt-0">
        <div className="nd-container">
          {isLoading ? (
            <div className="nd-bento nd-bento-2 lg:grid-cols-3" aria-busy="true">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse border-0 p-7 shadow-none md:p-8">
                  <div className="h-3 w-1/3 rounded-full bg-[color:var(--nd-line)]" />
                  <div className="mt-5 h-5 w-4/5 rounded-full bg-[color:var(--nd-line)]" />
                  <div className="mt-5 h-3 w-full rounded-full bg-[color:var(--nd-line)]" />
                  <div className="mt-2 h-3 w-4/5 rounded-full bg-[color:var(--nd-line)]" />
                </Card>
              ))}
            </div>
          ) : posts && posts.length > 0 ? (
            <div className="nd-bento nd-bento-2 lg:grid-cols-3">
              {posts.map((post) => (
                <Link key={post.id} href={`/blog/${post.slug}`} className="group block h-full rounded-[20px]">
                  <Card
                    data-testid={`card-blog-${post.id}`}
                    className="flex h-full cursor-pointer flex-col border-0 p-7 shadow-none md:p-8"
                  >
                    {post.coverImageUrl ? (
                      <div className="mb-6 aspect-[16/10] overflow-hidden rounded-2xl bg-white">
                        <img
                          src={post.coverImageUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            const frame = e.currentTarget.parentElement;
                            if (frame) frame.style.display = "none";
                          }}
                        />
                      </div>
                    ) : null}
                    <time className="text-[13px] text-[color:var(--nd-ink-50)]">
                      {formatDate(post.publishedAt as unknown as string)}
                    </time>
                    <h2 lang="en" className="mt-3 text-[24px]">{post.title}</h2>
                    <p lang="en" className="nd-body mt-3 line-clamp-3 flex-1">{post.excerpt}</p>
                    <div className="mt-6 flex items-center gap-1.5 text-[14px] font-medium text-[color:var(--nd-ink)]">
                      {t.readArticle}
                      <ArrowRight
                        className="size-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="nd-card">
              <div className="nd-center py-6 md:py-10">
                <h2 className="nd-title">
                  {t.empty.title}{" "}
                  <span className="nd-soft">{t.empty.titleSoft}</span>
                </h2>
                <p className="nd-lead">
                  {t.empty.body}
                </p>
                <div className="nd-actions mt-2 justify-center">
                  <Link href="/contact" data-testid="button-blog-cta" className="nd-btn nd-btn-primary">
                    {t.empty.contact}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section data-testid="section-blog-cta" className="nd-section-alt">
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
                <Link href="/request-fdd" data-testid="button-blog-request-fdd" className="nd-btn nd-btn-ghost">
                  {t.cta.requestFdd}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/contact" data-testid="button-blog-bottom-cta" className="nd-btn nd-btn-primary">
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
