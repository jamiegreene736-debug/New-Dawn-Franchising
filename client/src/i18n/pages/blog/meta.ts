import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// English matches server/page-shells.ts "/blog".
const meta: PageMetaSet = {
  en: {
    title: "Blog | Property Management & E-2 Visa Insights | New Dawn Franchising",
    description:
      "Insights on property management franchising, the E-2 Treaty Investor Visa, Texas real estate, and franchise investment for international investors.",
  },
  es: {
    title: "Blog | Administración de propiedades y visa E-2 | New Dawn Franchising",
    description:
      "Artículos sobre franquicias de administración de propiedades, la visa de inversionista por tratado E-2, bienes raíces en Texas e inversión en franquicias para inversionistas internacionales. Artículos publicados en inglés.",
  },
  fr: {
    title: "Blog | Gestion immobilière et visa E-2 | New Dawn Franchising",
    description:
      "Analyses sur la franchise de gestion immobilière, le visa d’investisseur par traité E-2, l’immobilier au Texas et l’investissement en franchise pour les investisseurs internationaux. Articles publiés en anglais.",
  },
  zh: {
    title: "博客 | 物业管理与 E-2 签证洞察 | New Dawn Franchising",
    description: "面向国际投资者的物业管理特许经营、E-2 条约投资者签证、德克萨斯州房地产及特许经营投资洞察。文章以英文发布。",
  },
  ja: {
    title: "ブログ | 不動産管理とE-2ビザのインサイト | New Dawn Franchising",
    description:
      "海外投資家向けに、不動産管理フランチャイズ、E-2条約投資家ビザ、テキサス州の不動産、フランチャイズ投資に関するインサイトをお届けします。記事は英語で掲載しています。",
  },
  ko: {
    title: "블로그 | 부동산 관리 및 E-2 비자 인사이트 | New Dawn Franchising",
    description:
      "해외 투자자를 위한 부동산 관리 프랜차이즈, E-2 조약 투자자 비자, 텍사스 부동산 및 프랜차이즈 투자에 관한 인사이트. 기사는 영어로 게재됩니다.",
  },
  tr: {
    title: "Blog | Mülk Yönetimi ve E-2 Vizesi Analizleri | New Dawn Franchising",
    description:
      "Uluslararası yatırımcılar için mülk yönetimi franchise'ı, E-2 Anlaşmalı Yatırımcı Vizesi, Teksas emlak piyasası ve franchise yatırımı üzerine analizler. Makaleler İngilizce yayımlanır.",
  },
};

export default meta;
