import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Building2, Cpu, ShieldCheck, MapPin, Phone, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Korean (ko) investor landing page.
//
// ⚠️  FIRST-PASS TRANSLATION — NEEDS NATIVE-SPEAKER REVIEW BEFORE PROMOTION.
// South Korea is a perennial top-3 E-2 country, so this is a high-value locale —
// but have a native Korean speaker review the copy (and especially the legal
// disclaimer) before featuring it in outreach/ads.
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
  title: "New Dawn Franchising | E-2 비자 투자자를 위한 프랜차이즈",
  description:
    "E-2 비자 투자자를 위한 다업종 프랜차이즈 본사. 반복 수익형 세 가지 프랜차이즈(부동산 관리, 통신(VoIP), 보험) 중에서 선택하세요. 귀하가 사업을 이끌고 재무를 관리하며, 저희 팀이 일상 운영을 담당합니다. FDD는 요청 시 제공됩니다.",
  canonical: `${SITE}/ko`,
};

// Type classes for this locale. The six locale pages (es, fr, zh, ja, ko, tr)
// share one JSX template — only the strings and this block differ, so keep the
// markup below in lockstep across all six. CJK tuning: headings a touch smaller,
// regular weight, normal tracking and looser leading (the `!` utilities are
// needed to beat the theme's unlayered h1/h2 rule); no uppercase or tracked
// eyebrow; body leading >= 1.75; no manual line breaks in headings.
const TYPE = {
  page: "min-h-screen break-keep tracking-normal",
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
    title: "부동산 관리",
    desc: "임대 관리 수수료를 통한 반복 수익. 저희 팀이 임차인, 유지보수, 수금을 담당하고 귀하는 사업을 감독합니다.",
  },
  {
    icon: <Cpu className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "통신(VoIP)",
    desc: "기업용 클라우드 전화 서비스. 매월 반복 청구되며, 장기 비즈니스 고객을 보유한 성장 분야입니다.",
  },
  {
    icon: <ShieldCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "보험",
    desc: "반복적인 갱신 수수료를 받는 보험 대리점. 해마다 수익을 창출하는 보험 포트폴리오를 구축하세요.",
  },
];

const BENEFITS = [
  {
    title: "반복 수익 모델",
    desc: "세 가지 프랜차이즈 모두 일회성 판매가 아닌 월간 또는 갱신 수익을 기반으로 합니다.",
  },
  {
    title: "저희 팀이 사업을 운영합니다",
    desc: "귀하가 프랜차이즈를 이끌고 재무를 관리하며, 저희 팀이 일상 운영을 담당합니다.",
  },
  {
    title: "보호된 지역",
    desc: "저희의 기술과 경험을 바탕으로 지정된 지역에서 사업을 운영합니다.",
  },
  {
    title: "FDD 요청 시 제공",
    desc: "프랜차이즈 공개 문서(FDD)는 검토할 준비가 되면 제공해 드립니다.",
  },
];

function useKoSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = SEO.title;
    document.documentElement.lang = "ko";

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

export default function KoPage() {
  useKoSeo();

  return (
    <div data-testid="page-ko" lang="ko" className={TYPE.page}>
      {/* Hero */}
      <section data-testid="section-ko-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className={TYPE.eyebrow}>
              E-2 비자 투자자를 위한 프랜차이즈
            </span>
            <h1 className={TYPE.display}>
              E-2 비자로 미국에서 프랜차이즈를 소유하세요
            </h1>
            <p className={TYPE.lead}>
              <span translate="no">New Dawn Franchising</span> 은 E-2 비자 투자자를 위한 다업종 프랜차이즈 본사입니다.
              반복 수익형 세 가지 프랜차이즈(부동산 관리, 통신(VoIP), 보험) 중에서 선택할 수 있습니다.
              귀하가 사업을 이끌고 재무를 관리하며, 저희 팀이 일상 운영을 담당합니다.
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-ko-calendly"
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="nd-btn nd-btn-ghost"
              >
                상담 예약
                <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" data-testid="button-ko-contact" className="nd-btn nd-btn-primary">
                자료 요청
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className={TYPE.fine}>
              영어로 보시겠어요?{" "}
              <Link href="/" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]" translate="no">
                English 사이트 보기
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Verticals */}
      <section data-testid="section-ko-verticals" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              세 가지 프랜차이즈, 하나의 반복 수익 모델.
            </h2>
            <p className={TYPE.lead}>
              투자 목표에 가장 적합한 분야를 선택하세요.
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
                    자료 요청
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section data-testid="section-ko-benefits" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              왜 <span translate="no">New Dawn Franchising</span> 인가요?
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
      <section data-testid="section-ko-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className={TYPE.title}>
              귀하의 E-2 비자 여정에 대해 이야기해 보세요
            </h2>
            <p className={TYPE.lead}>
              목표를 알려주시면 프랜차이즈 모델의 작동 방식을 설명해 드립니다. 저희는 전 세계 투자자를 지원합니다.
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-ko-cta-contact" className="nd-btn nd-btn-primary">
                자료 요청
                <ArrowRight className="size-4" />
              </Link>
              <a href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                이메일 보내기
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
            본 정보는 일반적이고 교육적인 목적으로만 제공되며, 프랜차이즈 판매 제안이 아니며 법률·이민·세무·재무 자문도 아닙니다.
            프랜차이즈는 프랜차이즈 공개 문서(FDD)를 통해서만 제공 및 판매됩니다. E-2 비자의 자격과 승인은 오직 미국 정부가 결정하며 결코 보장되지 않습니다.
            전체 법적 고지는 당사의{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]">
              이용약관
            </Link>
            을 참조하십시오.
          </p>
        </div>
      </section>
    </div>
  );
}
