import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Building2, Cpu, ShieldCheck, MapPin, Phone, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Japanese (ja) investor landing page.
//
// ⚠️  FIRST-PASS TRANSLATION — NEEDS NATIVE-SPEAKER REVIEW BEFORE PROMOTION.
// Japan is consistently a top source of E-2 visas, so this is a high-value
// locale — but have a native Japanese speaker review the copy (and especially
// the legal disclaimer) before featuring it in outreach/ads.
// ─────────────────────────────────────────────────────────────────────────────

const SITE = "https://www.newdawnfranchising.com";
const CALENDLY = "https://calendly.com/dylan-newdawnfranchising";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const SEO = {
  title: "New Dawn Franchising | E-2ビザ投資家向けフランチャイズ",
  description:
    "E-2ビザ投資家向けのマルチ業種フランチャイザー。継続収益型の3つのフランチャイズ（不動産管理、テレコム（VoIP）、保険）からお選びいただけます。あなたが事業を統括し財務を管理し、当社のチームが日常業務を担当します。FDDはご要望に応じてご提供します。",
  canonical: `${SITE}/ja`,
};

// Type classes for this locale. The six locale pages (es, fr, zh, ja, ko, tr)
// share one JSX template — only the strings and this block differ, so keep the
// markup below in lockstep across all six. CJK tuning: headings a touch smaller,
// regular weight, normal tracking and looser leading (the `!` utilities are
// needed to beat the theme's unlayered h1/h2 rule); no uppercase or tracked
// eyebrow; body leading >= 1.75; no manual line breaks in headings.
const TYPE = {
  page: "min-h-screen tracking-normal",
  eyebrow: "nd-eyebrow text-[12px] normal-case tracking-normal",
  display: "nd-display text-[clamp(32px,4.8vw,56px)] leading-[1.28]! font-normal! tracking-normal!",
  title: "nd-title text-[clamp(25px,3vw,36px)] leading-[1.32]! font-normal! tracking-normal!",
  itemTitle: "font-sans text-[17px] font-medium leading-[1.5] tracking-normal text-[color:var(--nd-ink)]",
  lead: "nd-lead leading-[1.85] tracking-normal",
  body: "nd-body leading-[1.8]",
  fine: "nd-fine leading-[1.75]",
};

const VERTICALS = [
  {
    icon: <Building2 className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "不動産管理",
    desc: "賃貸管理手数料による継続的な収益。当社のチームが入居者対応、メンテナンス、集金を行い、あなたは事業を監督します。",
  },
  {
    icon: <Cpu className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "テレコム（VoIP）",
    desc: "企業向けのクラウド電話サービス。毎月の継続課金。長期的な法人顧客を抱える成長分野です。",
  },
  {
    icon: <ShieldCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "保険",
    desc: "継続的な更新手数料が得られる保険代理店。年々収益を生む保険ポートフォリオを構築します。",
  },
];

const BENEFITS = [
  {
    title: "継続収益モデル",
    desc: "3つのフランチャイズはいずれも、単発の販売ではなく月額または更新による収益に基づいています。",
  },
  {
    title: "当社のチームが事業を運営",
    desc: "あなたがフランチャイズを統括し財務を管理し、当社のチームが日常業務を担当します。",
  },
  {
    title: "保護されたテリトリー",
    desc: "当社の技術と経験に支えられ、定められたテリトリーで事業を運営します。",
  },
  {
    title: "FDDはご要望に応じて提供",
    desc: "フランチャイズ開示書類（FDD）は、ご確認の準備が整い次第ご提供します。",
  },
];

function useJaSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = SEO.title;
    document.documentElement.lang = "ja";

    const created: HTMLElement[] = [];

    const setMeta = (selector: string, attr: string, key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
        created.push(el);
      }
      el.setAttribute("content", content);
    };
    setMeta('meta[name="description"]', "name", "description", SEO.description);

    const addLink = (rel: string, href: string, hreflang?: string) => {
      const link = document.createElement("link");
      link.setAttribute("rel", rel);
      link.setAttribute("href", href);
      if (hreflang) link.setAttribute("hreflang", hreflang);
      document.head.appendChild(link);
      created.push(link);
    };
    addLink("canonical", SEO.canonical);
    addLink("alternate", `${SITE}/`, "en");
    addLink("alternate", `${SITE}/es`, "es");
    addLink("alternate", `${SITE}/fr`, "fr");
    addLink("alternate", `${SITE}/zh`, "zh");
    addLink("alternate", `${SITE}/ja`, "ja");
    addLink("alternate", `${SITE}/ko`, "ko");
    addLink("alternate", `${SITE}/tr`, "tr");
    addLink("alternate", `${SITE}/`, "x-default");

    return () => {
      document.title = prevTitle;
      document.documentElement.lang = prevLang;
      created.forEach((el) => el.remove());
    };
  }, []);
}

