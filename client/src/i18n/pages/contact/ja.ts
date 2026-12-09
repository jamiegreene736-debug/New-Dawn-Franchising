import type { ContactCopy } from ".";
import countryNames from "./countries/ja";

const ja: ContactCopy = {
  eyebrow: "お問い合わせ",
  title: "資料請求。",
  titleSoft: "必要なのはいくつかの情報だけです。",
  subtitle: "いくつかの情報をお知らせいただければ、概要資料と今後のステップをお送りします。",
  alsoSpanish: "スペイン語でも対応いたします。",

  success: {
    title: "受付完了 — お申し込みを承りました",
    body: (firstName: string) => `${firstName}様、ありがとうございます。担当者より追ってご連絡いたします。`,
  },

  form: {
    visitorTypeLabel: "お立場 *",
    selectOne: "選択してください…",
    fullNameLabel: "氏名 *",
    fullNamePlaceholder: "お名前",
    emailLabel: "メールアドレス *",
    phoneLabel: "電話番号（任意）",
    countryLabel: "居住国",
    selectCountry: "国を選択してください…",
    timelineLabel: "投資の予定時期",
    timelinePlaceholder: "例：3〜6か月",
    capitalLabel: "投資額の範囲",
    capitalPlaceholder: "例：$225k–$350k",
    messageLabel: "備考（任意）",
    messageLabelAttorney: "クライアントのために、どのようなお手伝いができますか？",
    messagePlaceholder: "フランチャイズに何を求めていらっしゃいますか？",
    messagePlaceholderAttorney: "クライアントの状況や、ご希望の連携方法についてお聞かせください…",
    submit: "送信する",
    submitting: "送信中…",
    note: "本フォームの送信は、フランチャイズに関する情報のご請求となります。法律または移民に関する助言ではありません。",
  },

  visitorTypes: {
    investor: "E-2ビザを検討中の投資家",
    attorney: "移民弁護士",
    broker: "顧客を紹介するブローカー／アドバイザー",
    other: "その他",
  },

  countryNames,

  toasts: {
    missingTitle: "未入力の項目があります",
    missingDescription: "お名前とメールアドレスをご入力ください。",
    successTitle: "お申し込みを受け付けました",
    successDescription: "近日中に概要資料をお送りし、ご連絡いたします。",
    errorTitle: "送信できませんでした",
    errorFallback: "エラーが発生しました",
    errorDescription: "もう一度お試しいただくか、メールで直接ご連絡ください。",
  },

  nextTitle: "今後の流れ",
  nextStepsAttorney: [
    "弁護士向けパートナーシップの概要をお送りします",
    "クライアントの国と予定時期を確認します",
    "短い初回のお電話の日程を調整します",
    "フランチャイズ開示書類（FDD）と必要書類をご提供します",
  ],
  nextStepsInvestor: [
    "概要資料と運営モデルをお送りします",
    "ご希望の時期とテリトリーを確認します",
    "短い初回のお電話の日程を調整します",
    "今後のステップと必要書類をご案内します",
  ],

  call: { title: "お電話でのお問い合わせ", before: "お電話は ", after: " までどうぞ" },
  email: { title: "メールをご希望の場合", before: "", after: " までお送りください" },
  office: { title: "オフィスへのご来訪" },
};

export default ja;
