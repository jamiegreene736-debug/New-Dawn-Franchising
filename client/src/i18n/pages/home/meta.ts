import type { PageMetaSet } from "@/i18n";
import { PARTNER_HOME_DESCRIPTION, PARTNER_HOME_TITLE } from "@shared/partner-homepage";

// <title> and meta description per locale. The server's SEO shell reads these too.
const meta: PageMetaSet = {
  en: { title: PARTNER_HOME_TITLE, description: PARTNER_HOME_DESCRIPTION },
  es: {
    title: "Franquicia de administración de propiedades y planes E-2 | New Dawn Franchising",
    description:
      "Sea dueño y dirija una franquicia de administración de propiedades con apoyo operativo diario, espacio de oficina y depósito en garantía condicionado a la visa. Conozca el negocio y las condiciones del reembolso total.",
  },
  fr: {
    title: "Franchise de gestion immobilière et projets E-2 | New Dawn Franchising",
    description:
      "Possédez et dirigez une franchise de gestion immobilière avec un soutien opérationnel au quotidien, des bureaux et un séquestre conditionné au visa. Découvrez l’entreprise et les conditions du remboursement intégral.",
  },
  zh: {
    title: "物业管理特许经营与 E-2 规划 | New Dawn Franchising",
    description:
      "拥有并主导一家物业管理特许经营企业，享有日常运营支持、办公空间以及以签证结果为条件的资金托管。了解这项业务和全额退款条款。",
  },
  ja: {
    title: "不動産管理フランチャイズとE-2ビザのご計画 | New Dawn Franchising",
    description:
      "日々の運営サポート、オフィススペース、ビザ承認を条件とするエスクローを備えた不動産管理フランチャイズを所有し、指揮できます。事業内容と全額返金の条件をご確認ください。",
  },
  ko: {
    title: "부동산 관리 프랜차이즈와 E-2 계획 | New Dawn Franchising",
    description:
      "일상 운영 지원, 사무 공간, 비자 조건부 에스크로를 갖춘 부동산 관리 프랜차이즈를 소유하고 이끌 수 있습니다. 사업 내용과 전액 환불 조건을 확인하십시오.",
  },
  tr: {
    title: "Mülk Yönetimi Franchise'ı ve E-2 Planları | New Dawn Franchising",
    description:
      "Günlük operasyon desteği, ofis alanı ve vizeye bağlı emanet hesabıyla bir mülk yönetimi franchise'ına sahip olun ve onu yönetin. İşletmeyi ve tam iade koşullarını keşfedin.",
  },
};

export default meta;
