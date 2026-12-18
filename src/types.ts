export type Difficulty = "easy" | "medium" | "hard";

export interface MCQ {
  q: string;
  options: string[];
  correct: number;
  explanation: string;
  /** Where this MCQ really comes from. Carried through mixed sets (block exams, tests, custom
   *  quizzes) so "Save MCQ" files it under its own subject, not under the mixed set. */
  subjectId?: string;
  moduleName?: string;
  block?: number;
}

export interface SubjectMeta {
  label: string;
  tag: string;
}

export type QuestionStatus = "draft" | "published";

/** A single MCQ document as stored in the Firestore `questions` collection. */
export interface FirestoreQuestion {
  id: string;
  subjectId: string;
  moduleId: string;
  moduleName: string;
  block: number; // 1..15
  topicId?: string | null;
  topicName?: string | null;
  /**
   * Legacy tag fields from before MCQ topics had their own collection —
   * some already-published questions in Firestore may still only have
   * these set (back when this 4th tier was called "Subheading" for MCQs
   * too, sharing lectures' `subheadings` collection). Kept here so those
   * older questions still match when a student filters by Subheading.
   */
  subheadingId?: string | null;
  subheadingName?: string | null;
  difficulty: Difficulty;
  q: string;
  options: string[];
  correct: number;
  explanation: string;
  status: QuestionStatus;
  createdAt?: number;
}

export interface ModuleDoc {
  id: string;
  subjectId: string;
  name: string;
  order: number;
}

/**
 * A Subheading is the 4th level of the content hierarchy:
 * Block -> Module -> Subject -> Subheading.
 * It is scoped to one specific (block, moduleId, subjectId) combination,
 * e.g. within "Block 3 / Cardiovascular-I / Gross Anatomy" a faculty member
 * might create subheadings like "Heart Chambers" or "Coronary Circulation".
 */
export interface SubheadingDoc {
  id: string;
  block: number;
  moduleId: string;
  subjectId: string;
  name: string;
  order: number;
}

/**
 * A Topic is the MCQ-Practice-side counterpart to a Lecture's Subheading.
 * It is intentionally a SEPARATE 4th tier of the hierarchy — Block -> Module ->
 * Subject -> Topic — stored in its own Firestore collection ("topics") so that
 * creating/renaming/removing a Topic while tagging an MCQ can never add, rename,
 * or remove a Lecture's Subheading (and vice versa), even though both are scoped
 * to the exact same (block, moduleId, subjectId) triple. Before this existed,
 * MCQs and Lectures shared the `subheadings` collection, so the two pickers
 * always showed and mutated the exact same list.
 */
export interface TopicDoc {
  id: string;
  block: number;
  moduleId: string;
  subjectId: string;
  name: string;
  order: number;
}

/**
 * A single Lecture document as stored in the Firestore `lectures` collection.
 * Follows the exact same 4-tier hierarchy as MCQs — Block -> Module -> Subject ->
 * Subheading — so a video is always filed under the same scaffold students already
 * use to browse questions.
 */
export interface FirestoreLecture {
  id: string;
  title: string;
  youtubeUrl: string;
  description?: string;
  subjectId: string;
  moduleId: string;
  moduleName: string;
  block: number;
  subheadingId?: string | null;
  subheadingName?: string | null;
  status: QuestionStatus; // reuse "draft" | "published"
  createdAt?: number;
}

/**
 * A single OSPE Book document as stored in the Firestore `ospe_books` collection.
 * Each entry is simply a reference/label for a Google Drive PDF, scoped to one
 * Subject (OSPE reference books are typically subject-wide, not tied to a single
 * Block/Module/Subheading the way MCQs and Lectures are).
 */
export interface FirestoreOspeBook {
  id: string;
  title: string;
  driveUrl: string;
  description?: string;
  subjectId: string;
  status: QuestionStatus; // reuse "draft" | "published"
  order?: number;
  createdAt?: number;
}

