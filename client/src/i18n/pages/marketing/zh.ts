import type { MarketingCopy } from ".";

const zh: MarketingCopy = {
  illustrative: "示意",
  hero: {
    eyebrow: "已包含在您的特许经营中",
    title: "您的营销引擎。",
    titleSoft: "专为 New Dawn 加盟商打造。",
    subtitle:
      "一个门户里的整个营销部门，由专为 New Dawn 加盟商打造的专有技术驱动。我们的系统自动执行营销活动、生成内容并优化您的客户拓展——同时辅以人工服务——让您无需成为营销专家，也能扩大物业管理业务组合。",
    howCta: "了解运作方式",
    loginCta: "进入营销学院",
    phonePrompt: "更喜欢电话沟通？",
    call: (phone: string) => `致电 ${phone}`,
  },
  portal: {
    eyebrow: "门户",
    title: "一个门户。",
    titleSoft: "覆盖所有营销渠道。",
    lead: "您专属的特许经营营销学院，是推动业务增长的指挥中心。我们的技术覆盖所有渠道——从电子邮件营销活动到社交媒体内容——并专为 New Dawn 加盟商打造。您可以通过登录页面或 Apple 应用访问，所有内容实时同步。",
  },
  channels: {
    scraping: {
      title: "业主数据采集",
      desc: "通过采集您指定区域内的业主数据来寻找潜在客户。在门户中建立有针对性的潜在客户名单。",
    },
    "email-drip": {
      title: "自动化电子邮件培育营销",
      desc: "发起陌生开发邮件的培育式营销活动，通过自动跟进持续培育业主潜在客户，一切都在门户中管理。",
    },
    sms: {
      title: "短信营销",
      desc: "通过自动化短信活动直接触达业主。大规模发送个性化信息，并内置完整的跟踪和合规功能。",
    },
    social: {
      title: "社交媒体 AI 内容",
      desc: "我们的 AI 会在 Facebook、X（Twitter）和 YouTube 上生成并发布吸引人的内容——让您的品牌保持活跃和曝光，而您几乎无需费力。",
    },
    mailers: {
      title: "实体邮件",
      desc: "协调针对您区域内业主的实体直邮活动。门户负责设计、印刷和投递。",
    },
    ppc: {
      title: "按点击付费广告",
      desc: "开展有针对性的 PPC 活动，同时触达业主和房地产经纪人。竞价和定位的优化均通过门户完成。",
    },
  },
  features: {
    eyebrow: "为您打造",
    title: "不只是软件。",
    titleSoft: "而是一支完整的营销团队。",
    lead: "门户提供的不只是工具——还有全天候的智能分析、策略和支持。",
  },
  featureItems: {
    "ai-recs": {
      title: "智能营销活动推荐",
      desc: "门户会主动建议可发起的新营销活动，并根据真实的效果数据推荐优化方案，以改进您现有的活动。",
    },
    analytics: {
      title: "完整的分析仪表板",
      desc: "跟踪每一个潜在客户、营销活动和转化。清楚了解哪些方法有效、应在哪里加大投入——一切尽在一处。",
    },
    "mobile-app": {
      title: "随时随地使用的 Apple 应用",
      desc: "通过我们专属的 Apple 应用，随时随地查看潜在客户、回复咨询并管理营销活动。",
    },
    "agent-referral": {
      title: "房地产经纪人推荐计划",
      desc: "经纪人每向您推荐一位业主，即可获得推荐费。所有内容都会在您的门户中自动跟踪和管理。",
    },
    "ai-human": {
      title: "AI + 人工服务",
      desc: "我们不只是自动化——我们将 AI 的效率与经验丰富的营销专业人员相结合，确保每一步的质量和策略。",
    },
    "support-247": {
      title: "全天候策略支持",
      desc: "我们的团队全天候待命，为您提供营销策略建议、排查问题，并帮助您规划下一步。",
    },
  },
  panels: {
    recommendations: {
      title: "推荐",
      rows: [
        { label: "发起新的营销活动", chip: "建议" },
        { label: "优化现有营销活动", chip: "建议" },
        { label: "电子邮件培育营销", chip: "进行中" },
      ],
    },
    dashboard: {
      title: "仪表板",
      rows: [
        { label: "潜在客户", chip: "已跟踪" },
        { label: "营销活动", chip: "已跟踪" },
        { label: "转化", chip: "已跟踪" },
      ],
    },
  },
  how: {
    eyebrow: "运作方式",
    title: "从门户",
    titleSoft: "到签约。",
  },
  steps: {
    "step-login": {
      tag: "登录",
      title: "登录您的营销学院",
      desc: "通过网站登录页面或 Apple 应用访问您的仪表板。",
    },
    "step-choose": {
      tag: "选择",
      title: "选择您的营销活动",
      desc: "从电子邮件培育营销、短信、社交媒体、实体邮件、PPC 或经纪人推荐中选择——或让 AI 为您的区域推荐最佳组合。",
    },
    "step-launch": {
      tag: "启动",
      title: "启动并自动化",
      desc: "让营销活动上线。AI 负责排期、跟进和内容生成，您则可以专注于经营业务。",
    },
    "step-track": {
      tag: "跟踪",
      title: "跟踪与优化",
      desc: "实时监控潜在客户、转化和投资回报率（ROI）。门户会建议调整方案，帮助您实现最佳效果。",
    },
    "step-close": {
      tag: "签约",
      title: "签订新合同",
      desc: "将主动上门的潜在客户转化为已签署的物业管理合同，需要时随时获得我们团队的支持。",
    },
  },
  realEstate: {
    eyebrow: "房地产销售",
    title: "也能开发房地产潜在客户。",
    titleSoft: "同一个学院，服务买家和卖家。",
    lead: "同一个营销学院也可用于寻找买家和卖家——而不仅仅是物业管理客户。您可以通过我们的房地产经纪公司获得额外收入。",
    cta: "了解房地产销售",
  },
  realEstateItems: {
    "re-find": {
      title: "寻找买家和卖家",
      desc: "使用同样的潜在客户开发工具，寻找在 El Paso 及周边地区有意买房或卖房的人。",
    },
    "re-drip": {
      title: "房地产培育营销活动",
      desc: "针对您所在市场的潜在购房者和售房者，发起自动化的电子邮件和短信营销活动。",
    },
    "re-ppc": {
      title: "房地产 PPC 广告",
      desc: "开展针对购房者和售房者的按点击付费广告活动。门户负责定位和优化。",
    },
  },
  cta: {
    eyebrow: "下一步",
    title: "亲眼看看它如何运作。",
    titleSoft: "登录，或请我们为您演示。",
    lead: "每一份特许经营都包含营销学院。登录即可探索，或联系我们安排演示。",
    login: "登录门户",
    walkthrough: "预约演示",
  },
};

export default zh;
