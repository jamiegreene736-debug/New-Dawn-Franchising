import type { BrochureDownloadCopy } from ".";

const zh: BrochureDownloadCopy = {
  kinds: {
    investor: {
      title: "下载投资者宣传册",
      description:
        "简要介绍 New Dawn 的 E-2 特许经营机会。宣传册仅为概要，并非要约——特许经营仅通过《特许经营披露文件》（FDD）提供。",
    },
    partner: {
      title: "下载合作伙伴简介",
      description: "介绍 New Dawn 推荐合作伙伴计划，面向引荐合格 E-2 投资者的经纪人、律师和顾问。",
    },
  },

  nameLabel: "姓名（选填）",
  namePlaceholder: "您的姓名",
  emailLabel: "电子邮箱 *",
  emailPlaceholder: "name@example.com",
  emailInvalid: "请输入有效的电子邮箱地址。",
  countryLabel: "国家/地区（选填）",
  countryPlaceholder: "选择国家/地区…",
  countries: {
    Mexico: "墨西哥",
    Canada: "加拿大",
    Colombia: "哥伦比亚",
    Argentina: "阿根廷",
    Brazil: "巴西",
    Chile: "智利",
    Peru: "秘鲁",
    Venezuela: "委内瑞拉",
    Spain: "西班牙",
    Germany: "德国",
    France: "法国",
    "United Kingdom": "英国",
    Italy: "意大利",
    Portugal: "葡萄牙",
    Netherlands: "荷兰",
    Belgium: "比利时",
    Turkey: "土耳其",
    "South Korea": "韩国",
    Japan: "日本",
    China: "中国",
    India: "印度",
    Pakistan: "巴基斯坦",
    Australia: "澳大利亚",
    "New Zealand": "新西兰",
    "South Africa": "南非",
    Nigeria: "尼日利亚",
    Kenya: "肯尼亚",
    UAE: "阿联酋",
    "Saudi Arabia": "沙特阿拉伯",
    Israel: "以色列",
    Other: "其他",
  },
  companyLabel: "公司 / 经纪机构（选填）",
  companyPlaceholder: "您的公司",
  languageLabel: "语言",
  languageGroupLabel: "宣传册语言",
  submit: "获取宣传册",
  submitting: "正在准备…",
  viewInBrowser: "不想留下您的信息？直接在浏览器中查看宣传册",

  ready: "您的宣传册已准备好",
  openBrochure: {
    en: "打开英文版宣传册",
    es: "打开西班牙文版宣传册",
    "zh-TW": "打开繁体中文版宣传册",
  },
  fddNext: "宣传册仅为概览。完整的要约内容和财务信息载于 FDD（第 19 项）。",
  requestFdd: "索取 FDD",

  errorTitle: "提交失败",
  errorFallback: "出现了问题",
  errorRetry: "请重试，或使用下方链接在浏览器中查看宣传册。",
};

export default zh;
