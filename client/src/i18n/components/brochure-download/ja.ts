import type { BrochureDownloadCopy } from ".";

const ja: BrochureDownloadCopy = {
  kinds: {
    investor: {
      title: "投資家向けパンフレットをダウンロード",
      description:
        "New DawnのE-2フランチャイズ事業機会の概要です。パンフレットは概要であり、申し出ではありません。フランチャイズはフランチャイズ開示書類（FDD）を通じてのみ提供されます。",
    },
    partner: {
      title: "パートナー向け概要資料をダウンロード",
      description:
        "適格なE-2投資家をご紹介いただくブローカー、弁護士、アドバイザーの皆様向けに、New Dawnの紹介パートナープログラムの概要をまとめた資料です。",
    },
  },

  nameLabel: "お名前（任意）",
  namePlaceholder: "お名前",
  emailLabel: "メールアドレス *",
  emailPlaceholder: "name@example.com",
  emailInvalid: "有効なメールアドレスを入力してください。",
  countryLabel: "国（任意）",
  countryPlaceholder: "国を選択…",
  countries: {
    Mexico: "メキシコ",
    Canada: "カナダ",
    Colombia: "コロンビア",
    Argentina: "アルゼンチン",
    Brazil: "ブラジル",
    Chile: "チリ",
    Peru: "ペルー",
    Venezuela: "ベネズエラ",
    Spain: "スペイン",
    Germany: "ドイツ",
    France: "フランス",
    "United Kingdom": "イギリス",
    Italy: "イタリア",
    Portugal: "ポルトガル",
    Netherlands: "オランダ",
    Belgium: "ベルギー",
    Turkey: "トルコ",
    "South Korea": "韓国",
    Japan: "日本",
    China: "中国",
    India: "インド",
    Pakistan: "パキスタン",
    Australia: "オーストラリア",
    "New Zealand": "ニュージーランド",
    "South Africa": "南アフリカ",
    Nigeria: "ナイジェリア",
    Kenya: "ケニア",
    UAE: "アラブ首長国連邦",
    "Saudi Arabia": "サウジアラビア",
    Israel: "イスラエル",
    Other: "その他",
  },
  companyLabel: "会社名／仲介会社（任意）",
  companyPlaceholder: "貴社名",
  languageLabel: "言語",
  languageGroupLabel: "パンフレットの言語",
  submit: "パンフレットを受け取る",
  submitting: "準備中…",
  viewInBrowser: "個人情報の入力を控えたい方は、こちらからブラウザでパンフレットをご覧いただけます",

  ready: "パンフレットの準備ができました",
  openBrochure: {
    en: "英語版パンフレットを開く",
    es: "スペイン語版パンフレットを開く",
    "zh-TW": "繁体字中国語版パンフレットを開く",
  },
  fddNext: "パンフレットは概要です。正式な申し出の内容と財務情報は、FDD（項目19）に記載されています。",
  requestFdd: "FDDを請求する",

  errorTitle: "送信できませんでした",
  errorFallback: "問題が発生しました",
  errorRetry: "もう一度お試しいただくか、下のリンクからブラウザでパンフレットをご覧ください。",
};

export default ja;
