import type { LoginCopy } from ".";

const zh: LoginCopy = {
  title: "登录",
  subtitle: "请选择您的门户，然后使用您的账户邮箱登录。",
  portalLegend: "门户",
  portals: {
    broker: {
      tab: "经纪人",
      name: "经纪人门户",
      description: "登记客户、签署协议并跟进您的推荐。",
      helpBefore: "新经纪人？",
      helpLink: "创建经纪人账户",
    },
    franchisee: {
      tab: "加盟商",
      name: "加盟商学院",
      description: "您的开业清单、培训课程以及 Marketing Academy。",
      helpBefore: "正在考虑加盟？",
      helpLink: "预约咨询通话",
    },
    staff: {
      tab: "员工",
      name: "New Dawn CRM",
      description: "New Dawn 团队的潜在客户、销售管道与外联工作。",
      help: "员工账户由 New Dawn 管理员开通。",
    },
  },
  emailLabel: "电子邮箱",
  emailPlaceholder: "you@example.com",
  passwordLabel: "密码",
  showPassword: "显示密码",
  hidePassword: "隐藏密码",
  submit: "登录",
  submitting: "正在登录…",
  errors: {
    invalidCredentials: "邮箱或密码不正确。如果您的账户属于其他门户，请在上方切换。",
    generic: "出现问题，请重试。",
  },
};

export default zh;
