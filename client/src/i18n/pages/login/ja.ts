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
  recovery: {
    forgot: "パスワードをお忘れですか？",
    requestTitle: "パスワード再設定の申し込み",
    resetTitle: "新しいパスワードの設定",
    requestHelp: "ご自身の New Dawn スタッフ用メールアドレスを入力してください。共有の管理者アカウントは別途管理されています。",
    send: "再設定リンクを送信",
    requested: "このアドレスに個人用スタッフアカウントがある場合、業務用メールに再設定リンクが届きます。Gmail などでメールを直接ご確認ください。リンクの有効期限は20分です。",
    newPassword: "新しいパスワード",
    confirm: "新しいパスワードの確認",
    passwordRule: "12文字以上、UTF-8で72バイト以内のパスワードを使用してください。",
    mismatch: "パスワードが一致しません。",
    save: "新しいパスワードを保存",
    changed: "スタッフ用パスワードを更新しました。新しいパスワードでログインしてください。",
    invalid: "このリンクは無効、期限切れ、または使用済みです。",
    newLink: "新しいリンクを申請",
    wait: "試行回数が多すぎます。しばらくしてから再度お試しください。",
    back: "スタッフログインに戻る",
  },
  errors: {
    invalidCredentials:
      "メールアドレスまたはパスワードが正しくありません。別のポータルのアカウントの場合は、上で切り替えてください。",
    generic: "問題が発生しました。もう一度お試しください。",
  },
};

export default ja;
