import {
  Assessment,
  AssessmentUpdate,
  NewAssessment,
  Attempt,
  AttemptUpdate,
  BackupData,
  CURRENT_METHOD,
  DEFAULT_PROFILE_SETTINGS,
  EscalierEntry,
  NewAttempt,
  NewEscalierEntry,
  NewSession,
  NotionPathData,
  NotionPathRecord,
  Profile,
  ProfileSettings,
  ReviewLogData,
  ReviewLogRecord,
  ReviewStateData,
  ReviewStateRecord,
  Session,
  SessionUpdate,
} from "@talk/shared";
import { Dexie, type EntityTable } from "dexie";

import type { Store } from "./store.ts";

export const DATABASE_NAME = "talk";

export class TalkDatabase extends Dexie {
  profiles!: EntityTable<Profile, "id">;
  attempts!: EntityTable<Attempt, "id">;
  reviewStates!: EntityTable<ReviewStateRecord, "id">;
  reviewLogs!: EntityTable<ReviewLogRecord, "id">;
  sessions!: EntityTable<Session, "id">;
  assessments!: EntityTable<Assessment, "id">;
  escalierEntries!: EntityTable<EscalierEntry, "id">;
  notionPaths!: EntityTable<NotionPathRecord, "id">;

  constructor(name = DATABASE_NAME) {
    super(name);
    // Bump the version and add an upgrade for every schema change; never edit a past version.
    this.version(1).stores({
      profiles: "id",
      attempts: "id, [profileId+createdAt], sessionId, exerciseType",
    });
    // T2.2: spaced repetition state, one record per card of an item (ADR 0010).
    this.version(2).stores({
      reviewStates: "id, &[itemId+cardType]",
    });
    // T4.1a: one line per card answer, and the daily sessions.
    this.version(3).stores({
      reviewLogs: "id, [profileId+reviewedAt]",
      sessions: "id, [profileId+startedAt]",
    });
    // T4.3b: the start test and the check-ups (ADR 0012).
    this.version(4).stores({
      assessments: "id, [profileId+createdAt]",
    });
    // T5.4: the notebook (F-23).
    this.version(5).stores({
      escalierEntries: "id, [profileId+createdAt]",
    });
    // T11.2: how far each notion's path was taken (ADR 0019).
    this.version(6).stores({
      notionPaths: "id, &itemId",
    });
  }
}

