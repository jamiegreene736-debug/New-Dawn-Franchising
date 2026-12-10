import type { RealEstateCopy } from ".";

const zh: RealEstateCopy = {
  hero: {
    eyebrow: "面向特许经营业主",
    title: "通过我们的经纪公司开展房地产销售。",
    titleSoft: "成为持牌经纪人，或推荐客户线索。",
    subtitle: {
      beforeNewDawn: "作为 ",
      beforeRealty: " 特许经营业主，您可以通过 ",
      beforeGroup: "（",
      afterGroup:
        " 旗下的房地产经纪公司）开展房地产销售，获得额外收入。您可以成为持牌经纪人，也可以只推荐买方和卖方客户线索，每笔成交均可获得佣金。",
    },
    howItWorks: "了解运作方式",
    contact: "联系我们的团队",
    preferPhone: "更喜欢打电话？",
  },
  call: (phone: string) => `致电 ${phone}`,
  paths: {
    eyebrow: "两种方式",
    title: "选择您的参与方式。",
    titleSoft: "考取执照，或推荐客户线索。",
    lead: "无论您是想成为持牌经纪人，还是只想推荐客户线索，都有适合您目标的方式。",
    items: {
      "become-agent": {
        tag: "经纪人",
        title: "成为持牌房地产经纪人",
        desc: "加入我们的经纪公司，在我们的支持下考取房地产执照。您将获得经验丰富的导师、营销工具以及一套行之有效的体系，开始在埃尔帕索及周边地区通过房屋销售赚取佣金。",
      },
      "refer-leads": {
        tag: "推荐",
        title: "推荐客户线索，赚取佣金",
        desc: "不想考取执照？只需将买家和卖家推荐给我们的经纪公司，每笔成交即可获得推荐佣金。我们的营销学院可以帮助您寻找客户线索——您只需把他们转介给我们。",
      },
    },
    licensingChip: "我们协助您考取执照",
  },
  brokerage: {
    eyebrow: "我们的经纪公司",
    title: "加入一家成熟的经纪公司。",
    titleSoft: "Star Spangled Banner Realty。",
    lead: {
      beforeRealty: "",
      afterRealty: " 拥有十余年经验、数十位资深经纪人，以及您在得克萨斯州房地产市场取得成功所需的专有工具。",
    },
    stats: [
      { value: "10 年以上", label: "得克萨斯州房地产市场经验" },
      { value: "数十位", label: "团队中的资深经纪人" },
      { value: "两种方式", label: "成为持牌经纪人，或推荐客户线索" },
    ],
    benefits: {
      experience: {
        title: "Star Spangled Banner Realty",
        desc: "我们的经纪公司 Star Spangled Banner Realty 在得克萨斯州房地产市场拥有超过 10 年的经验，成功交易的业绩有目共睹。",
      },
      agents: {
        title: "数十位资深经纪人",
        desc: "加入一支经验丰富的专业团队，他们可以指导您、分享策略，并从第一天起帮助您发展房地产事业。",
      },
      licensing: {
        title: "执照考取支持",
        desc: "想成为持牌经纪人？我们会在执照申请过程中为您提供指导和支持，让您尽快起步。",
      },
      marketing: {
        title: "营销学院使用权限",
        desc: "使用特许经营所附带的同一套强大营销学院来开发房地产客户线索——埃尔帕索及周边地区的买家和卖家。",
      },
      revenue: {
        title: "额外收入来源",
        desc: "房地产销售可在您的物业管理特许经营之外创造第二份收入。让收入来源多元化，发展您的业务。",
      },
      "referral-commission": {
        title: "推荐佣金",
        desc: "即使没有执照，只要您提供的客户线索促成交易，您每次都能获得推荐佣金。",
      },
    },
  },
  how: {
    eyebrow: "如何开始",
    title: "运作方式，",
    titleSoft: "两种方式皆适用。",
    steps: {
      "step-choose": {
        tag: "选择",
        title: "选择您的方式",
        desc: "决定是通过我们的经纪公司成为持牌经纪人，还是只推荐客户线索以赚取佣金。",
      },
      "step-setup": {
        tag: "准备",
        title: "做好准备",
        desc: "如果您选择经纪人方式，我们会协助您完成执照申请流程。如果您选择推荐方式，可以立即开始。",
      },
      "step-portal": {
        tag: "营销",
        title: "使用营销学院",
        desc: "借助您特许经营的营销学院，在埃尔帕索及周边市场开发买家和卖家客户线索。",
      },
      "step-earn": {
        tag: "成交或推荐",
        title: "完成交易或推荐客户线索",
        desc: "作为经纪人，您处理交易并赚取全额佣金。作为推荐合作伙伴，您将客户线索转介给我们的经纪公司，每笔成交都可获得推荐费。",
      },
    },
  },
  marketing: {
    eyebrow: "营销学院",
    title: "您的营销学院",
    titleSoft: "同样适用于房地产。",
    body: "帮助您寻找物业管理客户的同一套特许经营营销学院，也可以为埃尔帕索及周边地区想要买房或卖房的人开发客户线索。利用自动化邮件营销、PPC 广告、社交媒体等方式，寻找有明确意向的买家和卖家——全部在同一个仪表板中完成。",
    cta: "了解营销学院",
    panelTitle: "营销活动",
    illustrative: "示意",
    panelRows: [
      { label: "自动化邮件营销", chip: "进行中" },
      { label: "PPC 广告", chip: "进行中" },
      { label: "社交媒体", chip: "已排期" },
    ],
  },
  cta: {
    eyebrow: "下一步",
    title: "为您的特许经营增加房地产业务。",
    titleSoft: "成为经纪人，或推荐客户线索。",
    lead: "无论您是想成为经纪人，还是推荐客户线索赚取佣金，我们的团队都会帮助您起步。",
    getStarted: "立即开始",
  },
};

export default zh;
