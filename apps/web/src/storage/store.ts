import type {
  Assessment,
  AssessmentUpdate,
  NewAssessment,
  Attempt,
  AttemptUpdate,
  BackupData,
  EscalierEntry,
  NewAttempt,
  NewEscalierEntry,
  NewSession,
  NotionPathData,
  NotionPathRecord,
  Profile,
  ProfileSettings,
  ReviewStateData,
  ReviewLogData,
  ReviewLogRecord,
  ReviewStateRecord,
  Session,
  SessionUpdate,
} from "@talk/shared";

/**
 * Local data access (ADR 0002). An interface so that sync between devices can come in v2
 * without rewriting the app (architecture: "Interfaces remplaçables").
 */
export interface Store {
  /** The single local profile, created with defaults on first use. */
  getProfile(): Promise<Profile>;
  updateProfile(changes: Partial<ProfileSettings>): Promise<Profile>;

  addAttempt(attempt: NewAttempt): Promise<Attempt>;
  getAttempt(id: string): Promise<Attempt | undefined>;
  updateAttempt(id: string, changes: AttemptUpdate): Promise<Attempt>;
  /** Newest first. */
  listAttempts(options?: { limit?: number }): Promise<Attempt[]>;

  /** Spaced repetition state of every card started (T2.2, ADR 0010). */
  listReviewStates(): Promise<ReviewStateRecord[]>;
  /** Creates or replaces the record of this item and card type. */
  saveReviewState(state: ReviewStateData): Promise<ReviewStateRecord>;

  /** One answer to a card: its new state and its line of the review log, together. */
  recordCardReview(state: ReviewStateData, answer: ReviewLogData): Promise<ReviewStateRecord>;
  /** Oldest first. */
  listReviewLogs(): Promise<ReviewLogRecord[]>;

  addSession(session: NewSession): Promise<Session>;
  updateSession(id: string, changes: SessionUpdate): Promise<Session>;
  /** Latest started first. */
  listSessions(): Promise<Session[]>;

  addAssessment(assessment: NewAssessment): Promise<Assessment>;
  updateAssessment(id: string, changes: AssessmentUpdate): Promise<Assessment>;
  /** Newest first. */
  listAssessments(): Promise<Assessment[]>;

  addEscalierEntry(entry: NewEscalierEntry): Promise<EscalierEntry>;
  /** Newest first. */
  listEscalierEntries(): Promise<EscalierEntry[]>;
  deleteEscalierEntry(id: string): Promise<void>;

  /** How far each notion's path was taken (ADR 0019). */
  listNotionPaths(): Promise<NotionPathRecord[]>;
  /** Creates or replaces the path of this item. */
  saveNotionPath(path: NotionPathData): Promise<NotionPathRecord>;

  /** Every table of the device (F-04). */
  exportData(): Promise<BackupData>;
  /** Replaces everything, in one transaction: all of it or nothing. */
  importData(data: BackupData): Promise<void>;
  eraseAll(): Promise<void>;
  /**
   * F-45: erases cards, attempts, history, levels, tests and the notebook, keeps the settings,
   * and marks the progress as made under the current method.
   */
  resetProgress(): Promise<Profile>;
}
