import type { LoginCopy } from ".";

const ko: LoginCopy = {
  title: "로그인",
  subtitle: "포털을 선택한 후 계정 이메일로 로그인하십시오.",
  portalLegend: "포털",
  portals: {
    broker: {
      tab: "브로커",
      name: "브로커 포털",
      description: "고객을 등록하고, 계약서에 서명하고, 추천 현황을 확인하십시오.",
      helpBefore: "새 브로커이십니까? ",
      helpLink: "브로커 계정 만들기",
    },
    franchisee: {
      tab: "가맹점주",
      name: "가맹점주 아카데미",
      description: "개업 체크리스트, 교육 과정, 그리고 Marketing Academy.",
      helpBefore: "프랜차이즈를 고려하고 계십니까? ",
      helpLink: "상담 통화 예약하기",
    },
    staff: {
      tab: "직원",
      name: "New Dawn CRM",
      description: "New Dawn 팀을 위한 리드, 파이프라인 및 아웃리치.",
      help: "직원 계정은 New Dawn 관리자가 개설합니다.",
    },
  },
  emailLabel: "이메일",
  emailPlaceholder: "you@example.com",
  passwordLabel: "비밀번호",
  showPassword: "비밀번호 표시",
  hidePassword: "비밀번호 숨기기",
  submit: "로그인",
  submitting: "로그인 중…",
  errors: {
    invalidCredentials: "이메일 또는 비밀번호가 올바르지 않습니다. 다른 포털의 계정이라면 위에서 포털을 전환하십시오.",
    generic: "문제가 발생했습니다. 다시 시도해 주십시오.",
  },
};

export default ko;
