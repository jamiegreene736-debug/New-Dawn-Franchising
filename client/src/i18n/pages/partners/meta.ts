import type { PageMetaSet } from "@/i18n";
import { BROKER_PAGE_DESCRIPTION, BROKER_PAGE_TITLE } from "@shared/partner-homepage";

// <title> and meta description per locale. The server's SEO shell reads these too.
const meta: PageMetaSet = {
  en: { title: BROKER_PAGE_TITLE, description: BROKER_PAGE_DESCRIPTION },
  es: {
    title: "Para corredores | New Dawn Franchising",
    description:
      "Refiera a la franquicia de administración de propiedades de New Dawn a los clientes que necesitan un negocio E-2. Vea cómo funciona una referencia y solicite las condiciones de referencia por escrito.",
  },
  fr: {
    title: "Pour les courtiers | New Dawn Franchising",
    description:
      "Recommandez à la franchise de gestion immobilière de New Dawn les clients qui ont besoin d’une entreprise E-2. Découvrez le fonctionnement d’une recommandation et demandez les conditions de recommandation écrites.",
  },
  zh: {
    title: "致经纪人 | New Dawn Franchising",
    description:
      "向 New Dawn 的物业管理特许经营推荐需要 E-2 企业的客户。了解推荐流程，并索取书面推荐条款。",
  },
  ja: {
    title: "ブローカーの方へ | New Dawn Franchising",
    description:
      "E-2ビザのための事業を必要とする顧客を、New Dawn の不動産管理フランチャイズにご紹介ください。紹介の仕組みをご確認のうえ、書面の紹介条件をご請求ください。",
  },
  ko: {
    title: "브로커를 위한 안내 | New Dawn Franchising",
    description:
      "E-2 사업체가 필요한 고객을 New Dawn의 부동산 관리 프랜차이즈에 소개해 주십시오. 소개 절차를 확인하고 서면 소개 조건을 요청하십시오.",
  },
  tr: {
    title: "Brokerlar İçin | New Dawn Franchising",
    description:
      "E-2 işletmesine ihtiyaç duyan müşterileri New Dawn'ın mülk yönetimi franchise'ına yönlendirin. Yönlendirmenin nasıl işlediğini görün ve yazılı yönlendirme koşullarını isteyin.",
  },
};

export default meta;
