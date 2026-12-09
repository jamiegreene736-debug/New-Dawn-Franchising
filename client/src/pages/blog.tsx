import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BlogPost } from "@shared/schema";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function BlogPage() {
  const { data: posts, isLoading } = useQuery<BlogPost[]>({
    queryKey: ["/api/posts"],
  });

  return (
    <div data-testid="page-blog" className="min-h-screen">
      <section data-testid="section-blog-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">Insights</span>
            <h1 data-testid="blog-title" className="nd-display">
              Insights and resources.{" "}
              <span className="nd-soft">Read before you decide.</span>
            </h1>
            <p data-testid="blog-subtitle" className="nd-lead">
              Articles on property management franchising, E-2 visa investment, and real estate in Texas.
            </p>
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
                    <h2 className="mt-3 text-[24px]">{post.title}</h2>
                    <p className="nd-body mt-3 line-clamp-3 flex-1">{post.excerpt}</p>
                    <div className="mt-6 flex items-center gap-1.5 text-[14px] font-medium text-[color:var(--nd-ink)]">
                      Read the article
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
                  Articles are on the way.{" "}
                  <span className="nd-soft">Check back soon.</span>
                </h2>
                <p className="nd-lead">
                  We're preparing articles about property management franchising and E-2 visa investment.
                </p>
                <div className="nd-actions mt-2 justify-center">
                  <Link href="/contact" data-testid="button-blog-cta" className="nd-btn nd-btn-primary">
                    Contact us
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
              <span className="nd-eyebrow">Next step</span>
              <h2 className="nd-title">
                Considering franchise ownership?{" "}
                <span className="nd-soft">Start with a conversation.</span>
              </h2>
              <p className="nd-lead">
                Learn how the property management franchise works and how owners direct it. Your attorney decides what is
                right for your visa application.
              </p>
              <div className="nd-actions mt-2 justify-center">
                <Link href="/request-fdd" data-testid="button-blog-request-fdd" className="nd-btn nd-btn-ghost">
                  Request the FDD
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/contact" data-testid="button-blog-bottom-cta" className="nd-btn nd-btn-primary">
                  Request information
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
