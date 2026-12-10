// Read at the point of use so every server and background worker applies its
// deployed settings. These switches govern only the team-workspace features.
export const teamEventFanoutEnabled = () => process.env.TEAM_CHAT_EVENT_FANOUT_ENABLED !== "false";
export const intakeExternalActionsEnabled = () => process.env.LEAD_INTAKE_EXTERNAL_ACTIONS_ENABLED !== "false" && process.env.LEAD_INTAKE_ENABLED !== "false";
export const intakePausedMessage = "External sending from lead intake is paused. Your draft can be reviewed when sending resumes.";