/**
 * A single Study Note document as stored in the Firestore `study_notes`
 * collection ("Books & Study Notes" — the student-facing library separate
 * from OSPE Material). Unlike OSPE Material (Subject-only), each Study Note
 * is scoped to the full Block -> Module -> Subject hierarchy, matching how
 * MCQs and Lectures are organized.
 */
export interface FirestoreStudyNote {
  id: string;
  title: string;
  driveUrl: string;
  description?: string;
  subjectId: string;
  moduleId: string;
  moduleName: string;
  block: number;
  status: QuestionStatus; // reuse "draft" | "published"
  order?: number;
  createdAt?: number;
}

/**
 * A single Past Paper document as stored in the Firestore `past_papers`
 * collection. Scoped to Block -> Subject only (no Module/Topic) — these are
 * whole previous-exam PDFs (e.g. "Block 3 Final Term Paper 2024"), not tied
 * to a specific Module the way MCQs, Lectures, and Study Notes are.
 */
/** One manually-entered MCQ attached to a Past Paper, same shape as the bracket-format parse result. */
export interface PastPaperMCQItem {
  q: string;
  options: string[];
  correct: number;
  explanation?: string;
}

export interface FirestorePastPaper {
  id: string;
  title: string;
  /** Present when this paper was added as a Google Drive PDF link. */
  driveUrl?: string;
  /** Present when this paper's questions were typed in manually (bracket format) instead of linked. */
  mcqs?: PastPaperMCQItem[];
  description?: string;
  block: number; // 1..15
  /** @deprecated Legacy field — past papers are organised Block -> Subheading only; no longer written or read. */
  moduleName?: string;
  /** @deprecated Legacy field — past papers are organised Block -> Subheading only; no longer written or read. */
  subjectId?: string;
  /** Subheading inside the Block. Required — papers without one are hidden from students until an admin assigns one. */
  topicName?: string;
  status: QuestionStatus; // reuse "draft" | "published"
  order?: number;
  createdAt?: number;
}

export interface AnswerRecord {
  selected: number | null;
  correct: boolean;
}

export interface PracticeConfig {
  mode: "traditional" | "omr" | "exam";
  timing: "untimed" | "timed";
  timerType?: "session" | "per_question";
  customTimerSeconds?: number | null;
  /**
   * Test Sessions only: when true the learner gets NO per-question feedback (no correct/incorrect
   * colouring, no explanation) — everything is revealed on the results screen at the end.
   */
  deferResults?: boolean;
  timerPerQuestionSeconds?: number;
  spacedRep: boolean;
  difficultyFilter: Difficulty | "all";
}

