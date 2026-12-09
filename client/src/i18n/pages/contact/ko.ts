import type { ContactCopy } from ".";
import countryNames from "./countries/ko";

const ko: ContactCopy = {
  eyebrow: "문의",
  title: "자료 요청.",
  titleSoft: "몇 가지 정보만 있으면 시작할 수 있습니다.",
  subtitle: "몇 가지 정보를 알려 주시면 개요 자료와 다음 단계를 보내 드립니다.",
  alsoSpanish: "스페인어 상담도 가능합니다.",

  success: {
    title: "접수 완료 — 요청을 받았습니다",
    body: (firstName: string) => `${firstName}님, 감사합니다. 곧 담당자가 연락드리겠습니다.`,
  },

  form: {
    visitorTypeLabel: "문의자 유형 *",
    selectOne: "선택해 주십시오…",
    fullNameLabel: "성명 *",
    fullNamePlaceholder: "성함",
    emailLabel: "이메일 *",
    phoneLabel: "전화번호(선택)",
    countryLabel: "거주 국가",
    selectCountry: "국가를 선택해 주십시오…",
    timelineLabel: "투자 예정 시기",
    timelinePlaceholder: "예: 3–6개월",
    capitalLabel: "투자 금액 범위",
    capitalPlaceholder: "예: $225k–$350k",
    messageLabel: "메모(선택)",
    messageLabelAttorney: "고객을 위해 무엇을 도와드릴까요?",
    messagePlaceholder: "프랜차이즈에서 무엇을 기대하십니까?",
    messagePlaceholderAttorney: "고객의 상황이나 선호하시는 협업 방식을 알려 주십시오…",
    submit: "요청 보내기",
    submitting: "제출 중…",
    note: "이 양식을 제출하시면 프랜차이즈에 관한 정보를 요청하게 됩니다. 이는 법률 또는 이민 자문이 아닙니다.",
  },

  visitorTypes: {
    investor: "E-2 비자를 알아보는 투자자입니다",
    attorney: "이민 변호사입니다",
    broker: "고객을 소개하는 브로커/자문가입니다",
    other: "기타",
  },

  countryNames,

  toasts: {
    missingTitle: "정보 누락",
    missingDescription: "성함과 이메일을 입력해 주십시오.",
    successTitle: "요청이 접수되었습니다",
    successDescription: "곧 개요 자료와 함께 연락드리겠습니다.",
    errorTitle: "제출하지 못했습니다",
    errorFallback: "문제가 발생했습니다",
    errorDescription: "다시 시도하시거나 이메일로 직접 연락해 주십시오.",
  },

  nextTitle: "다음 단계",
  nextStepsAttorney: [
    "변호사 파트너십 개요를 보내 드립니다",
    "고객의 국가와 일정을 확인합니다",
    "짧은 첫 상담 통화 일정을 잡습니다",
    "프랜차이즈 공개 문서(FDD)와 필요한 자료를 제공합니다",
  ],
  nextStepsInvestor: [
    "개요 자료와 운영 모델을 보내 드립니다",
    "희망 일정과 관심 지역을 확인합니다",
    "짧은 첫 상담 통화 일정을 잡습니다",
    "다음 단계와 필요한 자료를 안내해 드립니다",
  ],

  call: { title: "전화 문의", before: "전화: ", after: "" },
  email: { title: "이메일을 선호하십니까?", before: "", after: "으로 메일을 보내 주십시오" },
  office: { title: "사무실 방문" },
};

export default ko;
