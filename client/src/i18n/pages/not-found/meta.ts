import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
const meta: PageMetaSet = {
  en: { title: "Page not found | New Dawn Franchising", description: "The page you are looking for could not be found." },
  es: { title: "Página no encontrada | New Dawn Franchising", description: "No se pudo encontrar la página que busca." },
  fr: { title: "Page introuvable | New Dawn Franchising", description: "La page que vous recherchez est introuvable." },
  zh: { title: "页面未找到 | New Dawn Franchising", description: "找不到您要查找的页面。" },
  ja: { title: "ページが見つかりません | New Dawn Franchising", description: "お探しのページは見つかりませんでした。" },
  ko: { title: "페이지를 찾을 수 없음 | New Dawn Franchising", description: "찾으시는 페이지를 찾을 수 없습니다." },
  tr: { title: "Sayfa bulunamadı | New Dawn Franchising", description: "Aradığınız sayfa bulunamadı." },
};

export default meta;
