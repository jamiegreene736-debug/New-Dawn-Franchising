import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Building2, Cpu, ShieldCheck, MapPin, Phone, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Turkish (tr) investor landing page.
//
// ⚠️  FIRST-PASS TRANSLATION — NEEDS NATIVE-SPEAKER REVIEW BEFORE PROMOTION.
// Turkey is one of the largest and fastest-growing sources of E-2 visas, so this
// is a high-value locale — but have a native Turkish speaker review the copy
// (and especially the legal disclaimer) before featuring it in outreach/ads.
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
  title: "New Dawn Franchising | E-2 vizesi yatırımcıları için franchise",
  description:
    "E-2 vizesi yatırımcıları için çok sektörlü bir franchise veren. Yinelenen gelir sağlayan üç franchise arasından birini seçin: Mülk Yönetimi, Telekom (VoIP) veya Sigorta. İşi siz yönetir ve finansınızı kontrol edersiniz; günlük operasyonları ekiplerimiz yürütür. FDD talep üzerine sunulur.",
  canonical: `${SITE}/tr`,
};

// Type classes for this locale. The six locale pages (es, fr, zh, ja, ko, tr)
// share one JSX template — only the strings and this block differ, so keep the
// markup below in lockstep across all six. Latin-script pages use the theme
// helpers as they are; zh/ja/ko tune size, weight, tracking and leading here.
const TYPE = {
  page: "min-h-screen",
  // Sentence case: under lang="tr" CSS uppercasing dots every i, which would
  // turn the loanword "franchise" into "FRANCHİSE".
  eyebrow: "nd-eyebrow text-[12px] normal-case tracking-normal",
  display: "nd-display",
  title: "nd-title",
  itemTitle: "font-sans text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]",
  lead: "nd-lead",
  body: "nd-body",
  fine: "nd-fine",
};

const VERTICALS = [
  {
    icon: <Building2 className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Mülk Yönetimi",
    desc: "Kira yönetim ücretlerinden yinelenen gelir. Ekibimiz kiracıları, bakımı ve tahsilatı yönetirken siz işi denetlersiniz.",
  },
  {
    icon: <Cpu className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Telekom (VoIP)",
    desc: "İşletmeler için bulut tabanlı telefon hizmetleri; aylık yinelenen faturalandırma. Uzun vadeli ticari müşterilere sahip, büyüyen bir kategori.",
  },
  {
    icon: <ShieldCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Sigorta",
    desc: "Yinelenen yenileme komisyonları olan bir sigorta acentesi. Yıldan yıla gelir getiren bir poliçe portföyü oluşturun.",
  },
];

const BENEFITS = [
  {
    title: "Yinelenen gelir modeli",
    desc: "Üç franchise de tek seferlik satışlara değil, aylık veya yenileme gelirlerine dayanır.",
  },
  {
    title: "İşi ekiplerimiz yürütür",
    desc: "Franchise'ı siz yönetir ve finansınızı kontrol edersiniz; günlük operasyonlarla ekiplerimiz ilgilenir.",
  },
  {
    title: "Korumalı bölgeler",
    desc: "Teknolojimiz ve deneyimimizle desteklenen, tanımlı bir bölgede faaliyet gösterin.",
  },
  {
    title: "FDD talep üzerine sunulur",
    desc: "Franchise Açıklama Belgesi (FDD), incelemeye hazır olduğunuzda sunulur.",
  },
];

function useTrSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = SEO.title;
    document.documentElement.lang = "tr";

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

export default function TrPage() {
  useTrSeo();

  return (
    <div data-testid="page-tr" lang="tr" className={TYPE.page}>
      {/* Hero */}
      <section data-testid="section-tr-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className={TYPE.eyebrow}>
              E-2 vizesi yatırımcıları için franchise
            </span>
            <h1 className={TYPE.display}>
              E-2 vizesiyle ABD'de bir franchise sahibi olun
            </h1>
            <p className={TYPE.lead}>
              <span translate="no">New Dawn Franchising</span>, E-2 vizesi yatırımcıları için çok sektörlü
              bir franchise verendir. Yinelenen gelir sağlayan üç franchise arasından seçim yapın:
              Mülk Yönetimi, Telekom (VoIP) veya Sigorta. İşi siz yönetir ve finansınızı kontrol
              edersiniz; günlük operasyonları ekiplerimiz yürütür.
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-tr-calendly"
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="nd-btn nd-btn-ghost"
              >
                Görüşme planlayın
                <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" data-testid="button-tr-contact" className="nd-btn nd-btn-primary">
                Bilgi isteyin
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className={TYPE.fine}>
              İngilizce okumayı mı tercih edersiniz?{" "}
              <Link href="/" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]" translate="no">
                Siteyi English görüntüleyin
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Verticals */}
      <section data-testid="section-tr-verticals" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              Üç franchise.{" "}
              <span className="nd-soft">Tek bir yinelenen gelir modeli.</span>
            </h2>
            <p className={TYPE.lead}>
              Yatırım hedeflerinize en uygun sektörü seçin.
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
                    Bilgi isteyin
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section data-testid="section-tr-benefits" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              Neden <span translate="no">New Dawn Franchising</span>?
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
      <section data-testid="section-tr-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className={TYPE.title}>
              E-2 vizesi yolculuğunuzu konuşalım
            </h2>
            <p className={TYPE.lead}>
              Hedeflerinizi bizimle paylaşın, franchise modelinin nasıl işlediğini anlatalım. Dünyanın
              her yerinden yatırımcılara hizmet veriyoruz.
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-tr-cta-contact" className="nd-btn nd-btn-primary">
                Bilgi isteyin
                <ArrowRight className="size-4" />
              </Link>
              <a href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                Bize yazın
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
            Bu bilgiler yalnızca genel ve eğitim amaçlıdır; bir franchise satış teklifi değildir ve
            hukuki, göçmenlik, vergi veya mali danışmanlık niteliği taşımaz. Bir franchise yalnızca
            bir Franchise Açıklama Belgesi (FDD) aracılığıyla sunulur ve satılır. E-2 vizesi
            uygunluğu ve onayı yalnızca ABD hükümeti tarafından belirlenir ve asla garanti edilmez.
            Tüm yasal açıklamalar için{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]">
              Şartlar ve Koşullarımıza
            </Link>{" "}
            bakın.
          </p>
        </div>
      </section>
    </div>
  );
}
