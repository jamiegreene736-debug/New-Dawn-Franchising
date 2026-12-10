import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// en must match the "/marketing" entry in server/page-shells.ts.
const meta: PageMetaSet = {
  en: {
    title: "Franchise Marketing System | New Dawn Franchising",
    description:
      "New Dawn franchisees get access to a proprietary marketing academy — automating lead generation, email campaigns, social media, and property marketing from one dashboard.",
  },
  es: {
    title: "Sistema de marketing para franquicias | New Dawn Franchising",
    description:
      "Los franquiciados de New Dawn tienen acceso a una academia de marketing propia que automatiza la generación de prospectos, las campañas de correo electrónico, las redes sociales y el marketing inmobiliario desde un solo panel.",
  },
  fr: {
    title: "Système marketing de la franchise | New Dawn Franchising",
    description:
      "Les franchisés New Dawn ont accès à une académie marketing exclusive qui automatise la génération de prospects, les campagnes e-mail, les réseaux sociaux et le marketing immobilier depuis un seul tableau de bord.",
  },
  zh: {
    title: "特许经营营销系统 | New Dawn Franchising",
    description:
      "New Dawn 加盟商可使用专有的营销学院——在一个仪表板中自动完成潜在客户开发、电子邮件营销、社交媒体和房产营销。",
  },
  ja: {
    title: "フランチャイズ・マーケティングシステム | New Dawn Franchising",
    description:
      "New Dawnのフランチャイズオーナーは、独自のマーケティングアカデミーを利用できます。見込み客の獲得、メールキャンペーン、ソーシャルメディア、物件マーケティングを1つのダッシュボードから自動化します。",
  },
  ko: {
    title: "프랜차이즈 마케팅 시스템 | New Dawn Franchising",
    description:
      "New Dawn 가맹점주는 독자적인 마케팅 아카데미를 이용할 수 있습니다. 잠재 고객 발굴, 이메일 캠페인, 소셜 미디어, 부동산 마케팅을 하나의 대시보드에서 자동화합니다.",
  },
  tr: {
    title: "Franchise Pazarlama Sistemi | New Dawn Franchising",
    description:
      "New Dawn franchise sahipleri, şirkete özel bir pazarlama akademisine erişir; potansiyel müşteri bulma, e-posta kampanyaları, sosyal medya ve mülk pazarlamasını tek bir panelden otomatikleştirir.",
  },
};

export default meta;
