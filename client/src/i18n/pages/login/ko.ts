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
  recovery: {
    forgot: "비밀번호를 잊으셨나요?",
    requestTitle: "비밀번호 재설정 요청",
    resetTitle: "새 비밀번호 설정",
    requestHelp: "본인의 New Dawn 직원 이메일 주소를 입력하세요. 공용 관리자 계정은 별도로 관리합니다.",
    send: "재설정 링크 보내기",
    requested: "이 주소에 등록된 개인 직원 계정이 있으면 업무용 메일함으로 재설정 링크가 전송됩니다. Gmail 등에서 메일함을 직접 확인하세요. 링크는 20분간 유효합니다.",
    newPassword: "새 비밀번호",
    confirm: "새 비밀번호 확인",
    passwordRule: "12자 이상, UTF-8 기준 72바이트 이하로 입력하세요.",
    mismatch: "두 비밀번호가 일치해야 합니다.",
    save: "새 비밀번호 저장",
    changed: "직원 비밀번호가 변경되었습니다. 새 비밀번호로 로그인하세요.",
    invalid: "링크가 잘못되었거나 만료되었거나 이미 사용되었습니다.",
    newLink: "새 링크 요청",
    wait: "시도 횟수가 너무 많습니다. 나중에 다시 시도하세요.",
    back: "직원 로그인으로 돌아가기",
  },
  errors: {
    invalidCredentials: "이메일 또는 비밀번호가 올바르지 않습니다. 다른 포털의 계정이라면 위에서 포털을 전환하십시오.",
    generic: "문제가 발생했습니다. 다시 시도해 주십시오.",
  },
};

export default ko;
