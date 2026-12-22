import { ApiError } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";

const t = messages.feedback;

/** Why an evaluation did not come back, in the learner's words. */
export function evaluationFailureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "daily_quota_exceeded" && error.resetsOn) return t.quota(error.resetsOn);
    if (error.code === "monthly_budget_exceeded") return t.budget;
  }
  return t.failed;
}
