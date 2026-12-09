import type { RequestFddCopy } from ".";
import countryNames from "../contact/countries/ko";

const ko: RequestFddCopy = {
  partnerBanner: {
    before: "고객을 위해 선택지를 검토하고 계십니까? ",
    link: "전문가 검토 가이드부터 확인하십시오",
    after: ".",
  },

  eyebrow: "프랜차이즈 공개 문서",
  title: "프랜차이즈 공개 문서를 요청하십시오.",
  titleSoft: "귀하의 자문가와 함께 검토하십시오.",
  subtitle: "당사의 Item 19 재무 성과 표시를 포함한 FDD 전문을 검토하십시오.",

  success: {
    title: "감사합니다. FDD를 보내 드리고 곧 연락드리겠습니다.",
    body: "기다리시는 동안 투자자 브로슈어를 다운로드하여 사업 기회를 간략히 살펴보십시오.",
    brochureLabel: "투자자 브로슈어 다운로드",
  },

  form: {
    fullNameLabel: "성명 *",
    fullNamePlaceholder: "성함",
    emailLabel: "이메일 *",
    phoneLabel: "전화번호(선택)",
    countryLabel: "국적 *",
    selectCountry: "국가를 선택해 주십시오…",
    submit: "FDD 요청",
    submitting: "제출 중…",
    note: "이 양식을 제출하시면 프랜차이즈 정보를 요청하게 되며, 이는 법률 또는 이민 자문이 아닙니다.",
  },

  countryNames,

  errors: {
    fullName: "성명을 입력해 주십시오.",
    emailRequired: "이메일을 입력해 주십시오.",
    emailInvalid: "유효한 이메일 주소를 입력해 주십시오.",
    country: "국적을 선택해 주십시오.",
  },

  toasts: {
    checkTitle: "양식을 확인해 주십시오",
    checkDescription: "확인이 필요한 항목이 있습니다.",
    errorTitle: "제출하지 못했습니다",
    errorFallback: "문제가 발생했습니다",
    errorDescription: "다시 시도하시거나 이메일로 직접 연락해 주십시오.",
  },

  intro: {
    title: "FDD란 무엇입니까?",
    body: "프랜차이즈 공개 문서(FDD)는 프랜차이즈 본사가 미국 연방거래위원회(FTC) 프랜차이즈 규칙에 따라 제공하는 공식 공개 문서입니다. 투자, 수수료, 의무, 귀하와 New Dawn Franchising 간의 관계, 그리고 당사의 Item 19 재무 성과 표시를 다루며, 귀하의 자문가와 함께 사업 기회를 평가하는 데 필요한 상세 정보를 담고 있습니다.",
  },

  nextTitle: "다음 단계",
  nextSteps: [
    "FDD와 프랜차이즈 개요 자료를 보내 드립니다",
    "조약 체결국 국적과 투자 일정을 확인합니다",
    "질문에 답변해 드리는 짧은 첫 상담 통화 일정을 잡습니다",
  ],

  call: { title: "전화를 선호하십니까?", before: "전화: ", after: "" },
  office: { title: "사무실" },

  disclaimer: {
    title: "중요 고지",
    body: "이 페이지는 정보 제공만을 목적으로 하며, 프랜차이즈 판매 제안이나 구매 제안의 권유가 아닙니다. 프랜차이즈는 FTC 프랜차이즈 규칙 및 적용 가능한 주법을 준수하는 프랜차이즈 공개 문서를 통해서만, 그리고 New Dawn Franchising이 등록되었거나 면제되었거나 기타 방식으로 승인된 주에서만 제공됩니다. New Dawn Franchising은 법률 또는 이민 자문을 제공하지 않으며, E-2 비자 승인이나 어떠한 재무적 결과도 보장하지 않습니다. 투자를 검토하시는 분은 독립적인 법률, 이민 및 재무 자문가와 상담하셔야 합니다.",
  },
};

export default ko;
