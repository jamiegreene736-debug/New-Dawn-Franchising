import type { ContactCopy } from ".";
import countryNames from "./countries/zh";

const zh: ContactCopy = {
  eyebrow: "联系我们",
  title: "索取资料。",
  titleSoft: "只需几项信息即可开始。",
  subtitle: "留下几项基本信息，我们将向您发送概览资料和后续步骤。",
  alsoSpanish: "我们也提供西班牙语服务。",

  success: {
    title: "已确认——我们已收到您的申请",
    body: (firstName: string) => `${firstName}，感谢您。我们的团队成员将很快与您联系。`,
  },

  form: {
    visitorTypeLabel: "您的身份 *",
    selectOne: "请选择…",
    fullNameLabel: "姓名 *",
    fullNamePlaceholder: "您的姓名",
    emailLabel: "电子邮箱 *",
    phoneLabel: "电话（选填）",
    countryLabel: "居住国家",
    selectCountry: "请选择国家…",
    timelineLabel: "投资时间规划",
    timelinePlaceholder: "例如：3–6 个月",
    capitalLabel: "投资金额范围",
    capitalPlaceholder: "例如：$225k–$350k",
    messageLabel: "备注（选填）",
    messageLabelAttorney: "我们可以如何协助您的客户？",
    messagePlaceholder: "您希望从特许经营中获得什么？",
    messagePlaceholderAttorney: "请介绍您客户的情况，或您希望的合作方式…",
    submit: "提交申请",
    submitting: "正在提交…",
    note: "提交本表即表示您在索取有关该特许经营的信息。本内容不构成法律或移民建议。",
  },

  visitorTypes: {
    investor: "我是正在了解 E-2 签证的投资者",
    attorney: "我是移民律师",
    broker: "我是推荐客户的经纪人／顾问",
    other: "其他",
  },

  countryNames,

  toasts: {
    missingTitle: "信息不完整",
    missingDescription: "请填写您的姓名和电子邮箱。",
    successTitle: "已收到申请",
    successDescription: "我们将很快与您联系，并向您发送概览资料。",
    errorTitle: "提交失败",
    errorFallback: "出现了问题",
    errorDescription: "请重试，或直接给我们发送电子邮件。",
  },

  nextTitle: "接下来的步骤",
  nextStepsAttorney: [
    "我们向您发送律师合作概览",
    "我们确认您客户的国家和时间规划",
    "我们安排一次简短的初步沟通电话",
    "我们提供《特许经营披露文件》（FDD）及所需材料",
  ],
  nextStepsInvestor: [
    "我们发送概览资料和运营模式介绍",
    "我们确认您的时间规划和意向经营区域",
    "我们安排一次简短的初步沟通电话",
    "我们说明后续步骤和所需材料",
  ],

  call: { title: "致电我们", before: "请拨打 ", after: "" },
  email: { title: "更习惯使用电子邮件？", before: "请发送邮件至 ", after: "" },
  office: { title: "欢迎到访我们的办公室" },
};

export default zh;
