import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// server/page-shells.ts has no /terms entry, so English is written from the page heading.
const meta: PageMetaSet = {
  en: {
    title: "Terms & Conditions | New Dawn Franchising",
    description:
      "The terms and conditions for using the New Dawn Franchising website, including that it is not a franchise offer or legal advice, intellectual property, limitation of liability and governing law.",
  },
  es: {
    title: "Términos y Condiciones | New Dawn Franchising",
    description:
      "Los términos y condiciones de uso del sitio web de New Dawn Franchising, que incluyen que el sitio no es una oferta de franquicia ni asesoría legal, la propiedad intelectual, la limitación de responsabilidad y la ley aplicable.",
  },
  fr: {
    title: "Conditions générales | New Dawn Franchising",
    description:
      "Les conditions générales d’utilisation du site de New Dawn Franchising : le site ne constitue ni une offre de franchise ni un conseil juridique, propriété intellectuelle, limitation de responsabilité et droit applicable.",
  },
  zh: {
    title: "条款与条件 | New Dawn Franchising",
    description: "使用 New Dawn Franchising 网站的条款与条件，包括本网站不构成特许经营要约或法律建议、知识产权、责任限制及适用法律。",
  },
  ja: {
    title: "利用規約 | New Dawn Franchising",
    description:
      "New Dawn Franchising ウェブサイトの利用規約。本サイトがフランチャイズの申し出や法的助言ではないこと、知的財産、責任の制限、準拠法などを定めています。",
  },
  ko: {
    title: "이용약관 | New Dawn Franchising",
    description:
      "New Dawn Franchising 웹사이트 이용약관. 본 사이트가 프랜차이즈 제안이나 법률 자문이 아니라는 점, 지식재산권, 책임의 제한 및 준거법 등을 규정합니다.",
  },
  tr: {
    title: "Şartlar ve Koşullar | New Dawn Franchising",
    description:
      "New Dawn Franchising web sitesinin kullanım şartları ve koşulları: sitenin bir franchise teklifi veya hukuki danışmanlık olmadığı, fikri mülkiyet, sorumluluğun sınırlandırılması ve uygulanacak hukuk.",
  },
};

export default meta;
