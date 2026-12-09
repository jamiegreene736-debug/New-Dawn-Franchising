import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// en is the title and description the page has always set on mount (it previously did so in its own effect).
const meta: PageMetaSet = {
  en: {
    title:
      "New Dawn Franchising | Insurance Franchise for E-2 Visa Investors — Recurring Commission Revenue | El Paso, TX",
    description:
      "E-2 visa insurance franchise. Own and direct a recurring-revenue insurance agency — you manage the bank account and make the payments — while New Dawn's licensed team implements the day-to-day operations under your direction. Investment from $225,000. FDD available upon request.",
  },
  es: {
    title:
      "New Dawn Franchising | Franquicia de seguros para inversionistas de la visa E-2 — Ingresos recurrentes por comisiones | El Paso, TX",
    description:
      "Franquicia de seguros para la visa E-2. Sea dueño y dirija una agencia de seguros con ingresos recurrentes —usted administra la cuenta bancaria y realiza los pagos— mientras el equipo con licencia de New Dawn implementa las operaciones diarias bajo su dirección. Inversión desde $225,000. FDD disponible a solicitud.",
  },
  fr: {
    title:
      "New Dawn Franchising | Franchise d’assurance pour les investisseurs du visa E-2 — Revenus de commissions récurrents | El Paso, TX",
    description:
      "Franchise d’assurance pour le visa E-2. Possédez et dirigez une agence d’assurance à revenus récurrents — vous gérez le compte bancaire et effectuez les paiements — tandis que l’équipe agréée de New Dawn met en œuvre les opérations quotidiennes sous votre direction. Investissement à partir de $225,000. FDD disponible sur demande.",
  },
  zh: {
    title: "New Dawn Franchising | 面向 E-2 签证投资者的保险特许经营 — 经常性佣金收入 | El Paso, TX",
    description:
      "E-2 签证保险特许经营。拥有并主导一家带来经常性收入的保险代理机构——由您管理银行账户并执行付款——同时由 New Dawn 的持牌团队在您的指导下执行日常运营。投资 $225,000 起。FDD 可应要求提供。",
  },
  ja: {
    title: "New Dawn Franchising | E-2ビザ投資家向け保険フランチャイズ — 継続的な手数料収入 | El Paso, TX",
    description:
      "E-2ビザ向けの保険フランチャイズ。継続収益型の保険代理店を所有・指揮し、銀行口座の管理と支払いはオーナーが行い、日常業務は New Dawn の有資格チームがオーナーの指揮のもとで実行します。投資額は $225,000から。FDDはご要望に応じてご提供します。",
  },
  ko: {
    title: "New Dawn Franchising | E-2 비자 투자자를 위한 보험 프랜차이즈 — 반복적인 수수료 수익 | El Paso, TX",
    description:
      "E-2 비자 보험 프랜차이즈. 반복 수익을 창출하는 보험 대리점을 소유하고 이끄십시오. 은행 계좌 관리와 대금 지급은 귀하가 맡고, 일상 운영은 New Dawn의 면허 보유 팀이 귀하의 지시에 따라 실행합니다. 투자금 $225,000부터. FDD는 요청 시 제공됩니다.",
  },
  tr: {
    title:
      "New Dawn Franchising | E-2 Vizesi Yatırımcıları için Sigorta Franchise'ı — Yinelenen Komisyon Geliri | El Paso, TX",
    description:
      "E-2 vizesi sigorta franchise'ı. Yinelenen gelir sağlayan bir sigorta acentesinin sahibi ve yöneticisi olun; banka hesabını siz yönetir, ödemeleri siz yaparsınız. New Dawn'ın lisanslı ekibi ise günlük operasyonları sizin yönetiminiz altında yürütür. Yatırım $225,000'dan başlar. FDD talep üzerine sunulur.",
  },
};

export default meta;
