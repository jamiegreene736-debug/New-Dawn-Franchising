import type { LoginCopy } from ".";

const ja: LoginCopy = {
  title: "ログイン",
  subtitle: "ポータルを選択し、アカウントのメールアドレスでログインしてください。",
  portalLegend: "ポータル",
  portals: {
    broker: {
      tab: "ブローカー",
      name: "ブローカーポータル",
      description: "顧客の登録、契約書への署名、紹介状況の確認ができます。",
      helpBefore: "新規のブローカーの方：",
      helpLink: "ブローカーアカウントを作成",
    },
    franchisee: {
      tab: "フランチャイジー",
      name: "フランチャイジー・アカデミー",
      description: "開業チェックリスト、研修コース、そして Marketing Academy。",
      helpBefore: "フランチャイズをご検討中の方：",
      helpLink: "相談の通話を予約する",
    },
    staff: {
      tab: "スタッフ",
      name: "New Dawn CRM",
      description: "New Dawn チームのためのリード、パイプライン、アウトリーチ。",
      help: "スタッフアカウントは New Dawn の管理者が作成します。",
    },
  },
  emailLabel: "メールアドレス",
  emailPlaceholder: "you@example.com",
  passwordLabel: "パスワード",
  showPassword: "パスワードを表示",
  hidePassword: "パスワードを非表示",
  submit: "ログイン",
  submitting: "ログイン中…",
  errors: {
    invalidCredentials:
      "メールアドレスまたはパスワードが正しくありません。別のポータルのアカウントの場合は、上で切り替えてください。",
    generic: "問題が発生しました。もう一度お試しください。",
  },
};

export default ja;
