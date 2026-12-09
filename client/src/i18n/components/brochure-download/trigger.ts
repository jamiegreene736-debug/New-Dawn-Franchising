import { defineStaticCopy } from "@/i18n";

// The download button's label, bundled for every locale so the button renders at once
// with its page. The dialog's copy (en.ts, es.ts, …) loads on demand instead.
//
// pdfNote is shown next to the label outside English when the PDF that will open is not
// in the page's language. Brochures exist only in English, Spanish and Traditional
// Chinese (see lib/brochures.ts), keyed here by brochure language.
const en = {
  investor: "Download the brochure",
  partner: "Download the partner one-pager",
  pdfNote: {
    en: "(PDF in English)",
    es: "(PDF in Spanish)",
    "zh-TW": "(PDF in Traditional Chinese)",
  },
};

export type BrochureTriggerCopy = typeof en;

export const brochureTriggerCopy = defineStaticCopy<BrochureTriggerCopy>({
  en,
  es: {
    investor: "Descargar el folleto",
    partner: "Descargar el resumen para socios",
    pdfNote: {
      en: "(PDF en inglés)",
      es: "(PDF en español)",
      "zh-TW": "(PDF en chino tradicional)",
    },
  },
  fr: {
    investor: "Télécharger la brochure",
    partner: "Télécharger la fiche partenaire",
    pdfNote: {
      en: "(PDF en anglais)",
      es: "(PDF en espagnol)",
      "zh-TW": "(PDF en chinois traditionnel)",
    },
  },
  zh: {
    investor: "下载宣传册",
    partner: "下载合作伙伴简介",
    pdfNote: {
      en: "（英文版 PDF）",
      es: "（西班牙文版 PDF）",
      "zh-TW": "（繁体中文版 PDF）",
    },
  },
  ja: {
    investor: "パンフレットをダウンロード",
    partner: "パートナー向け概要資料をダウンロード",
    pdfNote: {
      en: "（英語版PDF）",
      es: "（スペイン語版PDF）",
      "zh-TW": "（繁体字中国語版PDF）",
    },
  },
  ko: {
    investor: "브로슈어 다운로드",
    partner: "파트너 소개서 다운로드",
    pdfNote: {
      en: "(영문 PDF)",
      es: "(스페인어 PDF)",
      "zh-TW": "(중국어 번체 PDF)",
    },
  },
  tr: {
    investor: "Broşürü indirin",
    partner: "Partner tanıtım sayfasını indirin",
    pdfNote: {
      en: "(İngilizce PDF)",
      es: "(İspanyolca PDF)",
      "zh-TW": "(Geleneksel Çince PDF)",
    },
  },
});