export default function JaPage() {
  useJaSeo();

  return (
    <div data-testid="page-ja" lang="ja" className={TYPE.page}>
      {/* Hero */}
      <section data-testid="section-ja-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className={TYPE.eyebrow}>
              E-2ビザ投資家向けフランチャイズ
            </span>
            <h1 className={TYPE.display}>
              E-2ビザで米国のフランチャイズを所有する
            </h1>
            <p className={TYPE.lead}>
              <span translate="no">New Dawn Franchising</span> は、E-2ビザ投資家向けのマルチ業種フランチャイザーです。
              継続収益型の3つのフランチャイズ（不動産管理、テレコム（VoIP）、保険）からお選びいただけます。
              あなたが事業を統括し財務を管理し、当社のチームが日常業務を担当します。
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-ja-calendly"
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="nd-btn nd-btn-ghost"
              >
                通話を予約する
                <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" data-testid="button-ja-contact" className="nd-btn nd-btn-primary">
                資料を請求する
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className={TYPE.fine}>
              英語で読みますか？{" "}
              <Link href="/" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]" translate="no">
                English サイトを見る
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Verticals */}
      <section data-testid="section-ja-verticals" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              3つのフランチャイズ。1つの継続収益モデル。
            </h2>
            <p className={TYPE.lead}>
              投資目標に最も合った分野をお選びください。
            </p>
          </div>
          <div className="nd-bento nd-bento-3 mt-12">
            {VERTICALS.map((v) => (
              <article key={v.title} className="nd-card flex flex-col">
                {v.icon}
                <h3 className={cn(TYPE.itemTitle, "mt-6")}>{v.title}</h3>
                <p className={cn(TYPE.body, "mt-2")}>{v.desc}</p>
                <div className="mt-auto pt-6">
                  <Link href="/contact" className="nd-btn nd-btn-ghost justify-start whitespace-normal text-left leading-snug">
                    資料を請求する
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section data-testid="section-ja-benefits" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              なぜ <span translate="no">New Dawn Franchising</span> なのか？
            </h2>
          </div>
          <ul className="nd-check-list mx-auto mt-12 max-w-4xl gap-x-14 gap-y-6 md:grid-cols-2">
            {BENEFITS.map((b) => (
              <li key={b.title} className="border-b border-[color:var(--nd-line)] pb-6">
                <h3 className={TYPE.itemTitle}>{b.title}</h3>
                <p className={cn(TYPE.body, "mt-1.5")}>{b.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section data-testid="section-ja-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className={TYPE.title}>
              あなたのE-2ビザへの道についてお話ししましょう
            </h2>
            <p className={TYPE.lead}>
              あなたの目標をお聞かせください。フランチャイズモデルの仕組みをご説明します。当社は世界中の投資家をサポートしています。
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-ja-cta-contact" className="nd-btn nd-btn-primary">
                資料を請求する
                <ArrowRight className="size-4" />
              </Link>
              <a href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                メールでお問い合わせ
              </a>
            </div>
            <a
              href={COMPANY.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nd-fine mt-2 inline-flex items-center gap-1.5 hover:text-[color:var(--nd-ink)]"
            >
              <MapPin className="size-3.5 shrink-0" />
              {COMPANY.addressFull}
            </a>
          </div>

          <hr className="nd-divider mt-12" />
          <p className={cn(TYPE.fine, "mt-6 max-w-3xl")}>
            本情報は一般的かつ教育的な目的のみのものであり、フランチャイズの販売の申し出ではなく、法律・移民・税務・財務に関する助言でもありません。
            フランチャイズはフランチャイズ開示書類（FDD）を通じてのみ提供・販売されます。E-2ビザの適格性と承認は米国政府のみが決定し、保証されることは決してありません。
            完全な法的免責事項は当社の{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]">
              利用規約
            </Link>
            をご覧ください。
          </p>
        </div>
      </section>
    </div>
  );
}
