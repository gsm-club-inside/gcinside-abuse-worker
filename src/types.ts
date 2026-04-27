export type AbuseAction =
  | "sign_up" | "sign_in" | "create_post" | "create_comment"
  | "vote" | "search" | "upload" | "report";

export interface AbuseEventEnvelope {
  id: string;
  occurredAt: string;
  action: AbuseAction;
  subject: {
    userId?: number | null;
    sessionId?: string | null;
    ipHash?: string | null;
    deviceHash?: string | null;
  };
  decision: {
    score: number;
    level: string;
    reasons: { code: string; weight?: number }[];
    ruleVersion: string;
    modelVersion: string | null;
  };
  metadata?: Record<string, unknown>;
}
