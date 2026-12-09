import type { RequestFddCopy } from ".";
import countryNames from "../contact/countries/zh";

const zh: RequestFddCopy = {
  partnerBanner: {
    before: "正在为客户评估方案？",
    link: "请先阅读专业审阅指南",
    after: "。",
  },

  eyebrow: "特许经营披露文件",
  title: "索取《特许经营披露文件》。",
  titleSoft: "请与您自己的顾问一同审阅。",
  subtitle: "审阅完整的 FDD，包括我们的第 19 项（Item 19）财务业绩陈述。",

  success: {
    title: "感谢您——我们将向您发送 FDD，并尽快与您跟进。",
    body: "在等待期间，您可以下载我们的投资者手册，快速了解这一机会。",
    brochureLabel: "下载投资者手册",
  },

  form: {
    fullNameLabel: "姓名 *",
    fullNamePlaceholder: "您的姓名",
    emailLabel: "电子邮箱 *",
    phoneLabel: "电话（选填）",
    countryLabel: "国籍 *",
    selectCountry: "请选择国家…",
    submit: "索取 FDD",
    submitting: "正在提交…",
    note: "提交本表即表示您在索取特许经营信息；本内容不构成法律或移民建议。",
  },

  countryNames,

  errors: {
    fullName: "请输入您的姓名。",
    emailRequired: "请输入您的电子邮箱。",
    emailInvalid: "请输入有效的电子邮箱地址。",
    country: "请选择您的国籍。",
  },

  toasts: {
    checkTitle: "请检查表单",
    checkDescription: "有几项内容需要您处理。",
    errorTitle: "提交失败",
    errorFallback: "出现了问题",
    errorDescription: "请重试，或直接给我们发送电子邮件。",
  },

  intro: {
    title: "什么是 FDD？",
    body: "《特许经营披露文件》（FDD）是特许经营商根据美国联邦贸易委员会（FTC）特许经营规则提供的正式披露文件。它涵盖投资、费用、义务、您与 New Dawn Franchising 之间的关系，以及我们的第 19 项（Item 19）财务业绩陈述——这些是您与自己的顾问一同评估这一机会所需的详细信息。",
  },

  nextTitle: "接下来的步骤",
  nextSteps: [
    "我们向您发送 FDD 及特许经营概览",
    "我们确认您的条约国国籍和投资时间规划",
    "我们安排一次简短的初步沟通电话，解答您的问题",
  ],

  call: { title: "更希望致电？", before: "请拨打 ", after: "" },
  office: { title: "我们的办公室" },

  disclaimer: {
    title: "重要声明",
    body: "本页面仅供参考，并非出售特许经营的要约，也不构成购买特许经营要约的招揽。特许经营仅通过符合美国联邦贸易委员会（FTC）特许经营规则及适用州法律的《特许经营披露文件》提供，并且仅在 New Dawn Franchising 已注册、获豁免或以其他方式获得授权的州提供。New Dawn Franchising 不提供法律或移民建议，也不保证任何 E-2 签证获批或任何财务结果。潜在投资者应咨询独立的法律、移民和财务顾问。",
  },
};

export default zh;