/** Store over IndexedDB. Every write is checked against the shared Zod schemas. */
export class DexieStore implements Store {
  constructor(
    private readonly db: TalkDatabase,
    private readonly now: () => Date = () => new Date(),
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {}

  async getProfile(): Promise<Profile> {
    return this.db.transaction("rw", this.db.profiles, async () => {
      const existing = await this.db.profiles.toCollection().first();
      if (existing) return existing;
      const id = this.newId();
      const at = this.now();
      const profile = Profile.parse({
        ...DEFAULT_PROFILE_SETTINGS,
        id,
        profileId: id,
        createdAt: at,
        updatedAt: at,
      });
      await this.db.profiles.add(profile);
      return profile;
    });
  }

  async updateProfile(changes: Partial<ProfileSettings>): Promise<Profile> {
    const current = await this.getProfile();
    const next = Profile.parse({
      ...current,
      ...ProfileSettings.partial().parse(changes),
      updatedAt: this.now(),
    });
    await this.db.profiles.put(next);
    return next;
  }

  async addAttempt(attempt: NewAttempt): Promise<Attempt> {
    const profile = await this.getProfile();
    const at = this.now();
    const record = Attempt.parse({
      ...NewAttempt.parse(attempt),
      id: this.newId(),
      profileId: profile.id,
      createdAt: at,
      updatedAt: at,
    });
    await this.db.attempts.add(record);
    return record;
  }

  getAttempt(id: string): Promise<Attempt | undefined> {
    return this.db.attempts.get(id);
  }

  async updateAttempt(id: string, changes: AttemptUpdate): Promise<Attempt> {
    return this.db.transaction("rw", this.db.attempts, async () => {
      const current = await this.db.attempts.get(id);
      if (!current) throw new Error(`No attempt ${id}`);
      const next = Attempt.parse({
        ...current,
        ...AttemptUpdate.parse(changes),
        updatedAt: this.now(),
      });
      await this.db.attempts.put(next);
      return next;
    });
  }

  async listReviewStates(): Promise<ReviewStateRecord[]> {
    return this.db.reviewStates.toArray();
  }

  async saveReviewState(state: ReviewStateData): Promise<ReviewStateRecord> {
    const data = ReviewStateData.parse(state);
    const { id: profileId } = await this.getProfile();
    return this.db.transaction("rw", this.db.reviewStates, async () => {
      const existing = await this.db.reviewStates
        .where("[itemId+cardType]")
        .equals([data.itemId, data.cardType])
        .first();
      const at = this.now();
      const record = ReviewStateRecord.parse({
        ...data,
        id: existing?.id ?? this.newId(),
        profileId,
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
      });
      await this.db.reviewStates.put(record);
      return record;
    });
  }

  async recordCardReview(
    state: ReviewStateData,
    answer: ReviewLogData,
  ): Promise<ReviewStateRecord> {
    const line = ReviewLogData.parse(answer);
    const { id: profileId } = await this.getProfile();
    const { profiles, reviewStates, reviewLogs } = this.db;
    return this.db.transaction("rw", [profiles, reviewStates, reviewLogs], async () => {
      const at = this.now();
      await this.db.reviewLogs.add(
        ReviewLogRecord.parse({
          ...line,
          id: this.newId(),
          profileId,
          createdAt: at,
          updatedAt: at,
        }),
      );
      return this.saveReviewState(state);
    });
  }

  async listReviewLogs(): Promise<ReviewLogRecord[]> {
    const { id } = await this.getProfile();
    return this.db.reviewLogs
      .where("[profileId+reviewedAt]")
      .between([id, Dexie.minKey], [id, Dexie.maxKey])
      .toArray();
  }

  async addSession(session: NewSession): Promise<Session> {
    const { id: profileId } = await this.getProfile();
    const at = this.now();
    const record = Session.parse({
      ...NewSession.parse(session),
      id: this.newId(),
      profileId,
      createdAt: at,
      updatedAt: at,
    });
    await this.db.sessions.add(record);
    return record;
  }

  async updateSession(id: string, changes: SessionUpdate): Promise<Session> {
    return this.db.transaction("rw", this.db.sessions, async () => {
      const current = await this.db.sessions.get(id);
      if (!current) throw new Error(`No session ${id}`);
      const next = Session.parse({
        ...current,
        ...SessionUpdate.parse(changes),
        updatedAt: this.now(),
      });
      await this.db.sessions.put(next);
      return next;
    });
  }

  async listSessions(): Promise<Session[]> {
    const { id } = await this.getProfile();
    return this.db.sessions
      .where("[profileId+startedAt]")
      .between([id, Dexie.minKey], [id, Dexie.maxKey])
      .reverse()
      .toArray();
  }

  async addAssessment(assessment: NewAssessment): Promise<Assessment> {
    const { id: profileId } = await this.getProfile();
    const at = this.now();
    const record = Assessment.parse({
      ...NewAssessment.parse(assessment),
      id: this.newId(),
      profileId,
      createdAt: at,
      updatedAt: at,
    });
    await this.db.assessments.add(record);
    return record;
  }

  async updateAssessment(id: string, changes: AssessmentUpdate): Promise<Assessment> {
    return this.db.transaction("rw", this.db.assessments, async () => {
      const current = await this.db.assessments.get(id);
      if (!current) throw new Error(`No assessment ${id}`);
      const next = Assessment.parse({
        ...current,
        ...AssessmentUpdate.parse(changes),
        updatedAt: this.now(),
      });
      await this.db.assessments.put(next);
      return next;
    });
  }

  async listAssessments(): Promise<Assessment[]> {
    const { id } = await this.getProfile();
    return this.db.assessments
      .where("[profileId+createdAt]")
      .between([id, Dexie.minKey], [id, Dexie.maxKey])
      .reverse()
      .toArray();
  }

  async listAttempts({ limit }: { limit?: number } = {}): Promise<Attempt[]> {
    const profile = await this.getProfile();
    const query = this.db.attempts
      .where("[profileId+createdAt]")
      .between([profile.id, Dexie.minKey], [profile.id, Dexie.maxKey])
      .reverse();
    return limit === undefined ? query.toArray() : query.limit(limit).toArray();
  }

  async addEscalierEntry(entry: NewEscalierEntry): Promise<EscalierEntry> {
    const { id: profileId } = await this.getProfile();
    const at = this.now();
    const record = EscalierEntry.parse({
      ...NewEscalierEntry.parse(entry),
      id: this.newId(),
      profileId,
      createdAt: at,
      updatedAt: at,
    });
    await this.db.escalierEntries.add(record);
    return record;
  }

  async listEscalierEntries(): Promise<EscalierEntry[]> {
    const { id } = await this.getProfile();
    return this.db.escalierEntries
      .where("[profileId+createdAt]")
      .between([id, Dexie.minKey], [id, Dexie.maxKey])
      .reverse()
      .toArray();
  }

  async deleteEscalierEntry(id: string): Promise<void> {
    await this.db.escalierEntries.delete(id);
  }

  async listNotionPaths(): Promise<NotionPathRecord[]> {
    return this.db.notionPaths.toArray();
  }

  async saveNotionPath(path: NotionPathData): Promise<NotionPathRecord> {
    const data = NotionPathData.parse(path);
    const { id: profileId } = await this.getProfile();
    return this.db.transaction("rw", this.db.notionPaths, async () => {
      const existing = await this.db.notionPaths.where("itemId").equals(data.itemId).first();
      const at = this.now();
      const record = NotionPathRecord.parse({
        ...data,
        id: existing?.id ?? this.newId(),
        profileId,
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
      });
      await this.db.notionPaths.put(record);
      return record;
    });
  }

  async exportData(): Promise<BackupData> {
    await this.getProfile();
    return this.db.transaction("r", this.db.tables, async () => {
      const profile = await this.db.profiles.toCollection().first();
      if (!profile) throw new Error("No profile");
      return {
        profile,
        attempts: await this.db.attempts.toArray(),
        reviewStates: await this.db.reviewStates.toArray(),
        reviewLogs: await this.db.reviewLogs.toArray(),
        sessions: await this.db.sessions.toArray(),
        assessments: await this.db.assessments.toArray(),
        escalierEntries: await this.db.escalierEntries.toArray(),
        notionPaths: await this.db.notionPaths.toArray(),
      };
    });
  }

  async importData(data: BackupData): Promise<void> {
    const { profile, attempts, reviewStates, reviewLogs, sessions, assessments, ...rest } =
      BackupData.parse(data);
    const { escalierEntries, notionPaths } = rest;
    await this.db.transaction("rw", this.db.tables, async () => {
      await Promise.all(this.db.tables.map((table) => table.clear()));
      await this.db.profiles.add(profile);
      await this.db.attempts.bulkAdd(attempts);
      await this.db.reviewStates.bulkAdd(reviewStates);
      await this.db.reviewLogs.bulkAdd(reviewLogs);
      await this.db.sessions.bulkAdd(sessions);
      await this.db.assessments.bulkAdd(assessments);
      await this.db.escalierEntries.bulkAdd(escalierEntries);
      await this.db.notionPaths.bulkAdd(notionPaths);
    });
  }

  async eraseAll(): Promise<void> {
    await this.db.transaction("rw", this.db.tables, async () => {
      await Promise.all(this.db.tables.map((table) => table.clear()));
    });
  }

  async resetProgress(): Promise<Profile> {
    const current = await this.getProfile();
    const settings: Profile = {
      ...current,
      levels: { ...DEFAULT_PROFILE_SETTINGS.levels },
      method: CURRENT_METHOD,
      updatedAt: this.now(),
    };
    delete settings.repartieLevelSince;
    delete settings.seenRepartieLevel;
    const next = Profile.parse(settings);
    await this.db.transaction("rw", this.db.tables, async () => {
      await Promise.all(
        this.db.tables
          .filter((table) => table.name !== this.db.profiles.name)
          .map((table) => table.clear()),
      );
      await this.db.profiles.put(next);
    });
    return next;
  }
}

/** ADR 0002: ask the browser not to evict our data. Returns whether storage is persistent. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!("storage" in navigator) || typeof navigator.storage.persist !== "function") return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
