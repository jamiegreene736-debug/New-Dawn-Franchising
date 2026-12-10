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
  recovery: {
    forgot: "忘记密码？",
    requestTitle: "申请密码重置链接",
    resetTitle: "设置新密码",
    requestHelp: "请输入您本人的 New Dawn 员工邮箱。共享管理员账户由管理员另行管理。",
    send: "发送重置链接",
    requested: "如果该地址关联了个人员工账户，您将在工作邮箱收到重置链接。请直接打开邮箱（如 Gmail）查收。链接在 20 分钟后失效。",
    newPassword: "新密码",
    confirm: "确认新密码",
    passwordRule: "密码至少为 12 个字符，按 UTF-8 编码最多为 72 字节。",
    mismatch: "两次输入的密码必须一致。",
    save: "保存新密码",
    changed: "您的员工密码已更新。请使用新密码登录。",
    invalid: "此链接无效、已过期或已被使用。",
    newLink: "申请新链接",
    wait: "尝试次数过多，请稍后再试。",
    back: "返回员工登录",
  },
  errors: {
    invalidCredentials: "邮箱或密码不正确。如果您的账户属于其他门户，请在上方切换。",
    generic: "出现问题，请重试。",
  },
};

export default zh;
