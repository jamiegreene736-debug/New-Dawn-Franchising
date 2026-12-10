export const intakeResolutionSchema = [
  `CREATE TABLE IF NOT EXISTS lead_intake_transitions (
    id uuid PRIMARY KEY, sequence bigserial UNIQUE NOT NULL, anchor text NOT NULL,
    actor text NOT NULL, resolved boolean NOT NULL, expected_id uuid, signal_id text NOT NULL,
    at timestamptz NOT NULL DEFAULT clock_timestamp()
  )`,
  `CREATE INDEX IF NOT EXISTS lead_intake_transition_anchor ON lead_intake_transitions(anchor,sequence DESC)`,
];
