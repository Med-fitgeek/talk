import type { Attempt, AttemptUpdate, NewAttempt, Profile, ProfileSettings } from "@talk/shared";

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
}
