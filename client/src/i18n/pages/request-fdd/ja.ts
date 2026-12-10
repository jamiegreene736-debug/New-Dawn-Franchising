import type { RequestFddCopy } from ".";
import countryNames from "../contact/countries/ja";

const ja: RequestFddCopy = {
  partnerBanner: {
    before: "クライアントのために選択肢をご検討中ですか？",
    link: "まずは専門家向けレビューガイドをご覧ください",
    after: "。",
  },

  eyebrow: "フランチャイズ開示書類",
  title: "フランチャイズ開示書類をご請求ください。",
  titleSoft: "ご自身のアドバイザーとともにご確認ください。",
  subtitle: "当社の Item 19（財務実績の表示）を含む FDD の全文をご確認いただけます。",

  success: {
    title: "ありがとうございます。FDD をお送りし、追ってご連絡いたします。",
    body: "お待ちいただく間に、投資家向けパンフレットをダウンロードして、事業機会の概要をご覧ください。",
    brochureLabel: "投資家向けパンフレットをダウンロード",
  },

  form: {
    fullNameLabel: "氏名 *",
    fullNamePlaceholder: "お名前",
    emailLabel: "メールアドレス *",
    phoneLabel: "電話番号（任意）",
    countryLabel: "国籍 *",
    selectCountry: "国を選択してください…",
    submit: "FDDを請求する",
    submitting: "送信中…",
    note: "本フォームの送信は、フランチャイズに関する情報のご請求です。法律または移民に関する助言ではありません。",
  },

  countryNames,

  errors: {
    fullName: "氏名をご入力ください。",
    emailRequired: "メールアドレスをご入力ください。",
    emailInvalid: "有効なメールアドレスをご入力ください。",
    country: "国籍を選択してください。",
  },

  toasts: {
    checkTitle: "入力内容をご確認ください",
    checkDescription: "いくつかの項目にご確認が必要です。",
    errorTitle: "送信できませんでした",
    errorFallback: "エラーが発生しました",
    errorDescription: "もう一度お試しいただくか、メールで直接ご連絡ください。",
  },

  intro: {
    title: "FDDとは？",
    body: "フランチャイズ開示書類（FDD）は、米国連邦取引委員会（FTC）のフランチャイズ規則に基づきフランチャイザーが提供する正式な開示書類です。投資額、各種費用、義務、お客様と New Dawn Franchising との関係、そして当社の Item 19（財務実績の表示）が記載されています。ご自身のアドバイザーとともに事業機会を評価するために必要な詳細情報です。",
  },

  nextTitle: "今後の流れ",
  nextSteps: [
    "FDD とフランチャイズの概要資料をお送りします",
    "国籍（条約締約国）と投資の予定時期を確認します",
    "ご質問にお答えする短い初回のお電話の日程を調整します",
  ],

  call: { title: "お電話をご希望の場合", before: "お電話は ", after: " までどうぞ" },
  office: { title: "オフィス" },

  disclaimer: {
    title: "重要な免責事項",
    body: "本ページは情報提供のみを目的としており、フランチャイズの販売の申し出、または購入の申し込みの勧誘ではありません。フランチャイズは、FTC のフランチャイズ規則および適用される州法に準拠したフランチャイズ開示書類を通じてのみ、かつ New Dawn Franchising が登録済み、免除、またはその他の形で認可されている州においてのみ提供されます。New Dawn Franchising は法律または移民に関する助言を提供せず、E-2ビザの承認やいかなる財務上の成果も保証しません。投資をご検討の方は、独立した法律・移民・財務のアドバイザーにご相談ください。",
  },
};

export default ja;
