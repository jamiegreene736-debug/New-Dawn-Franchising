import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Building2, Cpu, ShieldCheck, MapPin, Phone, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Simplified Chinese (zh) investor landing page.
//
// ⚠️  FIRST-PASS TRANSLATION — NEEDS NATIVE-SPEAKER REVIEW BEFORE PROMOTION.
// Solid working draft of the English value proposition; have a native Chinese
// speaker review before this page is featured in outreach/ads. Note: mainland
// China is not an E-2 treaty country — this page targets Taiwan and
// alternate-citizenship (e.g. Grenada) Chinese-speaking investors.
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
  title: "New Dawn Franchising | 面向 E-2 签证投资者的特许经营",
  description:
    "面向 E-2 签证投资者的多行业特许经营商。可从三种带来经常性收入的特许经营中选择——物业管理、电信（VoIP）或保险。您主导业务、掌控财务，我们的团队负责日常运营。FDD 可应要求提供。",
  canonical: `${SITE}/zh`,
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
    title: "物业管理",
    desc: "通过租赁管理费获得经常性收入。我们的团队负责租户、维修与收款，您负责监督业务。",
  },
  {
    icon: <Cpu className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "电信（VoIP）",
    desc: "面向企业的云电话服务，按月经常性计费。这是一个不断增长的领域，拥有长期商业客户。",
  },
  {
    icon: <ShieldCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "保险",
    desc: "经营一家保险代理机构，获得经常性的续保佣金。建立一个年复一年产生收入的保单组合。",
  },
];

const BENEFITS = [
  {
    title: "经常性收入模式",
    desc: "三种特许经营都以按月或续约收入为基础，而非一次性销售。",
  },
  {
    title: "我们的团队为您运营业务",
    desc: "您主导特许经营并掌控财务；我们的团队负责日常运营。",
  },
  {
    title: "受保护的经营区域",
    desc: "在划定的区域内经营，并获得我们的技术与经验支持。",
  },
  {
    title: "FDD 可应要求提供",
    desc: "当您准备好查阅时，可提供《特许经营披露文件》（FDD）。",
  },
];

function useZhSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = SEO.title;
    document.documentElement.lang = "zh";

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

export default function ZhPage() {
  useZhSeo();

  return (
    <div data-testid="page-zh" lang="zh" className={TYPE.page}>
      {/* Hero */}
      <section data-testid="section-zh-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className={TYPE.eyebrow}>
              面向 E-2 签证投资者的特许经营
            </span>
            <h1 className={TYPE.display}>
              通过 E-2 签证在美国拥有一家特许经营企业
            </h1>
            <p className={TYPE.lead}>
              <span translate="no">New Dawn Franchising</span> 是一家面向 E-2 签证投资者的多行业特许经营商。
              可从三种带来经常性收入的特许经营中选择——物业管理、电信（VoIP）或保险。您主导业务、掌控财务，
              我们的团队负责日常运营。
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-zh-calendly"
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="nd-btn nd-btn-ghost"
              >
                预约通话
                <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" data-testid="button-zh-contact" className="nd-btn nd-btn-primary">
                索取资料
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className={TYPE.fine}>
              想用英文阅读？{" "}
              <Link href="/" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]" translate="no">
                查看 English 网站
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Verticals */}
      <section data-testid="section-zh-verticals" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              三种特许经营，一种经常性收入模式。
            </h2>
            <p className={TYPE.lead}>
              选择最符合您投资目标的行业。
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
                    索取资料
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section data-testid="section-zh-benefits" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              为什么选择 <span translate="no">New Dawn Franchising</span>？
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
      <section data-testid="section-zh-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className={TYPE.title}>
              聊聊您的 E-2 签证之路
            </h2>
            <p className={TYPE.lead}>
              告诉我们您的目标，我们会向您说明特许经营模式的运作方式。我们服务来自世界各地的投资者。
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-zh-cta-contact" className="nd-btn nd-btn-primary">
                索取资料
                <ArrowRight className="size-4" />
              </Link>
              <a href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                给我们发邮件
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
            本信息仅供一般参考和教育之用，并非出售特许经营的要约，也不构成法律、移民、税务或财务建议。
            特许经营仅通过《特许经营披露文件》（FDD）提供和出售。E-2 签证的资格和批准完全由美国政府决定，
            且从不保证。完整法律声明请参阅我们的{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]">
              条款与条件
            </Link>
            。
          </p>
        </div>
      </section>
    </div>
  );
}
