export const staffResetSubject = "New Dawn staff portal password reset";

export function isStaffRecoveryMail(subject: string, text = "") {
  return (
    subject.toLowerCase().includes(staffResetSubject.toLowerCase()) ||
    text.includes("#staff-reset=")
  );
}