export interface ActiveSetRef {
  subjectId: string;
  moduleId: string;
  moduleName: string;
  block: number;
  setTitle: string;
  questions: MCQ[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  createdAt: number;
  streak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  dailyGoalTarget: number;
  dailyGoalDate: string | null; // YYYY-MM-DD the count below applies to
  dailyGoalCount: number;
  premium: boolean;
  premiumExpiry: number | null;
  isAdmin?: boolean;
  /** Medical college picked at sign-up (from data/pakistanColleges.ts, or typed when "Other"). */
  college?: string;
  /** MBBS year picked at sign-up: "1".."5" or "graduate". */
  mbbsYear?: string;
  /** Lifetime count of MCQs the student actually answered (skipped ones don't count). Drives achievements + the admin leaderboard. */
  totalMcqsSolved?: number;
  /** Milestone -> unix ms it was unlocked, e.g. { "100": 1730000000000 }. See services/achievements.ts. */
  achievements?: Record<string, number>;
  /** When the student last solved MCQs (leaderboard tie-break / "last active"). */
  lastMcqAt?: number;
  /**
   * Per-account Block access override, set only by an admin from the "Manage
   * Access" admin tab. Block numbers listed here (1..15) are unlocked for this
   * user regardless of `premium` — lets an admin grant a specific student
   * access to, say, Block 4 and Block 7 only, without making their whole
   * account premium. `null`/absent means no manual override: access still
   * follows the normal FREE_BLOCK + premium rule. This is additive only — it
   * can never lock a block that premium/FREE_BLOCK already unlocks.
   */
  unlockedBlocks?: number[] | null;
  /**
   * Per-account Test Series access override, set only by an admin from the
   * "Manage Access" admin tab (the "Test" toggle next to a student's Manually
   * Unlocked Blocks). When true, this account can open every published Test
   * Session regardless of the global Test Series on/off switch and regardless
   * of which Blocks/Subjects it draws questions from. `false`/absent means no
   * override: the account still follows the normal testSeriesEnabled +
   * per-test Block/Subject rules.
   */
  testSeriesUnlocked?: boolean;
  /**
   * Per-account Past Papers access override, set only by an admin from the
   * "Manage Access" admin tab (the "Past Papers" toggle next to a student's
   * Manually Unlocked Blocks). `false`/absent means no override.
   */
  pastPapersUnlocked?: boolean;
  /**
   * Per-account Mock Tests access override, set only by an admin from the
   * "Manage Access" admin tab (the "Mock" toggle next to a student's Manually
   * Unlocked Blocks). When true, this account can start every published mock
   * test in every Block. `false`/absent means no override: normal Block rules apply.
   */
  mockTestsUnlocked?: boolean;
}

export interface AttemptRecord {
  id: string;
  subjectId: string;
  moduleName: string;
  block: number;
  setTitle: string;
  total: number;
  /** Questions actually answered (total minus skipped/unanswered). Older attempts don't have this; fall back to `total`. */
  answered?: number;
  correct: number;
  scorePct: number;
  createdAt: number;
}

export interface BookmarkRecord {
  id: string;
  subjectId: string;
  moduleName: string;
  block: number;
  /** Category the MCQ was filed under when saved (subject id, or "past-paper"). Older saves lack this. */
  category?: string;
  categoryLabel?: string;
  question: MCQ;
  createdAt: number;
}

/** An MCQ the student answered wrongly (users/{uid}/wrongMcqs/{mcqKey}); removed once answered correctly. */
export interface WrongMcqRecord {
  id: string;
  subjectId: string;
  moduleName: string;
  block: number;
  category?: string;
  categoryLabel?: string;
  question: MCQ;
  /** The option the student picked the last time they got it wrong. */
  selected: number | null;
  /** How many times it has been answered wrongly. */
  wrongCount: number;
  lastWrongAt: number;
}

export type PaymentProvider = "jazzcash" | "easypaisa";

export interface ImportResult {
  line: number;
  raw: string;
  status: "valid" | "warning" | "error";
  message: string;
  q?: string;
  options?: string[];
  correct?: number;
  explanation?: string;
}

/** One MCQ inside a Test Session, snapshotted from the question bank when the admin added it. */
export interface TestSessionQuestion extends MCQ {
  /** Original bank question id — used to avoid adding the same MCQ twice. */
  sourceId: string;
  subjectId: string;
  moduleId: string;
  moduleName: string;
  block: number;
  topicName?: string | null;
}

/** A group of MCQs added in one go (Module + Subject + Topic + quantity), shown in the admin list. */
export interface TestSessionSource {
  block: number;
  moduleName: string;
  subjectId: string | null;
  topicName: string | null;
  count: number;
}

/**
 * A Test Session, stored in the Firestore `test_sessions` collection.
 * MCQs are copied into the doc (snapshot) so students read one document and the
 * test stays stable even if the bank is edited later.
 */
export interface TestSessionDoc {
  id: string;
  name: string;
  status: QuestionStatus; // "draft" hidden from students, "published" visible on /tests
  questions: TestSessionQuestion[];
  sources: TestSessionSource[];
  /**
   * true (default) = students don't see whether an answer is right until they finish the test;
   * false = each MCQ shows the correct answer + explanation right after it is submitted.
   */
  showAnswersAtEnd: boolean;
  createdAt: number;
}

/**
 * One student's standing on one Test Session, stored in `test_leaderboard/{testId}_{uid}`.
 * Doubles as the retake lock: `startedAt` is stamped by the server each time a test is
 * started and a new attempt is only allowed 2 hours after it. The score fields hold the
 * student's BEST finished attempt.
 */
export interface TestLeaderboardEntry {
  id: string;
  testId: string;
  testName: string;
  uid: string;
  displayName: string;
  /** Medical college the student entered before starting the test. */
  college: string;
  /** Server time (ms) the latest attempt was started — drives the retake cooldown. */
  startedAt: number;
  /** True once at least one attempt has been finished and scored. */
  completed: boolean;
  correct: number;
  total: number;
  scorePct: number;
  /** Seconds taken for the best attempt (tie-breaker: faster wins). */
  timeTakenSec: number;
  attempts: number;
}

/** Any MCQ shape that can be reported (past-paper items may lack an explanation). */
export type ReportableMcq = Omit<MCQ, "explanation"> & { explanation?: string };

/** `wrong_answer` is shown to students as "Key is wrong" (id kept so older reports still load). */
export type McqReportReason =
  | "wrong_answer"
  | "wrong_statement"
  | "wrong_explanation"
  | "out_of_syllabus"
  | "typo_unclear"
  | "other";
export type McqReportStatus = "open" | "resolved" | "dismissed";

/** A student's "this MCQ is wrong" report. Doc id = `${uid}_${mcqKey}` so one student can report a question once. */
export interface McqReportDoc {
  id: string;
  uid: string;
  displayName: string;
  /** Stable hash of the question (utils/mcqKey.ts); reports of the same MCQ share it. */
  mcqKey: string;
  question: MCQ;
  reason: McqReportReason;
  note: string;
  context: { subjectId: string; moduleName: string; block: number; setTitle: string };
  status: McqReportStatus;
  createdAt: number;
  resolvedAt: number | null;
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                    */
/* -------------------------------------------------------------------------- */

/** Where a student was when they left a review. */
export type ReviewSource = "mcq" | "past_paper" | "test" | "mock";

/**
 * A student review, stored in the Firestore `reviews` collection. Students can only create
 * them (always `featured: false`); an admin decides which ones (max 5) appear on the homepage.
 */
export interface ReviewDoc {
  id: string;
  uid: string;
  displayName: string;
  rating: number; // 1..5
  text: string;
  source: ReviewSource;
  /** Title of the set/paper/test the review was left after, e.g. "Block 3 · Cardiovascular-I". */
  context: string;
  /** True when an admin picked this review for the homepage. */
  featured: boolean;
  /** Admin-chosen ordering on the homepage (ms timestamp of when it was featured). */
  featuredAt?: number | null;
  createdAt: number;
}

/* -------------------------------------------------------------------------- */
/* Mock tests                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * A Mock Test, stored in the Firestore `mock_tests` collection. It has exactly the shape of a
 * Test Session (so the admin can reuse the same "add MCQs from the bank" builder) plus the
 * Block (1..15) it belongs to and a display order, which gives "Mock Test 1", "Mock Test 2"...
 */
export interface MockTestDoc extends TestSessionDoc {
  block: number; // 1..15
  order: number; // 1-based position inside the block
}

/* -------------------------------------------------------------------------- */
/* Practice progress (continue where you left off)                            */
/* -------------------------------------------------------------------------- */

/** Saved progress inside one Past Paper's MCQs, kept in localStorage. */
export interface PaperProgress {
  paperId: string;
  title: string;
  block: number;
  /** Subheading the paper lives under (needed to rebuild its URL). */
  topic: string;
  /** Index of the MCQ the student was on. */
  index: number;
  /** Picked option per MCQ index. */
  answers: Record<number, number>;
  /** MCQs whose answer was revealed with "Show answer" without picking an option. */
  revealed: Record<number, boolean>;
  total: number;
  /** Seed of the option shuffle for this attempt, so a resumed paper shows options in the same order. */
  seed?: number;
  updatedAt: number;
}
