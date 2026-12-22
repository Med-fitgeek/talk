/** Learner text and corpus are wrapped in tags they must not be able to close (rule 7). */
export function escapeTags(text: string): string {
  return text.replaceAll("<", "‹").replaceAll(">", "›");
}
