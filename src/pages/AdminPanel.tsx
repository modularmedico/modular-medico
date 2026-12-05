import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Flag,
  Trophy,
  PlusCircle,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  BookOpen,
  Layers,
  HelpCircle,
  Check,
  Plus,
  ArrowRight,
  Filter,
  RefreshCw,
  ListTree,
  X,
  Loader2,
  Video,
  Youtube,
  ExternalLink,
  BookMarked,
  Library,
  Pencil,
  Save,
  Users,
  Crown,
  GraduationCap,
  FolderTree,
  BarChart3,
  TrendingUp,
  Lock,
  Unlock,
  ClipboardList,
  HardDrive,
  FileStack,
  Archive,
  Link2,
  ListChecks,
  ClipboardCheck,
  MessageSquareHeart,
  Tag,
  Wallet,
} from "lucide-react";
import McqActivityPanel from "../components/admin/McqActivityPanel";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import Card from "../components/Card";
import Pill from "../components/Pill";
import Btn from "../components/Btn";
import Spinner from "../components/Spinner";
import Toggle from "../components/Toggle";
import { THEME, FONT_DISPLAY, FONT_MONO } from "../theme";
import { useAppStore } from "../store/useAppStore";
import {
  SUBJECT_LIST,
  SUBJECT_META,
  MASTER_MODULES,
  TOTAL_BLOCKS,
  type SubjectId,
} from "../data/subjects";
import {
  addQuestion,
  updateQuestion,
  bulkAddQuestions,
  updateQuestionStatus,
  deleteQuestion,
  bulkDeleteQuestions,
  subscribeScopedQuestions,
  subscribeTopics,
  createTopic,
  deleteTopic,
  subscribeSubheadings,
  createSubheading,
  deleteSubheading,
  subscribeAllUsers,
  setUserUnlockedBlocks,
  setUserTestSeriesUnlocked,
  setUserPastPapersUnlocked,
  setUserMockTestsUnlocked,
  setUserPremium,
  subscribeFreeBlocks,
  saveFreeBlocks,
  subscribeTestSeriesAccess,
  saveTestSeriesAccess,
  QuestionSaveError,
} from "../services/adminContent";
import {
  addLecture,
  updateLectureStatus,
  deleteLecture,
  subscribeAllLectures,
  toYouTubeEmbedUrl,
} from "../services/lectures";
import {
  addOspeBook,
  updateOspeBookStatus,
  deleteOspeBook,
  subscribeAllOspeBooks,
} from "../services/ospeBooks";
import {
  addStudyNote,
  updateStudyNoteStatus,
  deleteStudyNote,
  subscribeAllStudyNotes,
} from "../services/studyNotes";
import {
  addPastPaper,
  updatePastPaperStatus,
  deletePastPaper,
  subscribeAllPastPapers,
} from "../services/pastPapers";
import PastPaperEditor from "../components/admin/PastPaperEditor";
import { subscribeAllTestEntries, summarizeTestAnalytics, type TestAnalytics } from "../services/testLeaderboard";
import {
  subscribeSiteStatsSummary,
  subscribeDailyVisits,
  type DailyVisitPoint,
} from "../services/siteStats";
import { parseBracketFormat } from "../utils/parseBracketFormat";
import FreeSubjectsManager from "../components/admin/FreeSubjectsManager";
import FreeTestsManager from "../components/admin/FreeTestsManager";
import FreeMockTestsManager from "../components/admin/FreeMockTestsManager";
import FreePastPapersManager from "../components/admin/FreePastPapersManager";
import TestSessionsManager from "../components/admin/TestSessionsManager";
import MockTestsManager from "../components/admin/MockTestsManager";
import ReviewsManager from "../components/admin/ReviewsManager";
import FirebaseUsagePanel from "../components/admin/FirebaseUsagePanel";
import OpenRouterCreditsPanel from "../components/admin/OpenRouterCreditsPanel";
import OfferPriceManager from "../components/admin/OfferPriceManager";
import McqLeaderboard from "../components/admin/McqLeaderboard";
import McqReportsManager from "../components/admin/McqReportsManager";
import { subscribeOpenMcqReportCount } from "../services/mcqReports";
import type { Difficulty, FirestoreLecture, FirestoreOspeBook, FirestoreStudyNote, FirestorePastPaper, FirestoreQuestion, QuestionStatus, SubheadingDoc, TopicDoc, UserProfile } from "../types";

const ADMIN_TABS = [
  { id: "add_mcq", label: "Add MCQs", icon: PlusCircle },
  { id: "manage_mcq", label: "Manage MCQs & Bank", icon: Search },
  { id: "add_lecture", label: "Add Lecture", icon: Video },
  { id: "manage_lecture", label: "Manage Lectures", icon: Youtube },
  { id: "add_ospe_book", label: "Add OSPE Material", icon: BookMarked },
  { id: "manage_ospe_book", label: "Manage OSPE Material", icon: Library },
  { id: "add_study_notes", label: "Add Study Notes", icon: GraduationCap },
  { id: "manage_study_notes", label: "Manage Study Notes", icon: FolderTree },
  { id: "add_past_paper", label: "Add Past Paper", icon: FileStack },
  { id: "manage_past_paper", label: "Manage Past Papers", icon: Archive },
  { id: "test_sessions", label: "Test Sessions", icon: ClipboardList },
  { id: "mock_tests", label: "Mock Tests", icon: ClipboardCheck },
  { id: "reviews", label: "Reviews", icon: MessageSquareHeart },
  { id: "mcq_reports", label: "MCQ Reports", icon: Flag },
  { id: "mcq_leaderboard", label: "MCQ Leaderboard", icon: Trophy },
  { id: "manage_access", label: "Manage Access", icon: Users },
  { id: "change_price", label: "Change Price", icon: Tag },
  { id: "site_stats", label: "Analytics", icon: BarChart3 },
  { id: "firebase_usage", label: "Firebase Usage", icon: HardDrive },
  { id: "ai_credits", label: "AI Credits", icon: Wallet },
] as const;

type AdminTab = typeof ADMIN_TABS[number]["id"];

const DIFF_TONE: Record<Difficulty, string> = { easy: "green", medium: "gold", hard: "red" };

const SAMPLE_BRACKET_TEMPLATE = `[What is the primary pacemaker of the human heart? ; Sinoatrial (SA) node* | Atrioventricular (AV) node | Bundle of His | Purkinje fibers ; The SA node in the right atrium initiates normal cardiac electrical impulses at 60-100 bpm.]

[Which muscle initiates abduction of the shoulder for the first 15 degrees? ; Supraspinatus* | Deltoid | Infraspinatus | Subscapularis ; Supraspinatus initiates abduction (0-15°), after which the deltoid takes over (15-90°).]

[Which enzyme catalyzes the rate-limiting step of glycolysis? ; Phosphofructokinase-1 (PFK-1)* | Hexokinase | Pyruvate kinase | Aldolase ; PFK-1 catalyzes the irreversible conversion of fructose-6-phosphate to fructose-1,6-bisphosphate.]`;

export default function AdminPanel() {
  const navigate = useNavigate();
  const email = useAppStore((s) => s.email);
  const exitAdmin = useAppStore((s) => s.exitAdmin);
  const isDark = useAppStore((s) => s.isDark);
  const t = isDark ? THEME.dark : THEME.light;

  const [activeTab, setActiveTab] = useState<AdminTab>("add_mcq");
  const [openReports, setOpenReports] = useState(0);
  useEffect(() => subscribeOpenMcqReportCount(setOpenReports), []);

  // Manage Access — every registered account, for the per-user Block unlock
  // grid. Separate from allQuestions' admin-scoped subscription below.
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [accessSearchQuery, setAccessSearchQuery] = useState("");
  // uid -> in-flight save, so each account's checkbox grid can save
  // independently without disabling the whole list.
  const [accessSaving, setAccessSaving] = useState<Record<string, boolean>>({});
  const [accessNotice, setAccessNotice] = useState<string | null>(null);

  // Which Blocks are free for everyone — editable here instead of being a
  // hardcoded constant. Backed by services/adminContent.ts's
  // subscribeFreeBlocks()/saveFreeBlocks() (Firestore doc settings/freeBlocks).
  const [freeBlocks, setFreeBlocksLocal] = useState<number[]>([]);
  const [freeBlocksLoading, setFreeBlocksLoading] = useState(true);
  const [freeBlocksSaving, setFreeBlocksSaving] = useState(false);
  const storeSetFreeBlocks = useAppStore((s) => s.setFreeBlocks);

  useEffect(() => {
    if (activeTab !== "manage_access") return;
    setFreeBlocksLoading(true);
    const unsub = subscribeFreeBlocks((blocks) => {
      setFreeBlocksLocal(blocks);
      setFreeBlocksLoading(false);
    });
    return unsub;
  }, [activeTab]);

  // Single global on/off switch for Test Series — editable here, right
  // alongside the Block unlock controls. Backed by services/adminContent.ts's
  // subscribeTestSeriesAccess()/saveTestSeriesAccess() (Firestore doc
  // settings/testSeriesAccess).
  const [testSeriesEnabled, setTestSeriesEnabledLocal] = useState(true);
  const [testSeriesLoading, setTestSeriesLoading] = useState(true);
  const [testSeriesSaving, setTestSeriesSaving] = useState(false);
  const storeSetTestSeriesEnabled = useAppStore((s) => s.setTestSeriesEnabled);

  useEffect(() => {
    if (activeTab !== "manage_access") return;
    setTestSeriesLoading(true);
    const unsub = subscribeTestSeriesAccess((enabled) => {
      setTestSeriesEnabledLocal(enabled);
      setTestSeriesLoading(false);
    });
    return unsub;
  }, [activeTab]);

  // Flip the global Test Series switch. Optimistically updates the toggle,
  // then persists to Firestore, then updates the shared store so every open
  // tab reflects the change immediately.
  const handleToggleTestSeriesAccess = async () => {
    const next = !testSeriesEnabled;
    setTestSeriesEnabledLocal(next);
    setTestSeriesSaving(true);
    try {
      await saveTestSeriesAccess(next);
      storeSetTestSeriesEnabled(next);
      setAccessNotice(`Test Series is now ${next ? "accessible to all students" : "blocked for students"}.`);
    } catch (err) {
      console.warn("Failed to save test series access:", err);
      setAccessNotice("Couldn't save that change — check your connection and try again.");
      setTestSeriesEnabledLocal(testSeriesEnabled); // revert optimistic update
    } finally {
      setTestSeriesSaving(false);
    }
  };

  // Toggle one Block's free/paywalled status. Optimistically flips the
  // checkbox, then persists the whole next array to Firestore, then updates
  // the shared store so every open tab reflects the change immediately.
  const handleToggleFreeBlock = async (block: number) => {
    const next = freeBlocks.includes(block)
      ? freeBlocks.filter((b) => b !== block)
      : [...freeBlocks, block].sort((a, b) => a - b);
    setFreeBlocksLocal(next);
    setFreeBlocksSaving(true);
    try {
      await saveFreeBlocks(next);
      storeSetFreeBlocks(next);
      setAccessNotice(`Block ${block} is now ${next.includes(block) ? "free for everyone" : "back behind the paywall"}.`);
    } catch (err) {
      console.warn("Failed to save free blocks:", err);
      setAccessNotice("Couldn't save that change — check your connection and try again.");
      setFreeBlocksLocal(freeBlocks); // revert optimistic update
    } finally {
      setFreeBlocksSaving(false);
    }
  };

  useEffect(() => {
    if (activeTab !== "manage_access") return;
    setLoadingUsers(true);
    const unsub = subscribeAllUsers((users) => {
      setAllUsers(users);
      setLoadingUsers(false);
    });
    return unsub;
  }, [activeTab]);

  const filteredUsers = useMemo(() => {
    const query = accessSearchQuery.trim().toLowerCase();
    if (!query) return allUsers;
    return allUsers.filter(
      (u) => u.email?.toLowerCase().includes(query) || u.displayName?.toLowerCase().includes(query)
    );
  }, [allUsers, accessSearchQuery]);

  // Toggle one Block for one account. Optimistically updates the local list
  // so the checkbox flips immediately, then writes the full next array —
  // setUserUnlockedBlocks always overwrites the whole list, it's not a delta.
  const handleToggleUserBlock = async (u: UserProfile, block: number) => {
    const current = u.unlockedBlocks || [];
    const next = current.includes(block) ? current.filter((b) => b !== block) : [...current, block];
    setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, unlockedBlocks: next } : x)));
    setAccessSaving((s) => ({ ...s, [u.uid]: true }));
    try {
      await setUserUnlockedBlocks(u.uid, next);
    } catch {
      // Revert on failure so the UI never claims a save that didn't happen.
      setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, unlockedBlocks: current } : x)));
      setAccessNotice(`Failed to update access for ${u.email || u.uid}.`);
      setTimeout(() => setAccessNotice(null), 3500);
    } finally {
      setAccessSaving((s) => ({ ...s, [u.uid]: false }));
    }
  };

  const handleToggleUserPremium = async (u: UserProfile) => {
    const next = !u.premium;
    setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, premium: next, premiumExpiry: null } : x)));
    setAccessSaving((s) => ({ ...s, [u.uid]: true }));
    try {
      await setUserPremium(u.uid, next);
      setAccessNotice(`${u.email || u.uid} is now ${next ? "premium" : "not premium"}.`);
      setTimeout(() => setAccessNotice(null), 2500);
    } catch {
      setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, premium: u.premium, premiumExpiry: u.premiumExpiry } : x)));
      setAccessNotice(`Failed to update premium status for ${u.email || u.uid}.`);
      setTimeout(() => setAccessNotice(null), 3500);
    } finally {
      setAccessSaving((s) => ({ ...s, [u.uid]: false }));
    }
  };

  // Grants/revokes the standalone "Past Papers" override for one account.
  const handleToggleUserPastPapers = async (u: UserProfile) => {
    const next = !u.pastPapersUnlocked;
    setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, pastPapersUnlocked: next } : x)));
    setAccessSaving((s) => ({ ...s, [u.uid]: true }));
    try {
      await setUserPastPapersUnlocked(u.uid, next);
      setAccessNotice(next ? `${u.email || u.uid} can now access Past Papers.` : `${u.email || u.uid} no longer has Past Papers access granted.`);
      setTimeout(() => setAccessNotice(null), 2500);
    } catch {
      setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, pastPapersUnlocked: u.pastPapersUnlocked } : x)));
      setAccessNotice(`Failed to update Past Papers access for ${u.email || u.uid}.`);
      setTimeout(() => setAccessNotice(null), 3500);
    } finally {
      setAccessSaving((s) => ({ ...s, [u.uid]: false }));
    }
  };

  // Grants/revokes the standalone "Mock" (Mock Tests) override for one account.
  const handleToggleUserMockTests = async (u: UserProfile) => {
    const next = !u.mockTestsUnlocked;
    setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, mockTestsUnlocked: next } : x)));
    setAccessSaving((s) => ({ ...s, [u.uid]: true }));
    try {
      await setUserMockTestsUnlocked(u.uid, next);
      setAccessNotice(next ? `${u.email || u.uid} can now access Mock Tests.` : `${u.email || u.uid} no longer has Mock Tests access granted.`);
      setTimeout(() => setAccessNotice(null), 2500);
    } catch {
      setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, mockTestsUnlocked: u.mockTestsUnlocked } : x)));
      setAccessNotice(`Failed to update Mock Tests access for ${u.email || u.uid}.`);
      setTimeout(() => setAccessNotice(null), 3500);
    } finally {
      setAccessSaving((s) => ({ ...s, [u.uid]: false }));
    }
  };

  // Grants/revokes the standalone "Test" override — lets this one account open
  // every published Test Session regardless of the global Test Series switch
  // or which Blocks/Subjects a given test draws from.
  const handleToggleUserTestSeries = async (u: UserProfile) => {
    const next = !u.testSeriesUnlocked;
    setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, testSeriesUnlocked: next } : x)));
    setAccessSaving((s) => ({ ...s, [u.uid]: true }));
    try {
      await setUserTestSeriesUnlocked(u.uid, next);
      setAccessNotice(next ? `${u.email || u.uid} can now access Test Series.` : `${u.email || u.uid} no longer has Test Series access granted.`);
      setTimeout(() => setAccessNotice(null), 2500);
    } catch {
      setAllUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, testSeriesUnlocked: u.testSeriesUnlocked } : x)));
      setAccessNotice(`Failed to update Test Series access for ${u.email || u.uid}.`);
      setTimeout(() => setAccessNotice(null), 3500);
    } finally {
      setAccessSaving((s) => ({ ...s, [u.uid]: false }));
    }
  };

  // Site Visits — all-time total + last-30-days trend, admin-only reads
  // enforced by firestore.rules. See src/services/siteStats.ts.
  const [totalVisits, setTotalVisits] = useState<number>(0);
  const [dailyVisits, setDailyVisits] = useState<DailyVisitPoint[]>([]);
  const [loadingVisits, setLoadingVisits] = useState(true);

  useEffect(() => {
    if (activeTab !== "site_stats") return;
    setLoadingVisits(true);
    const unsubSummary = subscribeSiteStatsSummary((stats) => {
      setTotalVisits(stats.totalVisits);
      setLoadingVisits(false);
    });
    const unsubDaily = subscribeDailyVisits(30, (points) => setDailyVisits(points));
    return () => {
      unsubSummary();
      unsubDaily();
    };
  }, [activeTab]);

  // Test Series analytics — who attempted which test. Derived from the test_leaderboard
  // collection (one doc per test+student, written when a student starts a test), so
  // admin previews are never counted. Only subscribed while the Analytics tab is open.
  const [testStats, setTestStats] = useState<TestAnalytics | null>(null);
  useEffect(() => {
    if (activeTab !== "site_stats") return;
    return subscribeAllTestEntries((entries) => setTestStats(summarizeTestAnalytics(entries)));
  }, [activeTab]);

  const todaysVisits = dailyVisits.length > 0 ? dailyVisits[dailyVisits.length - 1].count : 0;
  const last7DaysVisits = dailyVisits.slice(-7).reduce((sum, p) => sum + p.count, 0);

  // Questions state for management
  const [allQuestions, setAllQuestions] = useState<FirestoreQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  // Set when the bank listing itself couldn't be loaded from Firestore (e.g. this
  // account lacks the real admin custom claim) — tells the admin the list below is
  // incomplete rather than letting an empty bank look like "0 questions saved".
  const [bankLoadWarning, setBankLoadWarning] = useState<string | null>(null);

  /* ------------------------------------------------------------------------- */
  /* ADD MCQ STATE                                                             */
  /* ------------------------------------------------------------------------- */
  const [inputMode, setInputMode] = useState<"bracket" | "traditional">("bracket");
  // "success" = confirmed saved to Firestore. "error" = the write was rejected and
  // NOTHING was saved anywhere (no more silent localStorage fallback) — saveWarning
  // holds the specific, actionable reason so the admin knows exactly what to fix.
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<number>(1);
  const [isCustomBlock, setIsCustomBlock] = useState(false);
  const [customBlockInput, setCustomBlockInput] = useState("1");

  const [selectedModulePreset, setSelectedModulePreset] = useState<string>(MASTER_MODULES[0]?.name || "Foundation-I");
  const [isCustomModule, setIsCustomModule] = useState(false);
  const [customModuleName, setCustomModuleName] = useState("");

  const [subjectId, setSubjectId] = useState<SubjectId>("gross_anatomy");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [publishImmediately, setPublishImmediately] = useState(true);

  /* ------------------------------------------------------------------------- */
  /* HIERARCHY: Block -> Module -> Subject -> Topic (MCQ-side; kept in its own */
  /* "topics" collection, deliberately separate from Lectures' Subheadings)    */
  /* ------------------------------------------------------------------------- */
  const [topics, setTopics] = useState<TopicDoc[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");
  const [newTopicName, setNewTopicName] = useState("");
  const [creatingTopic, setCreatingTopic] = useState(false);

  // Bracket Mode State
  const [bracketText, setBracketText] = useState("");
  const [saveStatus, setSaveStatus] = useState<"success" | "error" | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [replacedCount, setReplacedCount] = useState(0);

  // Traditional Mode State
  const [traditionalQ, setTraditionalQ] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctOptionIdx, setCorrectOptionIdx] = useState(0);
  const [explanation, setExplanation] = useState("");

  /* ------------------------------------------------------------------------- */
  /* MANAGE MCQs FILTER STATE                                                  */
  /* ------------------------------------------------------------------------- */
  // Remember the admin's last-viewed Block/Module/Subject scope across visits
  // (per browser) so re-opening the Manage MCQs tab loads results immediately
  // instead of sitting on the "choose a scope" empty state every single time.
  const MANAGE_SCOPE_KEY = "modular_medico_manage_mcq_scope";
  const initialManageScope = (() => {
    try {
      const raw = localStorage.getItem(MANAGE_SCOPE_KEY);
      if (raw) return JSON.parse(raw) as { block: string; module: string; subject: string };
    } catch {
      // ignore
    }
    return { block: "all", module: "all", subject: "all" };
  })();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterBlock, setFilterBlock] = useState<string>(initialManageScope.block);
  const [filterModule, setFilterModule] = useState<string>(initialManageScope.module);
  const [filterSubject, setFilterSubject] = useState<string>(initialManageScope.subject);
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterTopic, setFilterTopic] = useState<string>("all");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  // Long-press multi-select: selected MCQ ids + batch-delete confirm state.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedDeleteConfirm, setSelectedDeleteConfirm] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const longPressStart = useRef<{ x: number; y: number } | null>(null);
  const longPressFired = useRef(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Inline "edit this MCQ" state — id of the card currently expanded into edit
  // mode, plus a scratch copy of its editable fields. Kept separate from the
  // Add-MCQ form's state so opening an edit never clobbers an in-progress add.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQ, setEditQ] = useState("");
  const [editOptions, setEditOptions] = useState<string[]>(["", "", "", ""]);
  const [editCorrectIdx, setEditCorrectIdx] = useState(0);
  const [editExplanation, setEditExplanation] = useState("");
  const [editDifficulty, setEditDifficulty] = useState<Difficulty>("medium");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  // Subheading (Topic) picker for the card currently being edited — scoped to
  // that question's own (block, moduleId, subjectId), same as the Add-MCQ form's
  // picker but kept independent so editing one card never touches the Add form.
  const [editTopics, setEditTopics] = useState<TopicDoc[]>([]);
  const [editTopicsLoading, setEditTopicsLoading] = useState(true);
  const [editSelectedTopicId, setEditSelectedTopicId] = useState<string>("");
  const [editNewTopicName, setEditNewTopicName] = useState("");
  const [editCreatingTopic, setEditCreatingTopic] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        MANAGE_SCOPE_KEY,
        JSON.stringify({ block: filterBlock, module: filterModule, subject: filterSubject })
      );
    } catch {
      // ignore — non-critical convenience feature
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterBlock, filterModule, filterSubject]);

  // Subscribe to questions for the Manage tab.
  //
  // Previously this always ran subscribeAllQuestions() — a single unbounded
  // onSnapshot over the ENTIRE `questions` collection (every block, module,
  // subject, published + draft) every time the admin opened this screen.
  // That listener only gets heavier as the bank grows, its first sync could
  // stall or fail on a slow connection, and one bad/oversized payload could
  // make the whole Manage MCQs list come back empty or incomplete — which is
  // the intermittent "MCQs don't show up" symptom.
  //
  // Now the admin picks a Block + Module + Subject first (mirroring the same
  // Block -> Module -> Subject -> Subheading scaffold used everywhere else),
  // and we only ever subscribe to that one scoped slice via
  // subscribeScopedQuestions(). Subheading/difficulty/status/search still
  // filter client-side within that (already small) slice. Firestore's
  // persistent local cache (see firebase.ts) means this listener resolves
  // from disk instantly on a repeat visit, then reconciles with the server.
  const manageScopeReady = filterBlock !== "all" && filterModule !== "all" && filterSubject !== "all";

  useEffect(() => {
    if (!manageScopeReady) {
      setAllQuestions([]);
      setLoadingQuestions(false);
      setBankLoadWarning(null);
      return;
    }
    setLoadingQuestions(true);
    setBankLoadWarning(null);
    const unsub = subscribeScopedQuestions(
      filterSubject,
      filterModule,
      Number(filterBlock),
      (qs) => {
        setAllQuestions(qs);
        setLoadingQuestions(false);
      },
      (_reason, message) => setBankLoadWarning(message)
    );
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manageScopeReady, filterBlock, filterModule, filterSubject]);

  /* ------------------------------------------------------------------------- */
  /* LECTURES STATE (own Block -> Module -> Subject -> Subheading hierarchy,   */
  /* mirroring the MCQ form exactly per the same 4-tier content scaffold)      */
  /* ------------------------------------------------------------------------- */
  const [lectures, setLectures] = useState<FirestoreLecture[]>([]);
  const [loadingLectures, setLoadingLectures] = useState(true);
  const [lectureBankWarning, setLectureBankWarning] = useState<string | null>(null);

  useEffect(() => {
    setLoadingLectures(true);
    const unsub = subscribeAllLectures(
      (ls) => {
        setLectures(ls);
        setLoadingLectures(false);
      },
      (_reason, message) => setLectureBankWarning(message)
    );
    return () => unsub();
  }, []);

  const [lectureBlock, setLectureBlock] = useState<number>(1);
  const [isCustomLectureBlock, setIsCustomLectureBlock] = useState(false);
  const [customLectureBlockInput, setCustomLectureBlockInput] = useState("1");
  const [lectureModulePreset, setLectureModulePreset] = useState<string>(MASTER_MODULES[0]?.name || "Foundation-I");
  const [isCustomLectureModule, setIsCustomLectureModule] = useState(false);
  const [customLectureModuleName, setCustomLectureModuleName] = useState("");
  const [lectureSubjectId, setLectureSubjectId] = useState<SubjectId>("gross_anatomy");
  const [lecturePublishImmediately, setLecturePublishImmediately] = useState(true);

  const [lectureSubheadings, setLectureSubheadings] = useState<SubheadingDoc[]>([]);
  const [lectureSubheadingsLoading, setLectureSubheadingsLoading] = useState(true);
  const [selectedLectureSubheadingId, setSelectedLectureSubheadingId] = useState<string>("");
  const [newLectureSubheadingName, setNewLectureSubheadingName] = useState("");
  const [creatingLectureSubheading, setCreatingLectureSubheading] = useState(false);

  const [lectureTitle, setLectureTitle] = useState("");
  const [lectureUrl, setLectureUrl] = useState("");
  const [lectureDescription, setLectureDescription] = useState("");
  const [lectureSaveStatus, setLectureSaveStatus] = useState<"success" | "success-local" | "error" | null>(null);
  const [lectureSaveWarning, setLectureSaveWarning] = useState<string | null>(null);

  const effectiveLectureBlock = isCustomLectureBlock ? parseInt(customLectureBlockInput, 10) || 1 : lectureBlock;
  const effectiveLectureModuleName = isCustomLectureModule
    ? customLectureModuleName.trim() || "General Module"
    : lectureModulePreset;
  const effectiveLectureModuleId = effectiveLectureModuleName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  useEffect(() => {
    setSelectedLectureSubheadingId("");
    setNewLectureSubheadingName("");
    setLectureSubheadingsLoading(true);
    const unsub = subscribeSubheadings(effectiveLectureBlock, effectiveLectureModuleId, lectureSubjectId, (list) => {
      setLectureSubheadings(list);
      setLectureSubheadingsLoading(false);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveLectureBlock, effectiveLectureModuleId, lectureSubjectId]);

  const selectedLectureSubheading = lectureSubheadings.find((s) => s.id === selectedLectureSubheadingId) || null;

  const handleCreateLectureSubheading = async () => {
    const name = newLectureSubheadingName.trim();
    if (!name || creatingLectureSubheading) return;
    setCreatingLectureSubheading(true);
    try {
      const id = await createSubheading(effectiveLectureBlock, effectiveLectureModuleId, lectureSubjectId, name);
      setSelectedLectureSubheadingId(id);
      setNewLectureSubheadingName("");
    } finally {
      setCreatingLectureSubheading(false);
    }
  };

  const resolveLectureSubheadingForSave = async (): Promise<{ id: string | null; name: string | null }> => {
    if (selectedLectureSubheading) return { id: selectedLectureSubheading.id, name: selectedLectureSubheading.name };
    const typed = newLectureSubheadingName.trim();
    if (!typed) return { id: null, name: null };
    const id = await createSubheading(effectiveLectureBlock, effectiveLectureModuleId, lectureSubjectId, typed);
    setSelectedLectureSubheadingId(id);
    return { id, name: typed };
  };

  const isLectureValid = lectureTitle.trim().length > 0 && !!toYouTubeEmbedUrl(lectureUrl);

  const handleSaveLecture = async () => {
    if (!isLectureValid) return;
    try {
      const subheading = await resolveLectureSubheadingForSave();
      const result = await addLecture({
        title: lectureTitle.trim(),
        youtubeUrl: lectureUrl.trim(),
        description: lectureDescription.trim(),
        subjectId: lectureSubjectId,
        moduleId: effectiveLectureModuleId,
        moduleName: effectiveLectureModuleName,
        block: effectiveLectureBlock,
        subheadingId: subheading.id,
        subheadingName: subheading.name,
        status: (lecturePublishImmediately ? "published" : "draft") as QuestionStatus,
      });
      if (result.source === "firestore") {
        setLectureSaveStatus("success");
        setLectureSaveWarning(null);
        setTimeout(() => setLectureSaveStatus(null), 3000);
      } else {
        setLectureSaveStatus("success-local");
        setLectureSaveWarning(result.message);
        setTimeout(() => setLectureSaveStatus(null), 9000);
      }
      setLectureTitle("");
      setLectureUrl("");
      setLectureDescription("");
    } catch {
      setLectureSaveStatus("error");
      setLectureSaveWarning(null);
      setTimeout(() => setLectureSaveStatus(null), 4000);
    }
  };

  const handleDeleteLecture = async (l: FirestoreLecture) => {
    try {
      await deleteLecture(l.id);
      setActionNotice(`Removed lecture: "${l.title.slice(0, 40)}"`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch {
      setActionNotice("Failed to delete lecture.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const handleToggleLectureStatus = async (l: FirestoreLecture) => {
    const nextStatus: QuestionStatus = l.status === "published" ? "draft" : "published";
    try {
      await updateLectureStatus(l.id, nextStatus);
      setActionNotice(`Lecture status set to ${nextStatus}.`);
      setTimeout(() => setActionNotice(null), 2500);
    } catch {
      setActionNotice("Failed to update lecture status.");
      setTimeout(() => setActionNotice(null), 2500);
    }
  };

  const [lectureFilterBlock, setLectureFilterBlock] = useState<string>("all");
  const [lectureFilterSubject, setLectureFilterSubject] = useState<string>("all");
  const [lectureFilterStatus, setLectureFilterStatus] = useState<string>("all");
  const [lectureSearchQuery, setLectureSearchQuery] = useState("");

  const filteredLectures = useMemo(() => {
    return lectures
      .filter((l) => {
        if (lectureFilterBlock !== "all" && l.block !== Number(lectureFilterBlock)) return false;
        if (lectureFilterSubject !== "all" && l.subjectId !== lectureFilterSubject) return false;
        if (lectureFilterStatus !== "all" && l.status !== lectureFilterStatus) return false;
        if (lectureSearchQuery.trim()) {
          const query = lectureSearchQuery.toLowerCase();
          const inTitle = l.title.toLowerCase().includes(query);
          const inDesc = l.description?.toLowerCase().includes(query);
          const inMod = l.moduleName?.toLowerCase().includes(query);
          const inSub = l.subheadingName?.toLowerCase().includes(query);
          if (!inTitle && !inDesc && !inMod && !inSub) return false;
        }
        return true;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [lectures, lectureFilterBlock, lectureFilterSubject, lectureFilterStatus, lectureSearchQuery]);

  /* ------------------------------------------------------------------------- */
  /* OSPE BOOKS STATE (Subject-scoped only — a Google Drive PDF link per book) */
  /* ------------------------------------------------------------------------- */
  const [ospeBooks, setOspeBooks] = useState<FirestoreOspeBook[]>([]);
  const [loadingOspeBooks, setLoadingOspeBooks] = useState(true);
  const [ospeBankWarning, setOspeBankWarning] = useState<string | null>(null);

  useEffect(() => {
    setLoadingOspeBooks(true);
    const unsub = subscribeAllOspeBooks(
      (books) => {
        setOspeBooks(books);
        setLoadingOspeBooks(false);
      },
      (_reason, message) => setOspeBankWarning(message)
    );
    return () => unsub();
  }, []);

  const [ospeSubjectId, setOspeSubjectId] = useState<SubjectId>("gross_anatomy");
  const [ospeTitle, setOspeTitle] = useState("");
  const [ospeDriveUrl, setOspeDriveUrl] = useState("");
  const [ospeDescription, setOspeDescription] = useState("");
  const [ospePublishImmediately, setOspePublishImmediately] = useState(true);
  const [ospeSaveStatus, setOspeSaveStatus] = useState<"success" | "success-local" | "error" | null>(null);
  const [ospeSaveWarning, setOspeSaveWarning] = useState<string | null>(null);

  const isOspeValid = ospeTitle.trim().length > 0 && ospeDriveUrl.trim().length > 0;

  const handleSaveOspeBook = async () => {
    if (!isOspeValid) return;
    try {
      const result = await addOspeBook({
        title: ospeTitle.trim(),
        driveUrl: ospeDriveUrl.trim(),
        description: ospeDescription.trim(),
        subjectId: ospeSubjectId,
        status: (ospePublishImmediately ? "published" : "draft") as QuestionStatus,
      });
      if (result.source === "firestore") {
        setOspeSaveStatus("success");
        setOspeSaveWarning(null);
        setTimeout(() => setOspeSaveStatus(null), 3000);
      } else {
        setOspeSaveStatus("success-local");
        setOspeSaveWarning(result.message);
        setTimeout(() => setOspeSaveStatus(null), 9000);
      }
      setOspeTitle("");
      setOspeDriveUrl("");
      setOspeDescription("");
    } catch {
      setOspeSaveStatus("error");
      setOspeSaveWarning(null);
      setTimeout(() => setOspeSaveStatus(null), 4000);
    }
  };

  const handleDeleteOspeBook = async (b: FirestoreOspeBook) => {
    try {
      await deleteOspeBook(b.id);
      setActionNotice(`Removed OSPE Material: "${b.title.slice(0, 40)}"`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch {
      setActionNotice("Failed to delete OSPE Material.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const handleToggleOspeBookStatus = async (b: FirestoreOspeBook) => {
    const nextStatus: QuestionStatus = b.status === "published" ? "draft" : "published";
    try {
      await updateOspeBookStatus(b.id, nextStatus);
      setActionNotice(`OSPE Material status set to ${nextStatus}.`);
      setTimeout(() => setActionNotice(null), 2500);
    } catch {
      setActionNotice("Failed to update OSPE Material status.");
      setTimeout(() => setActionNotice(null), 2500);
    }
  };

  const [ospeFilterSubject, setOspeFilterSubject] = useState<string>("all");
  const [ospeFilterStatus, setOspeFilterStatus] = useState<string>("all");
  const [ospeSearchQuery, setOspeSearchQuery] = useState("");

  const filteredOspeBooks = useMemo(() => {
    return ospeBooks
      .filter((b) => {
        if (ospeFilterSubject !== "all" && b.subjectId !== ospeFilterSubject) return false;
        if (ospeFilterStatus !== "all" && b.status !== ospeFilterStatus) return false;
        if (ospeSearchQuery.trim()) {
          const query = ospeSearchQuery.toLowerCase();
          const inTitle = b.title.toLowerCase().includes(query);
          const inDesc = b.description?.toLowerCase().includes(query);
          if (!inTitle && !inDesc) return false;
        }
        return true;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [ospeBooks, ospeFilterSubject, ospeFilterStatus, ospeSearchQuery]);

  /* ------------------------------------------------------------------------- */
  /* PAST PAPERS STATE (Block -> Subheading, both required)                     */
  /*                                                                           */
  /* ------------------------------------------------------------------------- */
  const [pastPapers, setPastPapers] = useState<FirestorePastPaper[]>([]);
  const [loadingPastPapers, setLoadingPastPapers] = useState(true);
  const [pastPaperBankWarning, setPastPaperBankWarning] = useState<string | null>(null);

  useEffect(() => {
    setLoadingPastPapers(true);
    const unsub = subscribeAllPastPapers(
      (papers) => {
        setPastPapers(papers);
        setLoadingPastPapers(false);
      },
      (_reason, message) => setPastPaperBankWarning(message)
    );
    return () => unsub();
  }, []);

  const [pastPaperBlock, setPastPaperBlock] = useState<number>(1);
  const [pastPaperTopicName, setPastPaperTopicName] = useState<string>("");
  const [pastPaperDriveUrl, setPastPaperDriveUrl] = useState("");
  const [pastPaperDescription, setPastPaperDescription] = useState("");
  const [pastPaperPublishImmediately, setPastPaperPublishImmediately] = useState(true);
  const [pastPaperSaveStatus, setPastPaperSaveStatus] = useState<"success" | "success-local" | "error" | null>(null);
  const [pastPaperSaveWarning, setPastPaperSaveWarning] = useState<string | null>(null);

  // Input method for a Past Paper: a linked Google Drive PDF, or MCQs typed straight in
  // using the same bracket format as the "Add MCQs" tab.
  const [pastPaperInputMode, setPastPaperInputMode] = useState<"drive" | "mcqs">("drive");
  const [pastPaperBracketText, setPastPaperBracketText] = useState("");

  const parsedPastPaperMCQs = useMemo(() => {
    return parseBracketFormat(pastPaperBracketText);
  }, [pastPaperBracketText]);

  const validPastPaperMCQs = useMemo(() => {
    return parsedPastPaperMCQs.filter((p) => p.status !== "error" && p.q && p.options && p.correct !== undefined);
  }, [parsedPastPaperMCQs]);

  const errorPastPaperMCQs = useMemo(() => {
    return parsedPastPaperMCQs.filter((p) => p.status === "error");
  }, [parsedPastPaperMCQs]);

  const [editingPastPaperId, setEditingPastPaperId] = useState<string | null>(null);

  const isPastPaperValid =
    pastPaperTopicName.trim().length > 0 &&
    (pastPaperInputMode === "drive" ? pastPaperDriveUrl.trim().length > 0 : validPastPaperMCQs.length > 0);

  const handleSavePastPaper = async () => {
    if (!isPastPaperValid) return;
    try {
      const result = await addPastPaper({
        title: pastPaperTopicName.trim(),
        ...(pastPaperInputMode === "drive"
          ? { driveUrl: pastPaperDriveUrl.trim() }
          : {
              mcqs: validPastPaperMCQs.map((v) => ({
                q: v.q!,
                options: v.options!,
                correct: v.correct!,
                explanation: v.explanation,
              })),
            }),
        description: pastPaperDescription.trim(),
        block: pastPaperBlock,
        topicName: pastPaperTopicName.trim(),
        status: (pastPaperPublishImmediately ? "published" : "draft") as QuestionStatus,
      });
      if (result.source === "firestore") {
        setPastPaperSaveStatus("success");
        setPastPaperSaveWarning(null);
        setTimeout(() => setPastPaperSaveStatus(null), 3000);
      } else {
        setPastPaperSaveStatus("success-local");
        setPastPaperSaveWarning(result.message);
        setTimeout(() => setPastPaperSaveStatus(null), 9000);
      }
      setPastPaperDriveUrl("");
      setPastPaperDescription("");
      setPastPaperBracketText("");
    } catch {
      setPastPaperSaveStatus("error");
      setPastPaperSaveWarning(null);
      setTimeout(() => setPastPaperSaveStatus(null), 4000);
    }
  };

  const handleDeletePastPaper = async (p: FirestorePastPaper) => {
    try {
      await deletePastPaper(p.id);
      setActionNotice(`Removed Past Paper: "${p.title.slice(0, 40)}"`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch {
      setActionNotice("Failed to delete Past Paper.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const handleTogglePastPaperStatus = async (p: FirestorePastPaper) => {
    const nextStatus: QuestionStatus = p.status === "published" ? "draft" : "published";
    try {
      await updatePastPaperStatus(p.id, nextStatus);
      setActionNotice(`Past Paper status set to ${nextStatus}.`);
      setTimeout(() => setActionNotice(null), 2500);
    } catch {
      setActionNotice("Failed to update Past Paper status.");
      setTimeout(() => setActionNotice(null), 2500);
    }
  };

  const [pastPaperFilterBlock, setPastPaperFilterBlock] = useState<string>("all");
  const [pastPaperFilterTopic, setPastPaperFilterTopic] = useState<string>("all");
  const [pastPaperFilterStatus, setPastPaperFilterStatus] = useState<string>("all");
  const [pastPaperSearchQuery, setPastPaperSearchQuery] = useState("");

  const filteredPastPapers = useMemo(() => {
    return pastPapers
      .filter((p) => {
        if (pastPaperFilterBlock !== "all" && p.block !== Number(pastPaperFilterBlock)) return false;
        if (pastPaperFilterTopic !== "all" && (p.topicName || "").trim() !== pastPaperFilterTopic) return false;
        if (pastPaperFilterStatus !== "all" && p.status !== pastPaperFilterStatus) return false;
        if (pastPaperSearchQuery.trim()) {
          const query = pastPaperSearchQuery.toLowerCase();
          const inTitle = p.title.toLowerCase().includes(query);
          const inDesc = p.description?.toLowerCase().includes(query);
          if (!inTitle && !inDesc) return false;
        }
        return true;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [pastPapers, pastPaperFilterBlock, pastPaperFilterTopic, pastPaperFilterStatus, pastPaperSearchQuery]);

  /* ------------------------------------------------------------------------- */
  /* BOOKS & STUDY NOTES STATE (Block -> Module -> Subject scoped, like        */
  /* Lectures — a Google Drive link per book/note)                            */
  /* ------------------------------------------------------------------------- */
  const [studyNotes, setStudyNotes] = useState<FirestoreStudyNote[]>([]);
  const [loadingStudyNotes, setLoadingStudyNotes] = useState(true);
  const [studyNotesBankWarning, setStudyNotesBankWarning] = useState<string | null>(null);

  useEffect(() => {
    setLoadingStudyNotes(true);
    const unsub = subscribeAllStudyNotes(
      (notes) => {
        setStudyNotes(notes);
        setLoadingStudyNotes(false);
      },
      (_reason, message) => setStudyNotesBankWarning(message)
    );
    return () => unsub();
  }, []);

  const [studyNoteBlock, setStudyNoteBlock] = useState<number>(1);
  const [isCustomStudyNoteBlock, setIsCustomStudyNoteBlock] = useState(false);
  const [customStudyNoteBlockInput, setCustomStudyNoteBlockInput] = useState("1");
  const [studyNoteModulePreset, setStudyNoteModulePreset] = useState<string>(MASTER_MODULES[0]?.name || "Foundation-I");
  const [isCustomStudyNoteModule, setIsCustomStudyNoteModule] = useState(false);
  const [customStudyNoteModuleName, setCustomStudyNoteModuleName] = useState("");
  const [studyNoteSubjectId, setStudyNoteSubjectId] = useState<SubjectId>("gross_anatomy");
  const [studyNoteTitle, setStudyNoteTitle] = useState("");
  const [studyNoteDriveUrl, setStudyNoteDriveUrl] = useState("");
  const [studyNoteDescription, setStudyNoteDescription] = useState("");
  const [studyNotePublishImmediately, setStudyNotePublishImmediately] = useState(true);
  const [studyNoteSaveStatus, setStudyNoteSaveStatus] = useState<"success" | "success-local" | "error" | null>(null);
  const [studyNoteSaveWarning, setStudyNoteSaveWarning] = useState<string | null>(null);

  const effectiveStudyNoteBlock = isCustomStudyNoteBlock ? parseInt(customStudyNoteBlockInput, 10) || 1 : studyNoteBlock;
  const effectiveStudyNoteModuleName = isCustomStudyNoteModule
    ? customStudyNoteModuleName.trim() || "General Module"
    : studyNoteModulePreset;
  const effectiveStudyNoteModuleId = effectiveStudyNoteModuleName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const isStudyNoteValid = studyNoteTitle.trim().length > 0 && studyNoteDriveUrl.trim().length > 0;

  const handleSaveStudyNote = async () => {
    if (!isStudyNoteValid) return;
    try {
      const result = await addStudyNote({
        title: studyNoteTitle.trim(),
        driveUrl: studyNoteDriveUrl.trim(),
        description: studyNoteDescription.trim(),
        subjectId: studyNoteSubjectId,
        moduleId: effectiveStudyNoteModuleId,
        moduleName: effectiveStudyNoteModuleName,
        block: effectiveStudyNoteBlock,
        status: (studyNotePublishImmediately ? "published" : "draft") as QuestionStatus,
      });
      if (result.source === "firestore") {
        setStudyNoteSaveStatus("success");
        setStudyNoteSaveWarning(null);
        setTimeout(() => setStudyNoteSaveStatus(null), 3000);
      } else {
        setStudyNoteSaveStatus("success-local");
        setStudyNoteSaveWarning(result.message);
        setTimeout(() => setStudyNoteSaveStatus(null), 9000);
      }
      setStudyNoteTitle("");
      setStudyNoteDriveUrl("");
      setStudyNoteDescription("");
    } catch {
      setStudyNoteSaveStatus("error");
      setStudyNoteSaveWarning(null);
      setTimeout(() => setStudyNoteSaveStatus(null), 4000);
    }
  };

  const handleDeleteStudyNote = async (n: FirestoreStudyNote) => {
    try {
      await deleteStudyNote(n.id);
      setActionNotice(`Removed Study Note: "${n.title.slice(0, 40)}"`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch {
      setActionNotice("Failed to delete Study Note.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const handleToggleStudyNoteStatus = async (n: FirestoreStudyNote) => {
    const nextStatus: QuestionStatus = n.status === "published" ? "draft" : "published";
    try {
      await updateStudyNoteStatus(n.id, nextStatus);
      setActionNotice(`Study Note status set to ${nextStatus}.`);
      setTimeout(() => setActionNotice(null), 2500);
    } catch {
      setActionNotice("Failed to update Study Note status.");
      setTimeout(() => setActionNotice(null), 2500);
    }
  };

  const [studyNoteFilterBlock, setStudyNoteFilterBlock] = useState<string>("all");
  const [studyNoteFilterSubject, setStudyNoteFilterSubject] = useState<string>("all");
  const [studyNoteFilterStatus, setStudyNoteFilterStatus] = useState<string>("all");
  const [studyNoteSearchQuery, setStudyNoteSearchQuery] = useState("");

  const filteredStudyNotes = useMemo(() => {
    return studyNotes
      .filter((n) => {
        if (studyNoteFilterBlock !== "all" && n.block !== Number(studyNoteFilterBlock)) return false;
        if (studyNoteFilterSubject !== "all" && n.subjectId !== studyNoteFilterSubject) return false;
        if (studyNoteFilterStatus !== "all" && n.status !== studyNoteFilterStatus) return false;
        if (studyNoteSearchQuery.trim()) {
          const query = studyNoteSearchQuery.toLowerCase();
          const inTitle = n.title.toLowerCase().includes(query);
          const inDesc = n.description?.toLowerCase().includes(query);
          const inMod = n.moduleName?.toLowerCase().includes(query);
          if (!inTitle && !inDesc && !inMod) return false;
        }
        return true;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [studyNotes, studyNoteFilterBlock, studyNoteFilterSubject, studyNoteFilterStatus, studyNoteSearchQuery]);

  const effectiveBlock = isCustomBlock ? parseInt(customBlockInput, 10) || 1 : selectedBlock;
  const effectiveModuleName = isCustomModule
    ? customModuleName.trim() || "General Module"
    : selectedModulePreset;
  const effectiveModuleId = effectiveModuleName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  // Topics are scoped to one exact (Block, Module, Subject) combination,
  // so re-subscribe any time that combination changes, and reset the
  // selection when it no longer applies to the freshly-loaded list.
  useEffect(() => {
    setSelectedTopicId("");
    setNewTopicName("");
    setTopicsLoading(true);
    const unsub = subscribeTopics(effectiveBlock, effectiveModuleId, subjectId, (list) => {
      setTopics(list);
      setTopicsLoading(false);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveBlock, effectiveModuleId, subjectId]);

  const selectedTopic = topics.find((s) => s.id === selectedTopicId) || null;

  const handleCreateTopic = async () => {
    const name = newTopicName.trim();
    if (!name || creatingTopic) return;
    setCreatingTopic(true);
    try {
      const id = await createTopic(effectiveBlock, effectiveModuleId, subjectId, name);
      setSelectedTopicId(id);
      setNewTopicName("");
    } finally {
      setCreatingTopic(false);
    }
  };

  const handleDeleteTopic = async (sh: TopicDoc) => {
    await deleteTopic(effectiveBlock, effectiveModuleId, subjectId, sh.id);
    if (selectedTopicId === sh.id) setSelectedTopicId("");
  };

  // Resolves whatever is currently in the Topic field to a concrete
  // { id, name } at save time — so typing a name and hitting Save works
  // even if the separate "Add" button was never clicked first.
  const resolveTopicForSave = async (): Promise<{ id: string | null; name: string | null }> => {
    if (selectedTopic) return { id: selectedTopic.id, name: selectedTopic.name };
    const typed = newTopicName.trim();
    if (!typed) return { id: null, name: null };
    const id = await createTopic(effectiveBlock, effectiveModuleId, subjectId, typed);
    setSelectedTopicId(id);
    return { id, name: typed };
  };

  // Real-time Bracket Parse
  const parsedBracketResults = useMemo(() => {
    if (!bracketText.trim()) return [];
    return parseBracketFormat(bracketText, allQuestions);
  }, [bracketText, allQuestions]);

  const validParsedMCQs = useMemo(() => {
    return parsedBracketResults.filter((p) => p.status !== "error" && p.q && p.options && p.correct !== undefined);
  }, [parsedBracketResults]);

  const errorParsedMCQs = useMemo(() => {
    return parsedBracketResults.filter((p) => p.status === "error");
  }, [parsedBracketResults]);

  // Handle Save Bracket MCQs
  const handleSaveBracket = async () => {
    if (validParsedMCQs.length === 0) return;
    if (!email) {
      setSaveStatus("error");
      setSaveWarning("You aren't logged in, so this can't be saved. Log in with an admin-enabled account first.");
      setTimeout(() => setSaveStatus(null), 12000);
      return;
    }
    try {
      const topic = await resolveTopicForSave();
      const itemsToSave = validParsedMCQs.map((v) => ({
        subjectId,
        moduleId: effectiveModuleId,
        moduleName: effectiveModuleName,
        block: effectiveBlock,
        topicId: topic.id,
        topicName: topic.name,
        difficulty,
        q: v.q!,
        options: v.options!,
        correct: v.correct!,
        explanation: v.explanation || "High-yield MBBS concept explanation.",
        status: (publishImmediately ? "published" : "draft") as QuestionStatus,
      }));

      const result = await bulkAddQuestions(itemsToSave, allQuestions);
      setSavedCount(itemsToSave.length);
      setReplacedCount(result.replaced ?? 0);
      setSaveStatus("success");
      setSaveWarning(null);
      setBracketText("");
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err) {
      setSaveStatus("error");
      setSaveWarning(err instanceof QuestionSaveError ? err.message : "Failed to save MCQs. Please check the format and try again.");
      setTimeout(() => setSaveStatus(null), 12000);
    }
  };

  // Handle Save Traditional MCQ
  const isTraditionalValid =
    traditionalQ.trim() &&
    options.every((o) => o.trim()) &&
    explanation.trim() &&
    correctOptionIdx >= 0 &&
    correctOptionIdx < options.length;

  const handleSaveTraditional = async (addAnother = false) => {
    if (!isTraditionalValid) return;
    if (!email) {
      setSaveStatus("error");
      setSaveWarning("You aren't logged in, so this can't be saved. Log in with an admin-enabled account first.");
      setTimeout(() => setSaveStatus(null), 12000);
      return;
    }
    try {
      const topic = await resolveTopicForSave();
      const result = await addQuestion({
        subjectId,
        moduleId: effectiveModuleId,
        moduleName: effectiveModuleName,
        block: effectiveBlock,
        topicId: topic.id,
        topicName: topic.name,
        difficulty,
        q: traditionalQ.trim(),
        options: options.map((o) => o.trim()),
        correct: correctOptionIdx,
        explanation: explanation.trim(),
        status: (publishImmediately ? "published" : "draft") as QuestionStatus,
      }, allQuestions);

      setSavedCount(1);
      setReplacedCount(result.replaced ?? 0);
      setSaveStatus("success");
      setSaveWarning(null);
      setTimeout(() => setSaveStatus(null), 3000);

      setTraditionalQ("");
      setOptions(["", "", "", ""]);
      setExplanation("");
      setCorrectOptionIdx(0);
    } catch (err) {
      setSaveStatus("error");
      setSaveWarning(err instanceof QuestionSaveError ? err.message : "Failed to save this MCQ. Please try again.");
      setTimeout(() => setSaveStatus(null), 12000);
      // Deliberately do NOT clear the form on error — the admin's typed question,
      // options, and explanation must stay so nothing is lost on a failed save.
    }
  };

  // Delete question handler
  const handleDeleteQuestion = async (qItem: FirestoreQuestion) => {
    try {
      await deleteQuestion(qItem.id, qItem.q);
      setDeleteConfirmId(null);
      setActionNotice(`Removed MCQ: "${qItem.q.slice(0, 35)}..."`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch {
      setActionNotice("Failed to delete question.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  // Bulk delete handler — removes every MCQ currently matched by the active filters
  // (used to wipe out an entire topic's questions in one go instead of one-by-one).
  const handleBulkDeleteFiltered = async () => {
    const targets = filteredQuestions;
    if (targets.length === 0) {
      setBulkDeleteConfirm(false);
      return;
    }
    setBulkDeleting(true);
    try {
      await bulkDeleteQuestions(targets.map((q) => ({ id: q.id, q: q.q })));
      setActionNotice(`Removed ${targets.length} MCQ${targets.length !== 1 ? "s" : ""}${
        filterTopic !== "all" ? ` from "${filterTopic}"` : ""
      }.`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch {
      setActionNotice("Failed to bulk delete questions.");
      setTimeout(() => setActionNotice(null), 3000);
    } finally {
      setBulkDeleting(false);
      setBulkDeleteConfirm(false);
    }
  };

  // ---- Long-press multi-select helpers ----
  const selectionMode = selectedIds.size > 0;

  const toggleSelected = (id: string) => {
    setSelectedDeleteConfirm(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectedDeleteConfirm(false);
  };

  const cancelLongPress = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    longPressStart.current = null;
  };

  const onCardPointerDown = (e: React.PointerEvent, qItem: FirestoreQuestion) => {
    if (editingId === qItem.id) return;
    // Ignore presses that start on interactive controls.
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select")) return;
    longPressFired.current = false;
    longPressStart.current = { x: e.clientX, y: e.clientY };
    cancelLongPress();
    longPressStart.current = { x: e.clientX, y: e.clientY };
    longPressTimer.current = window.setTimeout(() => {
      longPressFired.current = true;
      longPressTimer.current = null;
      if (navigator.vibrate) navigator.vibrate(30);
      setDeleteConfirmId(null);
      toggleSelected(qItem.id);
    }, 500);
  };

  const onCardPointerMove = (e: React.PointerEvent) => {
    const st = longPressStart.current;
    if (!st) return;
    if (Math.abs(e.clientX - st.x) > 10 || Math.abs(e.clientY - st.y) > 10) cancelLongPress();
  };

  const onCardClick = (e: React.MouseEvent, qItem: FirestoreQuestion) => {
    if (longPressFired.current) {
      // The click that follows a long press must not toggle again.
      longPressFired.current = false;
      return;
    }
    if (!selectionMode || editingId === qItem.id) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select")) return;
    toggleSelected(qItem.id);
  };

  const handleDeleteSelected = async () => {
    const targets = allQuestions.filter((q) => selectedIds.has(q.id));
    if (targets.length === 0) {
      clearSelection();
      return;
    }
    setBulkDeleting(true);
    try {
      await bulkDeleteQuestions(targets.map((q) => ({ id: q.id, q: q.q })));
      setActionNotice(`Removed ${targets.length} MCQ${targets.length !== 1 ? "s" : ""}.`);
      setTimeout(() => setActionNotice(null), 3500);
      clearSelection();
    } catch {
      setActionNotice("Failed to delete selected questions.");
      setTimeout(() => setActionNotice(null), 3000);
    } finally {
      setBulkDeleting(false);
      setSelectedDeleteConfirm(false);
    }
  };

  // Open a question's card in inline edit mode, seeding the scratch fields
  // from its current values. Closes any other open edit / delete-confirm first.
  const handleStartEdit = (qItem: FirestoreQuestion) => {
    setEditingId(qItem.id);
    setEditQ(qItem.q);
    setEditOptions([...qItem.options]);
    setEditCorrectIdx(qItem.correct);
    setEditExplanation(qItem.explanation);
    setEditDifficulty(qItem.difficulty);
    setEditError(null);
    setDeleteConfirmId(null);
    // Topic field seeds from the question's current tag; cleared once the
    // subscription below resolves the id against the live topics list.
    setEditSelectedTopicId(qItem.topicId || "");
    setEditNewTopicName(qItem.topicId ? "" : qItem.topicName || "");
  };

  // Subheading (Topic) list for whichever card is currently being edited,
  // scoped to that question's own (block, moduleId, subjectId) — mirrors the
  // Add-MCQ form's subscription but keyed off the card being edited instead.
  useEffect(() => {
    if (!editingId) return;
    const qItem = allQuestions.find((q) => q.id === editingId);
    if (!qItem) return;
    setEditTopicsLoading(true);
    const unsub = subscribeTopics(qItem.block, qItem.moduleId, qItem.subjectId, (list) => {
      setEditTopics(list);
      setEditTopicsLoading(false);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId]);

  const editSelectedTopic = editTopics.find((s) => s.id === editSelectedTopicId) || null;

  const handleCreateEditTopic = async (qItem: FirestoreQuestion) => {
    const name = editNewTopicName.trim();
    if (!name || editCreatingTopic) return;
    setEditCreatingTopic(true);
    try {
      const id = await createTopic(qItem.block, qItem.moduleId, qItem.subjectId, name);
      setEditSelectedTopicId(id);
      setEditNewTopicName("");
    } finally {
      setEditCreatingTopic(false);
    }
  };

  const handleDeleteEditTopic = async (qItem: FirestoreQuestion, s: TopicDoc) => {
    await deleteTopic(qItem.block, qItem.moduleId, qItem.subjectId, s.id);
    if (editSelectedTopicId === s.id) setEditSelectedTopicId("");
  };

  // Resolves whatever is currently in the edit form's Topic field to a
  // concrete { id, name } at save time — same pattern as resolveTopicForSave,
  // so typing a new subheading and hitting Save Changes works without a
  // separate "Add" click first.
  const resolveEditTopic = async (qItem: FirestoreQuestion): Promise<{ id: string | null; name: string | null }> => {
    if (editSelectedTopic) return { id: editSelectedTopic.id, name: editSelectedTopic.name };
    const typed = editNewTopicName.trim();
    if (!typed) return { id: null, name: null };
    const id = await createTopic(qItem.block, qItem.moduleId, qItem.subjectId, typed);
    setEditSelectedTopicId(id);
    return { id, name: typed };
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditError(null);
  };

  const isEditValid =
    editQ.trim().length > 0 &&
    editOptions.every((o) => o.trim().length > 0) &&
    editExplanation.trim().length > 0 &&
    editCorrectIdx >= 0 &&
    editCorrectIdx < editOptions.length;

  const handleSaveEdit = async (qItem: FirestoreQuestion) => {
    if (!isEditValid) return;
    setEditSaving(true);
    setEditError(null);
    try {
      const topic = await resolveEditTopic(qItem);
      await updateQuestion(qItem.id, {
        subjectId: qItem.subjectId,
        moduleId: qItem.moduleId,
        moduleName: qItem.moduleName,
        block: qItem.block,
        topicId: topic.id,
        topicName: topic.name,
        difficulty: editDifficulty,
        q: editQ.trim(),
        options: editOptions.map((o) => o.trim()),
        correct: editCorrectIdx,
        explanation: editExplanation.trim(),
        status: qItem.status,
      });
      setEditingId(null);
      setActionNotice(`Updated MCQ: "${editQ.trim().slice(0, 35)}..."`);
      setTimeout(() => setActionNotice(null), 3500);
    } catch (err) {
      setEditError(err instanceof QuestionSaveError ? err.message : "Failed to save changes. Please try again.");
    } finally {
      setEditSaving(false);
    }
  };

  // Toggle status handler
  const handleToggleStatus = async (qItem: FirestoreQuestion) => {
    const nextStatus: QuestionStatus = qItem.status === "published" ? "draft" : "published";
    try {
      await updateQuestionStatus(qItem.id, nextStatus);
      setActionNotice(`Question status set to ${nextStatus}.`);
      setTimeout(() => setActionNotice(null), 2500);
    } catch {
      setActionNotice("Failed to update status.");
      setTimeout(() => setActionNotice(null), 2500);
    }
  };

  // Filtered Questions for Management View
  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (filterBlock !== "all" && q.block !== Number(filterBlock)) return false;
      if (filterSubject !== "all" && q.subjectId !== filterSubject) return false;
      if (filterDifficulty !== "all" && q.difficulty !== filterDifficulty) return false;
      if (filterStatus !== "all" && q.status !== filterStatus) return false;
      if (filterTopic !== "all" && (q.topicName || q.subheadingName || "General / No topic") !== filterTopic) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const inQ = q.q.toLowerCase().includes(query);
        const inOpts = q.options.some((o) => o.toLowerCase().includes(query));
        const inExp = q.explanation?.toLowerCase().includes(query);
        const inMod = q.moduleName?.toLowerCase().includes(query);
        const inSub = (q.topicName || q.subheadingName)?.toLowerCase().includes(query);
        if (!inQ && !inOpts && !inExp && !inMod && !inSub) return false;
      }
      return true;
    });
  }, [allQuestions, filterBlock, filterSubject, filterDifficulty, filterStatus, filterTopic, searchQuery]);

  // Keep the selection in sync with what's actually listed.
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const visible = new Set(filteredQuestions.map((q) => q.id));
    const pruned = Array.from(selectedIds).filter((id) => visible.has(id));
    if (pruned.length !== selectedIds.size) setSelectedIds(new Set(pruned));
  }, [filteredQuestions]); // eslint-disable-line react-hooks/exhaustive-deps

  // Any change to the active filters invalidates a pending bulk-delete confirmation,
  // so the count shown in the confirm prompt always matches what's on screen.
  useEffect(() => {
    setBulkDeleteConfirm(false);
  }, [filterBlock, filterModule, filterSubject, filterDifficulty, filterStatus, filterTopic, searchQuery]);

  // Distinct topic names present in the bank, given the other active filters (Block/Subject scoped),
  // used to populate the Topic filter dropdown in the Manage tab.
  const availableTopicNames = useMemo(() => {
    const names = new Set<string>();
    allQuestions.forEach((q) => {
      if (filterBlock !== "all" && q.block !== Number(filterBlock)) return;
      if (filterSubject !== "all" && q.subjectId !== filterSubject) return;
      names.add(q.topicName || q.subheadingName || "General / No topic");
    });
    return Array.from(names).sort();
  }, [allQuestions, filterBlock, filterSubject]);

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5" style={{ borderColor: t.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 26 }}>Admin Panel</h1>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold"
              style={{ backgroundColor: `${t.purple}25`, color: isDark ? "#c4b5fd" : t.purpleStrong }}
            >
              {email ? `Staff: ${email}` : "Editor Mode"}
            </span>
          </div>
          <p style={{ color: t.textMuted, fontSize: 13.5, marginTop: 3 }}>
            Add and manage medical MCQs across any block, module, and subject.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Btn t={t} variant="ghost" onClick={() => navigate("/subjects")}>
            Student View
          </Btn>
          <Btn
            t={t}
            variant="ghost"
            onClick={() => {
              exitAdmin();
              navigate("/");
            }}
          >
            Exit Admin
          </Btn>
        </div>
      </div>

      {/* Main Tab Switcher */}
      <div
        className="flex flex-nowrap gap-1 overflow-x-auto rounded-2xl p-1.5 self-start max-w-full"
        style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, scrollbarWidth: "none" }}
      >
        {ADMIN_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all sm:gap-2 sm:px-5 sm:text-sm"
              style={{
                backgroundColor: active ? t.purpleStrong : "transparent",
                color: active ? "#fff" : t.textMuted,
                boxShadow: active ? `0 2px 8px ${t.purpleStrong}55` : "none",
              }}
            >
              <tab.icon size={15} className="shrink-0" />
              {tab.label}
              {tab.id === "manage_mcq" && manageScopeReady && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.teal }}
                >
                  {allQuestions.length}
                </span>
              )}
              {tab.id === "mcq_reports" && openReports > 0 && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.red }}
                >
                  {openReports}
                </span>
              )}
              {tab.id === "manage_lecture" && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.teal }}
                >
                  {lectures.length}
                </span>
              )}
              {tab.id === "manage_ospe_book" && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.teal }}
                >
                  {ospeBooks.length}
                </span>
              )}
              {tab.id === "manage_study_notes" && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.teal }}
                >
                  {studyNotes.length}
                </span>
              )}
              {tab.id === "manage_past_paper" && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.teal }}
                >
                  {pastPapers.length}
                </span>
              )}
              {tab.id === "site_stats" && (
                <span
                  className="rounded-full px-2 py-0.2 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : t.surface, color: active ? "#fff" : t.teal }}
                >
                  {totalVisits}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Action Notification Toast */}
      {actionNotice && (
        <div
          className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold transition-all shadow-md"
          style={{ backgroundColor: `${t.teal}22`, border: `1.5px solid ${t.teal}`, color: t.teal }}
        >
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="text-xs opacity-75 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: ADD MCQS (BRACKET MODE + TRADITIONAL FORM)                     */}
      {/* ===================================================================== */}
      {activeTab === "add_mcq" && (
        <div className="flex flex-col gap-6">
          {!email && (
            <div
              className="flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-sm"
              style={{ backgroundColor: `${t.red}20`, border: `1.5px solid ${t.red}`, color: t.red }}
            >
              <XCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                You aren't logged in. The admin panel password only unlocks this screen — Firestore also requires
                you to be signed in with an account that has been granted real admin rights. Log in first, then make
                sure that account has run through scripts/setAdminClaim.mjs, or saves below will fail.
              </span>
            </div>
          )}

          {/* Target Classification Card (Block, Module, Subject, Difficulty) */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center justify-between border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <div className="flex items-center gap-2">
                <Layers size={17} color={t.purple} />
                <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Target Assignment (Combine Any Block with Any Module)
                </span>
              </div>
              <span className="text-xs" style={{ color: t.textFaint }}>
                Questions will be dynamically assigned to this Block &amp; Module
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Block Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Target Block
                </label>
                {!isCustomBlock ? (
                  <select
                    value={selectedBlock}
                    onChange={(e) => setSelectedBlock(Number(e.target.value))}
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                      <option key={b} value={b} style={{ backgroundColor: t.surface, color: t.text }}>
                        Block {b}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={customBlockInput}
                    onChange={(e) => setCustomBlockInput(e.target.value)}
                    placeholder="Enter Block #"
                    className="w-full rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
                <button
                  onClick={() => setIsCustomBlock(!isCustomBlock)}
                  className="mt-1 text-[11px] font-bold underline"
                  style={{ color: t.teal }}
                >
                  {isCustomBlock ? "Choose from standard 1–15" : "+ Custom Block #"}
                </button>
              </div>

              {/* 2. Module Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Target Module
                </label>
                {!isCustomModule ? (
                  <select
                    value={selectedModulePreset}
                    onChange={(e) => setSelectedModulePreset(e.target.value)}
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    {MASTER_MODULES.map((m) => (
                      <option key={m.id} value={m.name} style={{ backgroundColor: t.surface, color: t.text }}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={customModuleName}
                    onChange={(e) => setCustomModuleName(e.target.value)}
                    placeholder="e.g. Cardiovascular-I or Clinical Oncology"
                    className="w-full rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
                <button
                  onClick={() => setIsCustomModule(!isCustomModule)}
                  className="mt-1 text-[11px] font-bold underline"
                  style={{ color: t.teal }}
                >
                  {isCustomModule ? "Choose from standard modules" : "+ Type Custom Module Name"}
                </button>
              </div>

              {/* 3. Subject Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Discipline / Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value as SubjectId)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s} style={{ backgroundColor: t.surface, color: t.text }}>
                      {SUBJECT_META[s].label}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px]" style={{ color: t.textFaint }}>
                  {SUBJECT_META[subjectId]?.defaultYear}
                </span>
              </div>

              {/* 4. Difficulty & Publish Toggle */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Difficulty
                </label>
                <div className="flex gap-1.5">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((d) => {
                    const sel = difficulty === d;
                    return (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className="flex-1 rounded-xl py-2 text-xs font-bold capitalize transition-all"
                        style={{
                          backgroundColor: sel ? t.purpleStrong : t.surfaceAlt,
                          color: sel ? "#fff" : t.textMuted,
                          border: `1.5px solid ${sel ? t.purpleStrong : t.border}`,
                        }}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
                <label className="mt-2 flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: t.textMuted }}>
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(e) => setPublishImmediately(e.target.checked)}
                    className="accent-purple-500 rounded"
                  />
                  Publish immediately (Live)
                </label>
              </div>
            </div>

            {/* 5. Topic — MCQ-side 4th level of the hierarchy, scoped to this exact Block + Module + Subject.
                Kept deliberately separate from Lectures' Subheadings (see TopicDoc in types.ts) so the
                two pickers never show or mutate the same list. */}
            <div className="mt-4 border-t pt-4" style={{ borderColor: t.border }}>
              <div className="mb-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  <ListTree size={13} /> Subheading
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={selectedTopic ? selectedTopic.name : newTopicName}
                  onChange={(e) => {
                    setSelectedTopicId("");
                    setNewTopicName(e.target.value);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateTopic()}
                  placeholder="Type a subheading, e.g. Coronary Circulation"
                  className="flex-1 min-w-[200px] rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
                {selectedTopic ? (
                  <button
                    onClick={() => {
                      setSelectedTopicId("");
                      setNewTopicName("");
                    }}
                    className="flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-bold transition-all"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.textMuted }}
                  >
                    <X size={13} /> Clear
                  </button>
                ) : (
                  <Btn t={t} variant="secondary" disabled={!newTopicName.trim() || creatingTopic} onClick={handleCreateTopic}>
                    {creatingTopic ? "Adding\u2026" : "Add"}
                  </Btn>
                )}
              </div>

              {/* Previously used topics in this scope, for quick reuse or removal */}
              {topicsLoading ? (
                <div className="mt-3 flex items-center gap-1.5 text-xs" style={{ color: t.textFaint }}>
                  <Loader2 size={13} className="animate-spin" /> Loading subheadings&hellip;
                </div>
              ) : (
                topics.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {topics.map((s) => (
                      <Pill
                        key={s.id}
                        t={t}
                        tone="teal"
                        active={selectedTopicId === s.id}
                        onClick={() => {
                          setSelectedTopicId(s.id);
                          setNewTopicName("");
                        }}
                      >
                        {s.name}
                        <X
                          size={11}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTopic(s);
                          }}
                        />
                      </Pill>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* Target Summary Pill */}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: t.surfaceAlt }}>
              <span className="font-bold" style={{ color: t.textMuted }}>Adding to:</span>
              <Pill t={t} tone="teal">Block {effectiveBlock}</Pill>
              <Pill t={t} tone="purple">{effectiveModuleName}</Pill>
              <Pill t={t} tone="gold">{SUBJECT_META[subjectId].label}</Pill>
              {selectedTopic && <Pill t={t} tone="muted">{selectedTopic.name}</Pill>}
              <Pill t={t} tone={DIFF_TONE[difficulty] as any}>{difficulty}</Pill>
            </div>
          </Card>

          {/* Mode Switcher: Bracket Mode vs Traditional Form */}
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: t.border }}>
            <div className="flex gap-2">
              <button
                onClick={() => setInputMode("bracket")}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all"
                style={{
                  backgroundColor: inputMode === "bracket" ? t.purpleStrong : t.surfaceAlt,
                  color: inputMode === "bracket" ? "#fff" : t.textMuted,
                  border: `1.5px solid ${inputMode === "bracket" ? t.purpleStrong : t.border}`,
                }}
              >
                <Sparkles size={14} /> Bracket Mode (Live Preview)
              </button>
              <button
                onClick={() => setInputMode("traditional")}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all"
                style={{
                  backgroundColor: inputMode === "traditional" ? t.purpleStrong : t.surfaceAlt,
                  color: inputMode === "traditional" ? "#fff" : t.textMuted,
                  border: `1.5px solid ${inputMode === "traditional" ? t.purpleStrong : t.border}`,
                }}
              >
                <BookOpen size={14} /> Traditional Form Mode
              </button>
            </div>
          </div>

          {/* Status Message */}
          {saveStatus === "success" && (
            <div
              className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-sm"
              style={{ backgroundColor: `${t.green}20`, border: `1.5px solid ${t.green}`, color: t.green }}
            >
              <CheckCircle2 size={18} />
              <span>Successfully saved {savedCount} MCQ{savedCount !== 1 ? "s" : ""} to Block {effectiveBlock} &bull; {effectiveModuleName}!
                {replacedCount > 0 && ` (${replacedCount} older duplicate${replacedCount !== 1 ? "s" : ""} replaced)`}</span>
            </div>
          )}

          {saveStatus === "error" && (
            <div
              className="flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-sm"
              style={{ backgroundColor: `${t.red}20`, border: `1.5px solid ${t.red}`, color: t.red }}
            >
              <XCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{saveWarning || "Failed to save. Please check the format and try again."}</span>
            </div>
          )}

          {/* ----------------------------------------------------------------- */}
          {/* SUB-TAB A: BRACKET MODE (WITH LIVE INTERACTIVE PREVIEW)            */}
          {/* ----------------------------------------------------------------- */}
          {inputMode === "bracket" && (
            <div className="grid gap-6 lg:grid-cols-2 items-start">
              {/* Left Column: Textarea & Guide */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Raw Bracket Input
                  </label>
                  <span className="text-[11px]" style={{ color: t.textMuted }}>
                    Format: <code>[Question ; Opt A | Opt B | *Opt C | Opt D ; Explanation]</code>
                  </span>
                </div>

                <textarea
                  value={bracketText}
                  onChange={(e) => setBracketText(e.target.value)}
                  rows={14}
                  placeholder={`Type or paste your MCQs here...\n\nExample:\n[What is the major extracellular cation? ; Sodium* | Potassium | Calcium | Magnesium ; Sodium (Na+) is the principal cation of the extracellular fluid.]`}
                  className="w-full rounded-2xl p-4 text-xs font-mono outline-none resize-y leading-relaxed"
                  style={{
                    backgroundColor: t.surfaceAlt,
                    border: `1.5px solid ${t.border}`,
                    color: t.text,
                    minHeight: "320px",
                  }}
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono" style={{ color: t.textMuted }}>
                    Parsed: <strong style={{ color: validParsedMCQs.length > 0 ? t.green : t.textFaint }}>{validParsedMCQs.length} valid</strong>
                    {errorParsedMCQs.length > 0 && <span style={{ color: t.red }}> ({errorParsedMCQs.length} errors)</span>}
                  </span>

                  <Btn
                    t={t}
                    icon={Plus}
                    disabled={validParsedMCQs.length === 0}
                    onClick={handleSaveBracket}
                  >
                    Save &amp; {publishImmediately ? "Publish" : "Draft"} ({validParsedMCQs.length} MCQs)
                  </Btn>
                </div>
              </div>

              {/* Right Column: Live Interactive Preview */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Live Preview ({parsedBracketResults.length} Detected)
                  </label>
                  <span className="text-[11px]" style={{ color: t.teal }}>
                    Updates in real-time
                  </span>
                </div>

                <div
                  className="flex flex-col gap-4 rounded-2xl p-4 max-h-[500px] overflow-y-auto"
                  style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
                >
                  {parsedBracketResults.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center gap-2" style={{ color: t.textFaint }}>
                      <HelpCircle size={32} />
                      <p className="text-sm">Type bracket MCQs on the left to see the live preview rendered here.</p>
                      <button
                        onClick={() => setBracketText(SAMPLE_BRACKET_TEMPLATE)}
                        className="text-xs font-bold underline"
                        style={{ color: t.purple }}
                      >
                        Click here to load 3 sample questions
                      </button>
                    </div>
                  ) : (
                    parsedBracketResults.map((item, idx) => {
                      if (item.status === "error") {
                        return (
                          <div
                            key={idx}
                            className="rounded-xl p-3 text-xs"
                            style={{ backgroundColor: `${t.red}15`, border: `1px solid ${t.red}`, color: t.red }}
                          >
                            <div className="flex items-center gap-1.5 font-bold mb-1">
                              <AlertTriangle size={14} /> MCQ #{item.line}: Parse Error
                            </div>
                            <p>{item.message}</p>
                            <div className="mt-1 font-mono text-[10px] opacity-75 truncate">{item.raw}</div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={idx}
                          className="rounded-xl p-4 flex flex-col gap-2.5 transition-all"
                          style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ backgroundColor: `${t.teal}22`, color: t.teal }}>
                              MCQ #{idx + 1} &bull; Ready
                            </span>
                            <Pill t={t} tone={DIFF_TONE[difficulty] as any}>{difficulty}</Pill>
                          </div>

                          <h4 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 14.5 }}>
                            {item.q}
                          </h4>

                          {/* Options List */}
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {item.options?.map((opt, optIdx) => {
                              const isCorrect = optIdx === item.correct;
                              const letter = String.fromCharCode(65 + optIdx);
                              return (
                                <div
                                  key={optIdx}
                                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                                  style={{
                                    backgroundColor: isCorrect ? `${t.green}25` : t.surface,
                                    border: `1.5px solid ${isCorrect ? t.green : t.border}`,
                                    color: isCorrect ? t.green : t.text,
                                  }}
                                >
                                  <span className="font-mono text-[10px] font-bold">{letter}.</span>
                                  <span className="flex-1">{opt}</span>
                                  {isCorrect && <Check size={13} color={t.green} />}
                                </div>
                              );
                            })}
                          </div>

                          {/* Explanation */}
                          {item.explanation && (
                            <div className="rounded-lg p-2.5 text-xs" style={{ backgroundColor: `${t.purple}15`, border: `1px solid ${t.purple}44` }}>
                              <span className="font-bold block mb-0.5" style={{ color: isDark ? "#c4b5fd" : t.purpleStrong }}>
                                Rationale:
                              </span>
                              <p style={{ color: t.textMuted }}>{item.explanation}</p>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------- */}
          {/* SUB-TAB B: TRADITIONAL FORM MODE                                   */}
          {/* ----------------------------------------------------------------- */}
          {inputMode === "traditional" && (
            <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
              <div className="flex flex-col gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Question Prompt / Clinical Stem
                  </label>
                  <textarea
                    value={traditionalQ}
                    onChange={(e) => setTraditionalQ(e.target.value)}
                    rows={3}
                    placeholder="Enter the complete question text..."
                    className="w-full rounded-xl p-3 text-sm outline-none resize-y"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Options (Select the Radio for the Correct Answer)
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {options.map((opt, i) => {
                      const letter = String.fromCharCode(65 + i);
                      const isCorrect = correctOptionIdx === i;
                      return (
                        <div
                          key={i}
                          className="flex items-center gap-2 rounded-xl p-2.5 transition-all"
                          style={{
                            backgroundColor: isCorrect ? `${t.green}18` : t.surfaceAlt,
                            border: `1.5px solid ${isCorrect ? t.green : t.border}`,
                          }}
                        >
                          <input
                            type="radio"
                            name="correctOption"
                            checked={isCorrect}
                            onChange={() => setCorrectOptionIdx(i)}
                            className="accent-emerald-500 h-4 w-4 cursor-pointer"
                          />
                          <span className="font-mono text-xs font-bold">{letter}.</span>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...options];
                              next[i] = e.target.value;
                              setOptions(next);
                            }}
                            placeholder={`Option ${letter}`}
                            className="w-full bg-transparent text-xs font-medium outline-none"
                            style={{ color: t.text }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Clinical Explanation &amp; Rationale
                  </label>
                  <textarea
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    rows={2}
                    placeholder="Explain why the correct answer is right and why distractors are wrong..."
                    className="w-full rounded-xl p-3 text-sm outline-none resize-y"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                  <Btn
                    t={t}
                    variant="ghost"
                    disabled={!isTraditionalValid}
                    onClick={() => handleSaveTraditional(true)}
                  >
                    Save &amp; Add Another
                  </Btn>
                  <Btn
                    t={t}
                    disabled={!isTraditionalValid}
                    onClick={() => handleSaveTraditional(false)}
                  >
                    Save MCQ
                  </Btn>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: MANAGE ALL MCQS & QUESTION BANK (REQUEST 2)                     */}
      {/* ===================================================================== */}
      {activeTab === "manage_mcq" && (
        <div className="flex flex-col gap-6">
          {bankLoadWarning && (
            <div
              className="flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-sm"
              style={{ backgroundColor: `${t.amber}20`, border: `1.5px solid ${t.amber}`, color: t.amber }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>This list may be incomplete. {bankLoadWarning}</span>
            </div>
          )}

          {/* Controls Bar & Filters */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex flex-col gap-4">
              {/* Search input */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search question text, options, module, or explanation..."
                  className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
                <Search size={17} className="absolute left-3.5 top-3.5" color={t.textFaint} />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-3 text-xs opacity-60 hover:opacity-100"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Filter Row */}
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                {/* Block Filter */}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Block
                  </label>
                  <select
                    value={filterBlock}
                    onChange={(e) => setFilterBlock(e.target.value)}
                    className="w-full rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    <option value="all">Select a Block&hellip;</option>
                    {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                      <option key={b} value={b}>Block {b}</option>
                    ))}
                  </select>
                </div>

                {/* Module Filter */}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Module
                  </label>
                  <select
                    value={filterModule}
                    onChange={(e) => setFilterModule(e.target.value)}
                    className="w-full rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    <option value="all">Select a Module&hellip;</option>
                    {MASTER_MODULES.map((m) => (
                      <option key={m.name} value={m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>{m.name}</option>
                    ))}
                  </select>
                </div>

                {/* Subject Filter */}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Subject
                  </label>
                  <select
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="w-full rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    <option value="all">Select a Subject&hellip;</option>
                    {SUBJECT_LIST.map((s) => (
                      <option key={s} value={s}>{SUBJECT_META[s].label}</option>
                    ))}
                  </select>
                </div>

                {/* Difficulty Filter */}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Difficulty
                  </label>
                  <select
                    value={filterDifficulty}
                    onChange={(e) => setFilterDifficulty(e.target.value)}
                    className="w-full rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Status
                  </label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                {/* Subheading Filter */}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Subheading
                  </label>
                  {loadingQuestions ? (
                    <div
                      className="flex w-full items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                      style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.textFaint }}
                    >
                      <Loader2 size={13} className="animate-spin" /> Loading subheadings&hellip;
                    </div>
                  ) : (
                    <select
                      value={filterTopic}
                      onChange={(e) => setFilterTopic(e.target.value)}
                      className="w-full rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                      style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                    >
                      <option value="all">All Subheadings</option>
                      {availableTopicNames.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Results Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold" style={{ color: t.textMuted }}>
              {manageScopeReady
                ? `Showing ${filteredQuestions.length} of ${allQuestions.length} MCQs in this Block \u2022 Module \u2022 Subject`
                : "Pick a Block, Module, and Subject above to load its MCQs"}
            </span>
            <div className="flex items-center gap-3">
              {(filterBlock !== "all" || filterModule !== "all" || filterSubject !== "all" || filterDifficulty !== "all" || filterStatus !== "all" || filterTopic !== "all" || searchQuery) && (
                <button
                  onClick={() => {
                    setFilterBlock("all");
                    setFilterModule("all");
                    setFilterSubject("all");
                    setFilterDifficulty("all");
                    setFilterStatus("all");
                    setFilterTopic("all");
                    setSearchQuery("");
                    setBulkDeleteConfirm(false);
                  }}
                  className="text-xs font-bold underline"
                  style={{ color: t.teal }}
                >
                  Reset All Filters
                </button>
              )}

              {/* Bulk delete — only surfaced once a Subheading is selected, so it's scoped to
                  "delete this subheading's MCQs" rather than an easy way to wipe everything. */}
              {filterTopic !== "all" && filteredQuestions.length > 0 && (
                !bulkDeleteConfirm ? (
                  <button
                    onClick={() => setBulkDeleteConfirm(true)}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all text-red-400 hover:bg-red-500/10"
                    title={`Delete all ${filteredQuestions.length} MCQs in "${filterTopic}"`}
                  >
                    <Trash2 size={13} /> Delete All {filteredQuestions.length} in "{filterTopic}"
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-red-400">
                      Delete {filteredQuestions.length} MCQ{filteredQuestions.length !== 1 ? "s" : ""}? This can't be undone.
                    </span>
                    <button
                      onClick={handleBulkDeleteFiltered}
                      disabled={bulkDeleting}
                      className="rounded-lg px-2.5 py-1 text-xs font-extrabold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {bulkDeleting ? "Deleting\u2026" : "Yes, Delete All"}
                    </button>
                    <button
                      onClick={() => setBulkDeleteConfirm(false)}
                      disabled={bulkDeleting}
                      className="rounded-lg px-2 py-1 text-xs font-bold opacity-75 hover:opacity-100"
                      style={{ color: t.textMuted }}
                    >
                      Cancel
                    </button>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Multi-select action bar (long-press an MCQ to start selecting) */}
          {selectionMode && (
            <div
              className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 shadow-lg"
              style={{ backgroundColor: t.surface, border: `1.5px solid ${t.teal}` }}
            >
              <span className="text-sm font-extrabold" style={{ color: t.text }}>
                {selectedIds.size} selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {!selectedDeleteConfirm ? (
                  <>
                    <button
                      onClick={() => setSelectedIds(new Set(filteredQuestions.map((q) => q.id)))}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-bold"
                      style={{ color: t.teal }}
                    >
                      Select all {filteredQuestions.length}
                    </button>
                    <button
                      onClick={() => setSelectedDeleteConfirm(true)}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold bg-red-600 text-white hover:bg-red-700"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                    <button
                      onClick={clearSelection}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-bold"
                      style={{ color: t.textMuted }}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-xs font-bold text-red-400">
                      Delete {selectedIds.size} MCQ{selectedIds.size !== 1 ? "s" : ""}? Can't be undone.
                    </span>
                    <button
                      onClick={handleDeleteSelected}
                      disabled={bulkDeleting}
                      className="rounded-lg px-3 py-1.5 text-xs font-extrabold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {bulkDeleting ? "Deleting\u2026" : "Yes, Delete"}
                    </button>
                    <button
                      onClick={() => setSelectedDeleteConfirm(false)}
                      disabled={bulkDeleting}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-bold"
                      style={{ color: t.textMuted }}
                    >
                      Back
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Questions List */}
          {!manageScopeReady ? (
            <div className="rounded-2xl p-12 text-center flex flex-col items-center gap-3" style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
              <Search size={32} color={t.textFaint} />
              <p style={{ color: t.textMuted, fontSize: 15 }}>
                Choose a Block, Module, and Subject above. Only that slice of the bank is<br />
                loaded, instead of every MCQ across every block at once.
              </p>
            </div>
          ) : loadingQuestions ? (
            <div className="py-16 text-center">
              <Spinner t={t} size={24} label="Loading question bank\u2026" />
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="rounded-2xl p-12 text-center flex flex-col items-center gap-3" style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
              <Search size={32} color={t.textFaint} />
              <p style={{ color: t.textMuted, fontSize: 15 }}>No questions matched your current filters.</p>
              <Btn t={t} variant="ghost" onClick={() => setActiveTab("add_mcq")}>
                Add New Questions
              </Btn>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredQuestions.map((qItem, idx) => {
                const subjectMeta = SUBJECT_META[qItem.subjectId as keyof typeof SUBJECT_META];
                const isDeletePrompt = deleteConfirmId === qItem.id;
                const isEditing = editingId === qItem.id;
                const isSelected = selectedIds.has(qItem.id);

                return (
                  <div
                    key={qItem.id || idx}
                    className="rounded-2xl p-5 transition-all flex flex-col gap-3 relative"
                    style={{
                      backgroundColor: isSelected ? `${t.teal}14` : t.surface,
                      border: `1.5px solid ${isSelected ? t.teal : t.border}`,
                      WebkitTouchCallout: "none",
                      userSelect: selectionMode ? "none" : undefined,
                      cursor: selectionMode ? "pointer" : undefined,
                    }}
                    onPointerDown={(e) => onCardPointerDown(e, qItem)}
                    onPointerMove={onCardPointerMove}
                    onPointerUp={cancelLongPress}
                    onPointerCancel={cancelLongPress}
                    onPointerLeave={cancelLongPress}
                    onClick={(e) => onCardClick(e, qItem)}
                    onContextMenu={(e) => {
                      if (longPressFired.current || selectionMode) e.preventDefault();
                    }}
                  >
                    {selectionMode && (
                      <div
                        className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full pointer-events-none"
                        style={{
                          backgroundColor: isSelected ? t.teal : "transparent",
                          border: `2px solid ${isSelected ? t.teal : t.textFaint}`,
                          zIndex: 1,
                        }}
                      >
                        {isSelected && <Check size={14} color="#fff" />}
                      </div>
                    )}
                    {/* Top Meta Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: t.border }}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill t={t} tone="teal">Block {qItem.block}</Pill>
                        <Pill t={t} tone="purple">{qItem.moduleName || "General"}</Pill>
                        <Pill t={t} tone="gold">{subjectMeta?.label || qItem.subjectId}</Pill>
                        {qItem.topicName && <Pill t={t} tone="muted">{qItem.topicName}</Pill>}
                        <Pill t={t} tone={DIFF_TONE[qItem.difficulty] as any}>{qItem.difficulty}</Pill>
                        <button
                          onClick={() => handleToggleStatus(qItem)}
                          className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-all"
                          style={{
                            backgroundColor: qItem.status === "published" ? `${t.green}20` : `${t.gold}20`,
                            color: qItem.status === "published" ? t.green : t.gold,
                          }}
                          title="Click to toggle status"
                        >
                          {qItem.status === "published" ? <Eye size={12} /> : <EyeOff size={12} />}
                          {qItem.status === "published" ? "Published" : "Draft"}
                        </button>
                      </div>

                      {/* Actions: Edit, and Delete with confirmation */}
                      <div className="flex items-center gap-2">
                        {!isEditing && !isDeletePrompt && (
                          <button
                            onClick={() => handleStartEdit(qItem)}
                            className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-all"
                            style={{ color: t.purpleStrong }}
                            title="Edit this question"
                          >
                            <Pencil size={14} /> Edit
                          </button>
                        )}
                        {!isDeletePrompt ? (
                          <button
                            onClick={() => setDeleteConfirmId(qItem.id)}
                            disabled={isEditing}
                            className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-all text-red-400 hover:bg-red-500/10 disabled:opacity-30"
                            title="Delete this question"
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-red-400">Confirm delete?</span>
                            <button
                              onClick={() => handleDeleteQuestion(qItem)}
                              className="rounded-lg px-2.5 py-1 text-xs font-extrabold bg-red-600 text-white hover:bg-red-700"
                            >
                              Yes, Delete
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="rounded-lg px-2 py-1 text-xs font-bold opacity-75 hover:opacity-100"
                              style={{ color: t.textMuted }}
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {!isEditing ? (
                      <>
                        {/* Question Stem */}
                        <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16, lineHeight: 1.4 }}>
                          {qItem.q}
                        </h3>

                        {/* Options Grid */}
                        <div className="grid gap-2 sm:grid-cols-2">
                          {qItem.options.map((opt, optIdx) => {
                            const isCorrect = optIdx === qItem.correct;
                            const letter = String.fromCharCode(65 + optIdx);
                            return (
                              <div
                                key={optIdx}
                                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"
                                style={{
                                  backgroundColor: isCorrect ? `${t.green}20` : t.surfaceAlt,
                                  border: `1.5px solid ${isCorrect ? t.green : t.border}`,
                                  color: isCorrect ? t.green : t.text,
                                }}
                              >
                                <span className="font-mono text-[11px] font-bold">{letter}.</span>
                                <span className="flex-1">{opt}</span>
                                {isCorrect && <Check size={14} color={t.green} />}
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation */}
                        {qItem.explanation && (
                          <div className="rounded-xl p-3 text-xs" style={{ backgroundColor: `${t.purple}12`, border: `1px solid ${t.purple}33` }}>
                            <span className="font-bold block mb-1" style={{ color: isDark ? "#c4b5fd" : t.purpleStrong }}>
                              Rationale &amp; High-Yield Concept:
                            </span>
                            <p style={{ color: t.textMuted, lineHeight: 1.5 }}>{qItem.explanation}</p>
                          </div>
                        )}
                      </>
                    ) : (
                      /* --------------------------------------------------- */
                      /* Inline Edit Form                                    */
                      /* --------------------------------------------------- */
                      <div className="flex flex-col gap-4">
                        <div>
                          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                            Question Prompt / Clinical Stem
                          </label>
                          <textarea
                            value={editQ}
                            onChange={(e) => setEditQ(e.target.value)}
                            rows={3}
                            placeholder="Enter the complete question text..."
                            className="w-full rounded-xl p-3 text-sm outline-none resize-y"
                            style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                            Options (Select the Radio for the Correct Answer)
                          </label>
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {editOptions.map((opt, i) => {
                              const letter = String.fromCharCode(65 + i);
                              const isCorrect = editCorrectIdx === i;
                              return (
                                <div
                                  key={i}
                                  className="flex items-center gap-2 rounded-xl p-2.5 transition-all"
                                  style={{
                                    backgroundColor: isCorrect ? `${t.green}18` : t.surfaceAlt,
                                    border: `1.5px solid ${isCorrect ? t.green : t.border}`,
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name={`editCorrectOption-${qItem.id}`}
                                    checked={isCorrect}
                                    onChange={() => setEditCorrectIdx(i)}
                                    className="accent-emerald-500 h-4 w-4 cursor-pointer"
                                  />
                                  <span className="font-mono text-xs font-bold">{letter}.</span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => {
                                      const next = [...editOptions];
                                      next[i] = e.target.value;
                                      setEditOptions(next);
                                    }}
                                    placeholder={`Option ${letter}`}
                                    className="w-full bg-transparent text-xs font-medium outline-none"
                                    style={{ color: t.text }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                              Difficulty
                            </label>
                            <div className="flex gap-2">
                              {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                                <button
                                  key={d}
                                  onClick={() => setEditDifficulty(d)}
                                  className="flex-1 rounded-xl px-3 py-2 text-xs font-bold capitalize transition-all"
                                  style={{
                                    backgroundColor: editDifficulty === d ? `${t.gold}20` : t.surfaceAlt,
                                    border: `1.5px solid ${editDifficulty === d ? t.gold : t.border}`,
                                    color: editDifficulty === d ? t.gold : t.textMuted,
                                  }}
                                >
                                  {d}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Subheading (Topic) — scoped to this question's own Block + Module + Subject */}
                        <div>
                          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                            <ListTree size={13} /> Subheading
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editSelectedTopic ? editSelectedTopic.name : editNewTopicName}
                              onChange={(e) => {
                                setEditSelectedTopicId("");
                                setEditNewTopicName(e.target.value);
                              }}
                              onKeyDown={(e) => e.key === "Enter" && handleCreateEditTopic(qItem)}
                              placeholder="Type a subheading, e.g. Coronary Circulation"
                              className="flex-1 min-w-[200px] rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                              style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                            />
                            {editSelectedTopic ? (
                              <button
                                onClick={() => {
                                  setEditSelectedTopicId("");
                                  setEditNewTopicName("");
                                }}
                                className="flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-bold transition-all"
                                style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.textMuted }}
                              >
                                <X size={13} /> Clear
                              </button>
                            ) : (
                              <Btn
                                t={t}
                                variant="secondary"
                                disabled={!editNewTopicName.trim() || editCreatingTopic}
                                onClick={() => handleCreateEditTopic(qItem)}
                              >
                                {editCreatingTopic ? "Adding\u2026" : "Add"}
                              </Btn>
                            )}
                          </div>

                          {/* Previously used subheadings in this scope, for quick reuse or removal */}
                          {editTopicsLoading ? (
                            <div className="mt-3 flex items-center gap-1.5 text-xs" style={{ color: t.textFaint }}>
                              <Loader2 size={13} className="animate-spin" /> Loading subheadings&hellip;
                            </div>
                          ) : (
                            editTopics.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {editTopics.map((s) => (
                                  <Pill
                                    key={s.id}
                                    t={t}
                                    tone="teal"
                                    active={editSelectedTopicId === s.id}
                                    onClick={() => {
                                      setEditSelectedTopicId(s.id);
                                      setEditNewTopicName("");
                                    }}
                                  >
                                    {s.name}
                                    <X
                                      size={11}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteEditTopic(qItem, s);
                                      }}
                                    />
                                  </Pill>
                                ))}
                              </div>
                            )
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                            Clinical Explanation &amp; Rationale
                          </label>
                          <textarea
                            value={editExplanation}
                            onChange={(e) => setEditExplanation(e.target.value)}
                            rows={2}
                            placeholder="Explain why the correct answer is right and why distractors are wrong..."
                            className="w-full rounded-xl p-3 text-sm outline-none resize-y"
                            style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                          />
                        </div>

                        {editError && (
                          <p className="text-xs font-semibold" style={{ color: t.red }}>{editError}</p>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                          <Btn t={t} variant="ghost" onClick={handleCancelEdit} disabled={editSaving}>
                            Cancel
                          </Btn>
                          <Btn
                            t={t}
                            icon={editSaving ? Loader2 : Save}
                            spin={editSaving}
                            disabled={!isEditValid || editSaving}
                            onClick={() => handleSaveEdit(qItem)}
                          >
                            {editSaving ? "Saving\u2026" : "Save Changes"}
                          </Btn>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: ADD LECTURE                                                    */}
      {/* ===================================================================== */}
      {activeTab === "add_lecture" && (
        <div className="flex flex-col gap-6">
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center justify-between border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <div className="flex items-center gap-2">
                <Layers size={17} color={t.purple} />
                <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Target Assignment (Combine Any Block with Any Module)
                </span>
              </div>
              <span className="text-xs" style={{ color: t.textFaint }}>
                Lectures follow the same Block &rarr; Subheading scaffold as MCQs
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* 1. Block Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Target Block
                </label>
                {!isCustomLectureBlock ? (
                  <select
                    value={lectureBlock}
                    onChange={(e) => setLectureBlock(Number(e.target.value))}
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                      <option key={b} value={b} style={{ backgroundColor: t.surface, color: t.text }}>
                        Block {b}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={customLectureBlockInput}
                    onChange={(e) => setCustomLectureBlockInput(e.target.value)}
                    placeholder="Enter Block #"
                    className="w-full rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
                <button
                  onClick={() => setIsCustomLectureBlock(!isCustomLectureBlock)}
                  className="mt-1 text-[11px] font-bold underline"
                  style={{ color: t.teal }}
                >
                  {isCustomLectureBlock ? "Choose from standard 1–15" : "+ Custom Block #"}
                </button>
              </div>

              {/* 2. Module Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Target Module
                </label>
                {!isCustomLectureModule ? (
                  <select
                    value={lectureModulePreset}
                    onChange={(e) => setLectureModulePreset(e.target.value)}
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    {MASTER_MODULES.map((m) => (
                      <option key={m.id} value={m.name} style={{ backgroundColor: t.surface, color: t.text }}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={customLectureModuleName}
                    onChange={(e) => setCustomLectureModuleName(e.target.value)}
                    placeholder="e.g. Cardiovascular-I"
                    className="w-full rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
                <button
                  onClick={() => setIsCustomLectureModule(!isCustomLectureModule)}
                  className="mt-1 text-[11px] font-bold underline"
                  style={{ color: t.teal }}
                >
                  {isCustomLectureModule ? "Choose from standard modules" : "+ Type Custom Module Name"}
                </button>
              </div>

              {/* 3. Subject Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Discipline / Subject
                </label>
                <select
                  value={lectureSubjectId}
                  onChange={(e) => setLectureSubjectId(e.target.value as SubjectId)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s} style={{ backgroundColor: t.surface, color: t.text }}>
                      {SUBJECT_META[s].label}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px]" style={{ color: t.textFaint }}>
                  {SUBJECT_META[lectureSubjectId]?.defaultYear}
                </span>
              </div>
            </div>

            {/* 4. Subheading — 4th level of the hierarchy, scoped to this exact Block + Module + Subject */}
            <div className="mt-4 border-t pt-4" style={{ borderColor: t.border }}>
              <div className="mb-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  <ListTree size={13} /> Subheading
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={selectedLectureSubheading ? selectedLectureSubheading.name : newLectureSubheadingName}
                  onChange={(e) => {
                    setSelectedLectureSubheadingId("");
                    setNewLectureSubheadingName(e.target.value);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateLectureSubheading()}
                  placeholder="Type a subheading, e.g. Coronary Circulation"
                  className="flex-1 min-w-[200px] rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
                {selectedLectureSubheading ? (
                  <button
                    onClick={() => {
                      setSelectedLectureSubheadingId("");
                      setNewLectureSubheadingName("");
                    }}
                    className="flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-bold transition-all"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.textMuted }}
                  >
                    <X size={13} /> Clear
                  </button>
                ) : (
                  <Btn t={t} variant="secondary" disabled={!newLectureSubheadingName.trim() || creatingLectureSubheading} onClick={handleCreateLectureSubheading}>
                    {creatingLectureSubheading ? "Adding\u2026" : "Add"}
                  </Btn>
                )}
              </div>

              {lectureSubheadingsLoading ? (
                <div className="mt-3 flex items-center gap-1.5 text-xs" style={{ color: t.textFaint }}>
                  <Loader2 size={13} className="animate-spin" /> Loading subheadings&hellip;
                </div>
              ) : (
                lectureSubheadings.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {lectureSubheadings.map((s) => (
                      <Pill
                        key={s.id}
                        t={t}
                        tone="teal"
                        active={selectedLectureSubheadingId === s.id}
                        onClick={() => {
                          setSelectedLectureSubheadingId(s.id);
                          setNewLectureSubheadingName("");
                        }}
                      >
                        {s.name}
                      </Pill>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* Target Summary Pill */}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: t.surfaceAlt }}>
              <span className="font-bold" style={{ color: t.textMuted }}>Adding to:</span>
              <Pill t={t} tone="teal">Block {effectiveLectureBlock}</Pill>
              <Pill t={t} tone="purple">{effectiveLectureModuleName}</Pill>
              <Pill t={t} tone="gold">{SUBJECT_META[lectureSubjectId].label}</Pill>
              {selectedLectureSubheading && <Pill t={t} tone="muted">{selectedLectureSubheading.name}</Pill>}
            </div>
          </Card>

          {/* Lecture Details Card */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center gap-2 border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <Youtube size={17} color={t.purple} />
              <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>Lecture Details</span>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Lecture Title
                </label>
                <input
                  type="text"
                  value={lectureTitle}
                  onChange={(e) => setLectureTitle(e.target.value)}
                  placeholder="e.g. Cardiac Cycle Explained"
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  YouTube Link
                </label>
                <input
                  type="text"
                  value={lectureUrl}
                  onChange={(e) => setLectureUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
                {lectureUrl.trim() && !toYouTubeEmbedUrl(lectureUrl) && (
                  <span className="mt-1 block text-[11px] font-bold" style={{ color: t.gold }}>
                    Couldn't recognize that as a YouTube link — paste the full video URL.
                  </span>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Description (optional)
                </label>
                <textarea
                  value={lectureDescription}
                  onChange={(e) => setLectureDescription(e.target.value)}
                  placeholder="What this lecture covers..."
                  rows={3}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none resize-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: t.textMuted }}>
                <input
                  type="checkbox"
                  checked={lecturePublishImmediately}
                  onChange={(e) => setLecturePublishImmediately(e.target.checked)}
                  className="accent-purple-500 rounded"
                />
                Publish immediately (Live)
              </label>

              {lectureSaveStatus === "success" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.green}20`, color: t.green }}>
                  <CheckCircle2 size={16} /> Lecture saved to Firestore!
                </div>
              )}
              {lectureSaveStatus === "success-local" && (
                <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{lectureSaveWarning}</span>
                </div>
              )}
              {lectureSaveStatus === "error" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.red}20`, color: t.red }}>
                  <XCircle size={16} /> Failed to save lecture. Try again.
                </div>
              )}

              <Btn t={t} disabled={!isLectureValid} onClick={handleSaveLecture}>
                Save Lecture
              </Btn>
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MANAGE LECTURES                                                */}
      {/* ===================================================================== */}
      {activeTab === "manage_lecture" && (
        <div className="flex flex-col gap-5">
          {lectureBankWarning && (
            <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
              <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{lectureBankWarning}</span>
            </div>
          )}

          {/* Filters */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" color={t.textFaint} />
                <input
                  type="text"
                  value={lectureSearchQuery}
                  onChange={(e) => setLectureSearchQuery(e.target.value)}
                  placeholder="Search lectures by title, description, module, subheading..."
                  className="w-full rounded-xl py-2.5 pl-9 pr-3 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={lectureFilterBlock}
                  onChange={(e) => setLectureFilterBlock(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Blocks</option>
                  {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                    <option key={b} value={b}>Block {b}</option>
                  ))}
                </select>
                <select
                  value={lectureFilterSubject}
                  onChange={(e) => setLectureFilterSubject(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Subjects</option>
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s}>{SUBJECT_META[s].label}</option>
                  ))}
                </select>
                <select
                  value={lectureFilterStatus}
                  onChange={(e) => setLectureFilterStatus(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </Card>

          {loadingLectures ? (
            <div className="flex items-center justify-center py-16">
              <Spinner t={t} size={22} label="Loading lectures\u2026" />
            </div>
          ) : filteredLectures.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl p-10 text-center"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px dashed ${t.border}` }}
            >
              <Youtube size={22} color={t.textFaint} />
              <p className="text-sm font-semibold" style={{ color: t.textMuted }}>No lectures match these filters.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredLectures.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <Pill t={t} tone="teal">Block {l.block}</Pill>
                      <Pill t={t} tone="purple">{l.moduleName}</Pill>
                      <Pill t={t} tone="gold">{SUBJECT_META[l.subjectId as SubjectId]?.label || l.subjectId}</Pill>
                      {l.subheadingName && <Pill t={t} tone="muted">{l.subheadingName}</Pill>}
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: l.status === "published" ? `${t.green}20` : `${t.textFaint}20`,
                          color: l.status === "published" ? t.green : t.textFaint,
                        }}
                      >
                        {l.status === "published" ? "Published" : "Draft"}
                      </span>
                    </div>
                    <h4 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>{l.title}</h4>
                    {l.description && (
                      <p className="mt-0.5 text-xs" style={{ color: t.textMuted }}>{l.description}</p>
                    )}
                    <a
                      href={l.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex w-fit items-center gap-1 text-[11px] font-bold hover:opacity-80"
                      style={{ color: t.teal }}
                    >
                      Watch on YouTube <ExternalLink size={11} />
                    </a>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => handleToggleLectureStatus(l)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
                      title={l.status === "published" ? "Unpublish" : "Publish"}
                    >
                      {l.status === "published" ? <EyeOff size={15} color={t.textMuted} /> : <Eye size={15} color={t.green} />}
                    </button>
                    <button
                      onClick={() => handleDeleteLecture(l)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${t.red}15`, border: `1.5px solid ${t.red}40` }}
                      title="Delete lecture"
                    >
                      <Trash2 size={15} color={t.red} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: ADD OSPE MATERIAL                                                  */}
      {/* ===================================================================== */}
      {activeTab === "add_ospe_book" && (
        <div className="flex flex-col gap-6">
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center gap-2 border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <BookMarked size={17} color={t.purple} />
              <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>OSPE Material Details</span>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Discipline / Subject
                </label>
                <select
                  value={ospeSubjectId}
                  onChange={(e) => setOspeSubjectId(e.target.value as SubjectId)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s} style={{ backgroundColor: t.surface, color: t.text }}>
                      {SUBJECT_META[s].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Book Title
                </label>
                <input
                  type="text"
                  value={ospeTitle}
                  onChange={(e) => setOspeTitle(e.target.value)}
                  placeholder="e.g. Gross Anatomy OSPE Guide"
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Google Drive Link
                </label>
                <input
                  type="text"
                  value={ospeDriveUrl}
                  onChange={(e) => setOspeDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
                <span className="mt-1 block text-[11px]" style={{ color: t.textFaint }}>
                  Set the file's sharing to "Anyone with the link" in Google Drive so students can open it.
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Description (optional)
                </label>
                <textarea
                  value={ospeDescription}
                  onChange={(e) => setOspeDescription(e.target.value)}
                  placeholder="What this book covers..."
                  rows={3}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none resize-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: t.textMuted }}>
                <input
                  type="checkbox"
                  checked={ospePublishImmediately}
                  onChange={(e) => setOspePublishImmediately(e.target.checked)}
                  className="accent-purple-500 rounded"
                />
                Publish immediately (Live)
              </label>

              {ospeSaveStatus === "success" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.green}20`, color: t.green }}>
                  <CheckCircle2 size={16} /> OSPE Material saved to Firestore!
                </div>
              )}
              {ospeSaveStatus === "success-local" && (
                <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{ospeSaveWarning}</span>
                </div>
              )}
              {ospeSaveStatus === "error" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.red}20`, color: t.red }}>
                  <XCircle size={16} /> Failed to save OSPE Material. Try again.
                </div>
              )}

              <Btn t={t} disabled={!isOspeValid} onClick={handleSaveOspeBook}>
                Save OSPE Material
              </Btn>
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: MANAGE OSPE MATERIAL                                              */}
      {/* ===================================================================== */}
      {activeTab === "manage_ospe_book" && (
        <div className="flex flex-col gap-5">
          {ospeBankWarning && (
            <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
              <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{ospeBankWarning}</span>
            </div>
          )}

          {/* Filters */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" color={t.textFaint} />
                <input
                  type="text"
                  value={ospeSearchQuery}
                  onChange={(e) => setOspeSearchQuery(e.target.value)}
                  placeholder="Search OSPE Material by title or description..."
                  className="w-full rounded-xl py-2.5 pl-9 pr-3 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={ospeFilterSubject}
                  onChange={(e) => setOspeFilterSubject(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Subjects</option>
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s}>{SUBJECT_META[s].label}</option>
                  ))}
                </select>
                <select
                  value={ospeFilterStatus}
                  onChange={(e) => setOspeFilterStatus(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </Card>

          {loadingOspeBooks ? (
            <div className="flex items-center justify-center py-16">
              <Spinner t={t} size={22} label="Loading OSPE Material\u2026" />
            </div>
          ) : filteredOspeBooks.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl p-10 text-center"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px dashed ${t.border}` }}
            >
              <Library size={22} color={t.textFaint} />
              <p className="text-sm font-semibold" style={{ color: t.textMuted }}>No OSPE Material matches these filters.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredOspeBooks.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <Pill t={t} tone="gold">{SUBJECT_META[b.subjectId as SubjectId]?.label || b.subjectId}</Pill>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: b.status === "published" ? `${t.green}20` : `${t.textFaint}20`,
                          color: b.status === "published" ? t.green : t.textFaint,
                        }}
                      >
                        {b.status === "published" ? "Published" : "Draft"}
                      </span>
                    </div>
                    <h4 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>{b.title}</h4>
                    {b.description && (
                      <p className="mt-0.5 text-xs" style={{ color: t.textMuted }}>{b.description}</p>
                    )}
                    <a
                      href={b.driveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex w-fit items-center gap-1 text-[11px] font-bold hover:opacity-80"
                      style={{ color: t.teal }}
                    >
                      Open in Google Drive <ExternalLink size={11} />
                    </a>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => handleToggleOspeBookStatus(b)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
                      title={b.status === "published" ? "Unpublish" : "Publish"}
                    >
                      {b.status === "published" ? <EyeOff size={15} color={t.textMuted} /> : <Eye size={15} color={t.green} />}
                    </button>
                    <button
                      onClick={() => handleDeleteOspeBook(b)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${t.red}15`, border: `1.5px solid ${t.red}40` }}
                      title="Delete OSPE Material"
                    >
                      <Trash2 size={15} color={t.red} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 7: ADD STUDY NOTES (Block -> Module -> Subject scoped)            */}
      {/* ===================================================================== */}
      {activeTab === "add_study_notes" && (
        <div className="flex flex-col gap-6">
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center justify-between border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <div className="flex items-center gap-2">
                <Layers size={17} color={t.purple} />
                <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Target Assignment (Combine Any Block with Any Module)
                </span>
              </div>
              <span className="text-xs" style={{ color: t.textFaint }}>
                Study Notes follow the same Block &rarr; Module &rarr; Subject scaffold as MCQs &amp; Lectures
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* 1. Block Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Target Block
                </label>
                {!isCustomStudyNoteBlock ? (
                  <select
                    value={studyNoteBlock}
                    onChange={(e) => setStudyNoteBlock(Number(e.target.value))}
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                      <option key={b} value={b} style={{ backgroundColor: t.surface, color: t.text }}>
                        Block {b}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={customStudyNoteBlockInput}
                    onChange={(e) => setCustomStudyNoteBlockInput(e.target.value)}
                    placeholder="Enter Block #"
                    className="w-full rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
                <button
                  onClick={() => setIsCustomStudyNoteBlock(!isCustomStudyNoteBlock)}
                  className="mt-1 text-[11px] font-bold underline"
                  style={{ color: t.teal }}
                >
                  {isCustomStudyNoteBlock ? "Choose from standard 1–15" : "+ Custom Block #"}
                </button>
              </div>

              {/* 2. Module Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Target Module
                </label>
                {!isCustomStudyNoteModule ? (
                  <select
                    value={studyNoteModulePreset}
                    onChange={(e) => setStudyNoteModulePreset(e.target.value)}
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  >
                    {MASTER_MODULES.map((m) => (
                      <option key={m.id} value={m.name} style={{ backgroundColor: t.surface, color: t.text }}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={customStudyNoteModuleName}
                    onChange={(e) => setCustomStudyNoteModuleName(e.target.value)}
                    placeholder="e.g. Cardiovascular-I"
                    className="w-full rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
                <button
                  onClick={() => setIsCustomStudyNoteModule(!isCustomStudyNoteModule)}
                  className="mt-1 text-[11px] font-bold underline"
                  style={{ color: t.teal }}
                >
                  {isCustomStudyNoteModule ? "Choose from standard modules" : "+ Type Custom Module Name"}
                </button>
              </div>

              {/* 3. Subject Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Discipline / Subject
                </label>
                <select
                  value={studyNoteSubjectId}
                  onChange={(e) => setStudyNoteSubjectId(e.target.value as SubjectId)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s} style={{ backgroundColor: t.surface, color: t.text }}>
                      {SUBJECT_META[s].label}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px]" style={{ color: t.textFaint }}>
                  {SUBJECT_META[studyNoteSubjectId]?.defaultYear}
                </span>
              </div>
            </div>

            {/* Target Summary Pill */}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: t.surfaceAlt }}>
              <span className="font-bold" style={{ color: t.textMuted }}>Adding to:</span>
              <Pill t={t} tone="teal">Block {effectiveStudyNoteBlock}</Pill>
              <Pill t={t} tone="purple">{effectiveStudyNoteModuleName}</Pill>
              <Pill t={t} tone="gold">{SUBJECT_META[studyNoteSubjectId].label}</Pill>
            </div>
          </Card>

          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center gap-2 border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <GraduationCap size={17} color={t.purple} />
              <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>Study Note Details</span>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Title
                </label>
                <input
                  type="text"
                  value={studyNoteTitle}
                  onChange={(e) => setStudyNoteTitle(e.target.value)}
                  placeholder="e.g. Cardiovascular Physiology — High-Yield Notes"
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Google Drive Link
                </label>
                <input
                  type="text"
                  value={studyNoteDriveUrl}
                  onChange={(e) => setStudyNoteDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
                <span className="mt-1 block text-[11px]" style={{ color: t.textFaint }}>
                  Set the file's sharing to "Anyone with the link" in Google Drive so students can open it.
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Description (optional)
                </label>
                <textarea
                  value={studyNoteDescription}
                  onChange={(e) => setStudyNoteDescription(e.target.value)}
                  placeholder="What this book/note covers..."
                  rows={3}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none resize-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: t.textMuted }}>
                <input
                  type="checkbox"
                  checked={studyNotePublishImmediately}
                  onChange={(e) => setStudyNotePublishImmediately(e.target.checked)}
                  className="accent-purple-500 rounded"
                />
                Publish immediately (Live)
              </label>

              {studyNoteSaveStatus === "success" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.green}20`, color: t.green }}>
                  <CheckCircle2 size={16} /> Study Note saved to Firestore!
                </div>
              )}
              {studyNoteSaveStatus === "success-local" && (
                <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{studyNoteSaveWarning}</span>
                </div>
              )}
              {studyNoteSaveStatus === "error" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.red}20`, color: t.red }}>
                  <XCircle size={16} /> Failed to save Study Note. Try again.
                </div>
              )}

              <Btn t={t} disabled={!isStudyNoteValid} onClick={handleSaveStudyNote}>
                Save Study Note
              </Btn>
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 8: MANAGE STUDY NOTES                                             */}
      {/* ===================================================================== */}
      {activeTab === "manage_study_notes" && (
        <div className="flex flex-col gap-5">
          {studyNotesBankWarning && (
            <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
              <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{studyNotesBankWarning}</span>
            </div>
          )}

          {/* Filters */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" color={t.textFaint} />
                <input
                  type="text"
                  value={studyNoteSearchQuery}
                  onChange={(e) => setStudyNoteSearchQuery(e.target.value)}
                  placeholder="Search Study Notes by title, description, or module..."
                  className="w-full rounded-xl py-2.5 pl-9 pr-3 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={studyNoteFilterBlock}
                  onChange={(e) => setStudyNoteFilterBlock(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Blocks</option>
                  {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                    <option key={b} value={b}>Block {b}</option>
                  ))}
                </select>
                <select
                  value={studyNoteFilterSubject}
                  onChange={(e) => setStudyNoteFilterSubject(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Subjects</option>
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s}>{SUBJECT_META[s].label}</option>
                  ))}
                </select>
                <select
                  value={studyNoteFilterStatus}
                  onChange={(e) => setStudyNoteFilterStatus(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </Card>

          {loadingStudyNotes ? (
            <div className="flex items-center justify-center py-16">
              <Spinner t={t} size={22} label="Loading Study Notes\u2026" />
            </div>
          ) : filteredStudyNotes.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl p-10 text-center"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px dashed ${t.border}` }}
            >
              <FolderTree size={22} color={t.textFaint} />
              <p className="text-sm font-semibold" style={{ color: t.textMuted }}>No Study Notes match these filters.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredStudyNotes.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <Pill t={t} tone="teal">Block {n.block}</Pill>
                      <Pill t={t} tone="purple">{n.moduleName}</Pill>
                      <Pill t={t} tone="gold">{SUBJECT_META[n.subjectId as SubjectId]?.label || n.subjectId}</Pill>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: n.status === "published" ? `${t.green}20` : `${t.textFaint}20`,
                          color: n.status === "published" ? t.green : t.textFaint,
                        }}
                      >
                        {n.status === "published" ? "Published" : "Draft"}
                      </span>
                    </div>
                    <h4 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>{n.title}</h4>
                    {n.description && (
                      <p className="mt-0.5 text-xs" style={{ color: t.textMuted }}>{n.description}</p>
                    )}
                    <a
                      href={n.driveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex w-fit items-center gap-1 text-[11px] font-bold hover:opacity-80"
                      style={{ color: t.teal }}
                    >
                      Open in Google Drive <ExternalLink size={11} />
                    </a>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => handleToggleStudyNoteStatus(n)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
                      title={n.status === "published" ? "Unpublish" : "Publish"}
                    >
                      {n.status === "published" ? <EyeOff size={15} color={t.textMuted} /> : <Eye size={15} color={t.green} />}
                    </button>
                    <button
                      onClick={() => handleDeleteStudyNote(n)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${t.red}15`, border: `1.5px solid ${t.red}40` }}
                      title="Delete Study Note"
                    >
                      <Trash2 size={15} color={t.red} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: ADD PAST PAPER (Block -> Module -> Subject -> Subheading)          */}
      {/* ===================================================================== */}
      {activeTab === "add_past_paper" && (
        <div className="flex flex-col gap-6">
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center justify-between border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <div className="flex items-center gap-2">
                <FileStack size={17} color={t.purple} />
                <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Where does this paper go?
                </span>
              </div>
              <span className="text-xs" style={{ color: t.textFaint }}>
                Block &rarr; Subject
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  1 &middot; Block
                </label>
                <select
                  value={pastPaperBlock}
                  onChange={(e) => setPastPaperBlock(Number(e.target.value))}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                    <option key={b} value={b} style={{ backgroundColor: t.surface, color: t.text }}>
                      Block {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  2 &middot; Subject
                </label>
                <select
                  value={pastPaperTopicName}
                  onChange={(e) => setPastPaperTopicName(e.target.value)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${pastPaperTopicName.trim() ? t.border : t.red}`, color: pastPaperTopicName.trim() ? t.text : t.textFaint }}
                >
                  <option value="" style={{ backgroundColor: t.surface, color: t.textFaint }}>Select a subject</option>
                  {SUBJECT_LIST.map((id) => (
                    <option key={id} value={SUBJECT_META[id].label} style={{ backgroundColor: t.surface, color: t.text }}>
                      {SUBJECT_META[id].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Target Summary Pill */}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: t.surfaceAlt }}>
              <span className="font-bold" style={{ color: t.textMuted }}>Adding to:</span>
              <Pill t={t} tone="teal">Block {pastPaperBlock}</Pill>
              <Pill t={t} tone="green">{pastPaperTopicName.trim() || "— pick a subject"}</Pill>
            </div>
          </Card>

          {/* Input Method Switcher: Google Drive Link vs Manual MCQs (bracket format) */}
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: t.border }}>
            <div className="flex gap-2">
              <button
                onClick={() => setPastPaperInputMode("drive")}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all"
                style={{
                  backgroundColor: pastPaperInputMode === "drive" ? t.purpleStrong : t.surfaceAlt,
                  color: pastPaperInputMode === "drive" ? "#fff" : t.textMuted,
                  border: `1.5px solid ${pastPaperInputMode === "drive" ? t.purpleStrong : t.border}`,
                }}
              >
                <Link2 size={14} /> Google Drive Link
              </button>
              <button
                onClick={() => setPastPaperInputMode("mcqs")}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all"
                style={{
                  backgroundColor: pastPaperInputMode === "mcqs" ? t.purpleStrong : t.surfaceAlt,
                  color: pastPaperInputMode === "mcqs" ? "#fff" : t.textMuted,
                  border: `1.5px solid ${pastPaperInputMode === "mcqs" ? t.purpleStrong : t.border}`,
                }}
              >
                <ListChecks size={14} /> Manual MCQs
              </button>
            </div>
          </div>

          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-center gap-2 border-b pb-3 mb-4" style={{ borderColor: t.border }}>
              <FileStack size={17} color={t.purple} />
              <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>Past Paper Details</span>
            </div>

            <div className="flex flex-col gap-4">
              {pastPaperInputMode === "drive" ? (
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    Google Drive Link
                  </label>
                  <input
                    type="text"
                    value={pastPaperDriveUrl}
                    onChange={(e) => setPastPaperDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                    className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                  <span className="mt-1 block text-[11px]" style={{ color: t.textFaint }}>
                    Set the file's sharing to "Anyone with the link" in Google Drive so students can open it.
                  </span>
                </div>
              ) : (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                      MCQs (Bracket Format)
                    </label>
                    <span className="text-[11px]" style={{ color: t.textMuted }}>
                      Format: <code>[Question ; Opt A | Opt B | *Opt C | Opt D ; Explanation]</code>
                    </span>
                  </div>
                  <textarea
                    value={pastPaperBracketText}
                    onChange={(e) => setPastPaperBracketText(e.target.value)}
                    rows={10}
                    placeholder={`Type or paste this paper's MCQs here...\n\nExample:\n[What is the major extracellular cation? ; Sodium* | Potassium | Calcium | Magnesium ; Sodium (Na+) is the principal cation of the extracellular fluid.]`}
                    className="w-full rounded-2xl p-4 text-xs font-mono outline-none resize-y leading-relaxed"
                    style={{
                      backgroundColor: t.surfaceAlt,
                      border: `1.5px solid ${t.border}`,
                      color: t.text,
                      minHeight: "220px",
                    }}
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono" style={{ color: t.textMuted }}>
                      Parsed: <strong style={{ color: validPastPaperMCQs.length > 0 ? t.green : t.textFaint }}>{validPastPaperMCQs.length} valid</strong>
                      {errorPastPaperMCQs.length > 0 && <span style={{ color: t.red }}> ({errorPastPaperMCQs.length} errors)</span>}
                    </span>
                  </div>
                  {errorPastPaperMCQs.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {errorPastPaperMCQs.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl p-2.5 text-xs"
                          style={{ backgroundColor: `${t.red}15`, border: `1px solid ${t.red}`, color: t.red }}
                        >
                          <div className="flex items-center gap-1.5 font-bold mb-0.5">
                            <AlertTriangle size={13} /> MCQ #{item.line}: Parse Error
                          </div>
                          <p>{item.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                  Description (optional)
                </label>
                <textarea
                  value={pastPaperDescription}
                  onChange={(e) => setPastPaperDescription(e.target.value)}
                  placeholder="e.g. Annual exam, 2024 — with marking scheme"
                  rows={3}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none resize-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: t.textMuted }}>
                <input
                  type="checkbox"
                  checked={pastPaperPublishImmediately}
                  onChange={(e) => setPastPaperPublishImmediately(e.target.checked)}
                  className="accent-purple-500 rounded"
                />
                Publish immediately (Live)
              </label>

              {pastPaperSaveStatus === "success" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.green}20`, color: t.green }}>
                  <CheckCircle2 size={16} /> Past Paper saved to Firestore!
                </div>
              )}
              {pastPaperSaveStatus === "success-local" && (
                <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{pastPaperSaveWarning}</span>
                </div>
              )}
              {pastPaperSaveStatus === "error" && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ backgroundColor: `${t.red}20`, color: t.red }}>
                  <XCircle size={16} /> Failed to save Past Paper. Try again.
                </div>
              )}

              <Btn t={t} disabled={!isPastPaperValid} onClick={handleSavePastPaper}>
                {pastPaperInputMode === "mcqs" ? `Save Past Paper (${validPastPaperMCQs.length} MCQs)` : "Save Past Paper"}
              </Btn>
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: MANAGE PAST PAPERS                                                */}
      {/* ===================================================================== */}
      {activeTab === "manage_past_paper" && (
        <div className="flex flex-col gap-5">
          {pastPaperBankWarning && (
            <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold" style={{ backgroundColor: `${t.gold}20`, color: t.gold }}>
              <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{pastPaperBankWarning}</span>
            </div>
          )}

          {/* Filters */}
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" color={t.textFaint} />
                <input
                  type="text"
                  value={pastPaperSearchQuery}
                  onChange={(e) => setPastPaperSearchQuery(e.target.value)}
                  placeholder="Search Past Papers by title or description..."
                  className="w-full rounded-xl py-2.5 pl-9 pr-3 text-sm font-semibold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={pastPaperFilterBlock}
                  onChange={(e) => setPastPaperFilterBlock(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Blocks</option>
                  {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => (
                    <option key={b} value={b}>Block {b}</option>
                  ))}
                </select>
                <select
                  value={pastPaperFilterTopic}
                  onChange={(e) => setPastPaperFilterTopic(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Subheadings</option>
                  {Array.from(
                    new Set(
                      pastPapers
                        .filter((p) => pastPaperFilterBlock === "all" || p.block === Number(pastPaperFilterBlock))
                        .map((p) => (p.topicName || "").trim())
                        .filter(Boolean)
                    )
                  )
                    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
                    .map((sh) => (
                      <option key={sh} value={sh}>{sh}</option>
                    ))}
                </select>
                <select
                  value={pastPaperFilterStatus}
                  onChange={(e) => setPastPaperFilterStatus(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </Card>

          {loadingPastPapers ? (
            <div className="flex items-center justify-center py-16">
              <Spinner t={t} size={22} label="Loading Past Papers\u2026" />
            </div>
          ) : filteredPastPapers.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl p-10 text-center"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px dashed ${t.border}` }}
            >
              <Archive size={22} color={t.textFaint} />
              <p className="text-sm font-semibold" style={{ color: t.textMuted }}>No Past Papers match these filters.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredPastPapers.map((p) => editingPastPaperId === p.id ? (
                <PastPaperEditor
                  key={p.id}
                  paper={p}
                  t={t}
                  onClose={() => setEditingPastPaperId(null)}
                  onNotice={(msg) => {
                    setActionNotice(msg);
                    setTimeout(() => setActionNotice(null), 3500);
                  }}
                />
              ) : (
                <div
                  key={p.id}
                  className="flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <Pill t={t} tone="teal">Block {p.block}</Pill>
                      {p.topicName?.trim() && <Pill t={t} tone="green">{p.topicName}</Pill>}
                      {!p.topicName?.trim() && (
                        <span
                          className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: `${t.red}18`, color: t.red }}
                          title="Hidden from students until a subheading is set"
                        >
                          <AlertTriangle size={10} /> Needs a subheading
                        </span>
                      )}
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: p.status === "published" ? `${t.green}20` : `${t.textFaint}20`,
                          color: p.status === "published" ? t.green : t.textFaint,
                        }}
                      >
                        {p.status === "published" ? "Published" : "Draft"}
                      </span>
                    </div>
                    <h4 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>{p.title}</h4>
                    {p.description && (
                      <p className="mt-0.5 text-xs" style={{ color: t.textMuted }}>{p.description}</p>
                    )}
                    {p.mcqs && p.mcqs.length > 0 ? (
                      <span
                        className="mt-1 flex w-fit items-center gap-1 text-[11px] font-bold"
                        style={{ color: t.purple }}
                      >
                        <ListChecks size={11} /> {p.mcqs.length} manual MCQ{p.mcqs.length !== 1 ? "s" : ""}
                      </span>
                    ) : p.driveUrl ? (
                      <a
                        href={p.driveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 flex w-fit items-center gap-1 text-[11px] font-bold hover:opacity-80"
                        style={{ color: t.teal }}
                      >
                        Open in Google Drive <ExternalLink size={11} />
                      </a>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => setEditingPastPaperId(p.id)}
                      className="flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                      style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}`, color: t.teal }}
                      title="Edit paper and its MCQs"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      onClick={() => handleTogglePastPaperStatus(p)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
                      title={p.status === "published" ? "Unpublish" : "Publish"}
                    >
                      {p.status === "published" ? <EyeOff size={15} color={t.textMuted} /> : <Eye size={15} color={t.green} />}
                    </button>
                    <button
                      onClick={() => handleDeletePastPaper(p)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${t.red}15`, border: `1.5px solid ${t.red}40` }}
                      title="Delete Past Paper"
                    >
                      <Trash2 size={15} color={t.red} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: MANAGE ACCESS — per-account Block unlocks                        */}
      {/* ===================================================================== */}
      {activeTab === "test_sessions" && <TestSessionsManager t={t} />}

      {activeTab === "mock_tests" && <MockTestsManager t={t} />}

      {activeTab === "reviews" && <ReviewsManager t={t} />}

      {activeTab === "mcq_reports" && <McqReportsManager t={t} />}

      {activeTab === "mcq_leaderboard" && <McqLeaderboard t={t} />}

      {activeTab === "manage_access" && (
        <div className="flex flex-col gap-5">
          <FreeSubjectsManager />
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-start gap-3">
              {freeBlocksLoading ? (
                <Loader2 size={18} className="animate-spin mt-0.5 shrink-0" color={t.purple} />
              ) : (
                <Unlock size={18} color={t.purple} className="mt-0.5 shrink-0" />
              )}
              <div className="flex-1">
                <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Free Blocks (Paywall Control)
                </h2>
                <p className="mt-1 text-xs" style={{ color: t.textMuted }}>
                  Tap a Block to toggle whether it&rsquo;s free for everyone or requires Premium /
                  a manual unlock. Changes apply instantly for every student.
                </p>
              </div>
            </div>

            {freeBlocksLoading ? (
              <div className="mt-4 py-6 text-center">
                <Spinner t={t} size={20} label="Loading paywall settings\u2026" />
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1).map((b) => {
                  const isFree = freeBlocks.includes(b);
                  return (
                    <button
                      key={b}
                      onClick={() => handleToggleFreeBlock(b)}
                      disabled={freeBlocksSaving}
                      title={isFree ? `Block ${b} is free — tap to paywall it` : `Block ${b} is paywalled — tap to make it free`}
                      className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all disabled:opacity-50"
                      style={{
                        backgroundColor: isFree ? `${t.green}1f` : t.surfaceAlt,
                        border: `1.5px solid ${isFree ? t.green : t.border}`,
                        color: isFree ? t.green : t.textMuted,
                      }}
                    >
                      {isFree ? <Unlock size={12} /> : <Lock size={12} />}
                      Block {b}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <FreeTestsManager />
          <FreeMockTestsManager />
          <FreePastPapersManager />

          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-start gap-3">
              <ClipboardList size={18} color={t.purple} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>Test Series Access</h2>
                <p className="mt-1 text-xs" style={{ color: t.textMuted }}>
                  One switch for every student: on and they can open and take any Test Series;
                  off and the Tests page is locked for everyone (admins can still preview it).
                </p>
              </div>
            </div>

            {testSeriesLoading ? (
              <div className="mt-4 py-4 text-center">
                <Spinner t={t} size={20} label="Loading test series setting\u2026" />
              </div>
            ) : (
              <div
                className="mt-4 flex items-center justify-between gap-3 rounded-xl p-3"
                style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}
              >
                <div className="flex items-center gap-2">
                  {testSeriesSaving ? (
                    <Loader2 size={14} className="animate-spin" color={t.textFaint} />
                  ) : testSeriesEnabled ? (
                    <Unlock size={14} color={t.green} />
                  ) : (
                    <Lock size={14} color={t.textMuted} />
                  )}
                  <span className="text-xs font-bold" style={{ color: testSeriesEnabled ? t.green : t.textMuted }}>
                    {testSeriesEnabled ? "Students can access all test series" : "Students can't access test series"}
                  </span>
                </div>
                <Toggle t={t} checked={testSeriesEnabled} onChange={handleToggleTestSeriesAccess} />
              </div>
            )}
          </Card>

          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-start gap-3">
              <Users size={18} color={t.purple} className="mt-0.5 shrink-0" />
              <div>
                <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Every Registered Account
                </h2>
                <p className="mt-1 text-xs" style={{ color: t.textMuted }}>
                  Grant a student access to specific Blocks without making their whole account
                  premium, or toggle full Premium (all Blocks 1&ndash;{TOTAL_BLOCKS}) directly.
                  {freeBlocks.length > 0
                    ? ` Blocks ${freeBlocks.join(" & ")} are always free for everyone and aren\u2019t shown here.`
                    : " No Blocks are currently free for everyone — set that above."}
                </p>
              </div>
            </div>
          </Card>

          {accessNotice && (
            <div
              className="rounded-xl px-4 py-2.5 text-xs font-semibold"
              style={{ backgroundColor: `${t.purple}15`, color: isDark ? "#c4b5fd" : t.purpleStrong }}
            >
              {accessNotice}
            </div>
          )}

          {/* Search */}
          <div className="relative">
            <Search size={15} color={t.textFaint} className="absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={accessSearchQuery}
              onChange={(e) => setAccessSearchQuery(e.target.value)}
              placeholder="Search accounts by name or email..."
              className="w-full rounded-xl py-2.5 pl-10 pr-4 text-sm outline-none"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
            />
          </div>

          {loadingUsers ? (
            <div className="py-16 text-center">
              <Spinner t={t} size={24} label="Loading accounts\u2026" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="rounded-2xl p-12 text-center flex flex-col items-center gap-3" style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
              <Users size={32} color={t.textFaint} />
              <p style={{ color: t.textMuted, fontSize: 15 }}>
                {allUsers.length === 0
                  ? "No accounts loaded. If you're signed in as an admin, this should populate automatically — otherwise your account may be missing the real Firestore admin claim (see scripts/setAdminClaim.mjs)."
                  : "No accounts matched your search."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredUsers.map((u) => {
                const isSaving = !!accessSaving[u.uid];
                const unlockedSet = new Set(u.unlockedBlocks || []);
                const isUserPremiumActive = u.premium && (!u.premiumExpiry || u.premiumExpiry > Date.now());

                return (
                  <div
                    key={u.uid}
                    className="rounded-2xl p-4 flex flex-col gap-3"
                    style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 14.5 }}>
                            {u.displayName || "Student"}
                          </span>
                          {isSaving && <Loader2 size={12} className="animate-spin" color={t.textFaint} />}
                        </div>
                        <span className="text-xs" style={{ color: t.textMuted }}>{u.email || u.uid}</span>
                      </div>

                      <button
                        onClick={() => handleToggleUserPremium(u)}
                        disabled={isSaving}
                        className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-all disabled:opacity-50"
                        style={{
                          backgroundColor: isUserPremiumActive ? `${t.gold}22` : t.surfaceAlt,
                          border: `1.5px solid ${isUserPremiumActive ? t.gold : t.border}`,
                          color: isUserPremiumActive ? t.goldDeep : t.textMuted,
                        }}
                        title="Click to toggle full Premium access for this account"
                      >
                        <Crown size={12} /> {isUserPremiumActive ? "Premium" : "Not Premium"}
                      </button>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                        Manually Unlocked Blocks
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from({ length: TOTAL_BLOCKS }, (_, i) => i + 1)
                          .filter((b) => !freeBlocks.includes(b))
                          .map((b) => {
                            const on = unlockedSet.has(b);
                            return (
                              <button
                                key={b}
                                onClick={() => handleToggleUserBlock(u, b)}
                                disabled={isSaving}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold transition-all disabled:opacity-40"
                                style={{
                                  backgroundColor: on ? t.purpleStrong : t.surfaceAlt,
                                  color: on ? "#fff" : t.textMuted,
                                  border: `1.5px solid ${on ? t.purpleStrong : t.border}`,
                                }}
                                title={`Block ${b}${on ? " (unlocked for this account)" : ""}`}
                              >
                                {b}
                              </button>
                            );
                          })}

                        {/* Standalone Test Series override — separate from the Block grid above,
                            grants/revokes this one account access to every published test. */}
                        <button
                          onClick={() => handleToggleUserTestSeries(u)}
                          disabled={isSaving}
                          className="flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-extrabold transition-all disabled:opacity-40"
                          style={{
                            backgroundColor: u.testSeriesUnlocked ? t.teal : t.surfaceAlt,
                            color: u.testSeriesUnlocked ? "#fff" : t.textMuted,
                            border: `1.5px solid ${u.testSeriesUnlocked ? t.teal : t.border}`,
                          }}
                          title={`Test Series${u.testSeriesUnlocked ? " (unlocked for this account)" : ""}`}
                        >
                          <ClipboardList size={12} /> Test
                        </button>

                        {/* Standalone Past Papers override for this one account. */}
                        <button
                          onClick={() => handleToggleUserPastPapers(u)}
                          disabled={isSaving}
                          className="flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-extrabold transition-all disabled:opacity-40"
                          style={{
                            backgroundColor: u.pastPapersUnlocked ? t.gold : t.surfaceAlt,
                            color: u.pastPapersUnlocked ? "#fff" : t.textMuted,
                            border: `1.5px solid ${u.pastPapersUnlocked ? t.gold : t.border}`,
                          }}
                          title={`Past Papers${u.pastPapersUnlocked ? " (unlocked for this account)" : ""}`}
                        >
                          <FileStack size={12} /> Past Papers
                        </button>

                        {/* Standalone Mock Tests override for this one account. */}
                        <button
                          onClick={() => handleToggleUserMockTests(u)}
                          disabled={isSaving}
                          className="flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-extrabold transition-all disabled:opacity-40"
                          style={{
                            backgroundColor: u.mockTestsUnlocked ? t.purpleStrong : t.surfaceAlt,
                            color: u.mockTestsUnlocked ? "#fff" : t.textMuted,
                            border: `1.5px solid ${u.mockTestsUnlocked ? t.purpleStrong : t.border}`,
                          }}
                          title={`Mock Tests${u.mockTestsUnlocked ? " (unlocked for this account)" : ""}`}
                        >
                          <ClipboardCheck size={12} /> Mock
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: SITE VISITS — total visits + last-30-day trend                   */}
      {/* ===================================================================== */}
      {activeTab === "site_stats" && (
        <div className="flex flex-col gap-5">
          <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
            <div className="flex items-start gap-3">
              <BarChart3 size={18} color={t.purple} className="mt-0.5 shrink-0" />
              <div>
                <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                  Analytics
                </h2>
                <p className="mt-1 text-xs" style={{ color: t.textMuted }}>
                  Counts one visit per browser session (not every page view), so this reflects
                  roughly how many people opened the site, not how many pages they clicked through.
                </p>
              </div>
            </div>
          </Card>

          {loadingVisits ? (
            <div className="py-16 text-center">
              <Spinner t={t} size={24} label="Loading visit stats\u2026" />
            </div>
          ) : (
            <>
              {/* Summary stat cards */}
              <div className="grid gap-4 sm:grid-cols-3">
                <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    <TrendingUp size={13} /> All-Time Visits
                  </div>
                  <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 32, marginTop: 6 }}>
                    {totalVisits.toLocaleString()}
                  </div>
                </Card>
                <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    <TrendingUp size={13} /> Today
                  </div>
                  <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 32, marginTop: 6 }}>
                    {todaysVisits.toLocaleString()}
                  </div>
                </Card>
                <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                    <TrendingUp size={13} /> Last 7 Days
                  </div>
                  <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 32, marginTop: 6 }}>
                    {last7DaysVisits.toLocaleString()}
                  </div>
                </Card>
              </div>


              <McqActivityPanel t={t} />

              {/* Test Series: how many students attempted tests */}
              <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
                <div className="mb-1 flex items-center gap-2">
                  <ClipboardList size={16} color={t.purple} />
                  <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>Test Series Attempts</span>
                </div>
                <p className="mb-4 text-xs" style={{ color: t.textMuted }}>
                  An attempt counts when a student taps Start on a test. Admin previews aren&apos;t counted.
                </p>
                {testStats === null ? (
                  <Spinner t={t} size={20} label="Loading test stats&hellip;" />
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-4">
                      {[
                        { label: "Students attempted", value: testStats.uniqueStudents },
                        { label: "Students finished", value: testStats.uniqueCompleted },
                        { label: "Total attempts", value: testStats.totalAttempts },
                        { label: "Tests attempted", value: testStats.testsAttempted },
                      ].map((s) => (
                        <div key={s.label} className="rounded-2xl p-3" style={{ backgroundColor: t.surfaceAlt }}>
                          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>{s.label}</div>
                          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 28, marginTop: 4 }}>{s.value.toLocaleString()}</div>
                        </div>
                      ))}
                    </div>

                    {testStats.perTest.length === 0 ? (
                      <p className="mt-4 text-sm" style={{ color: t.textFaint }}>No student has attempted a test yet.</p>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-xs" style={{ minWidth: 480 }}>
                          <thead>
                            <tr style={{ color: t.textFaint }}>
                              <th className="py-2 pr-3 font-bold">Test</th>
                              <th className="py-2 pr-3 text-right font-bold">Students</th>
                              <th className="py-2 pr-3 text-right font-bold">Finished</th>
                              <th className="py-2 pr-3 text-right font-bold">Attempts</th>
                              <th className="py-2 text-right font-bold">Avg score</th>
                            </tr>
                          </thead>
                          <tbody>
                            {testStats.perTest.map((r) => (
                              <tr key={r.testId} style={{ borderTop: `1px solid ${t.border}` }}>
                                <td className="max-w-[220px] truncate py-2.5 pr-3 font-bold">{r.testName}</td>
                                <td className="py-2.5 pr-3 text-right" style={{ fontFamily: FONT_MONO }}>{r.students}</td>
                                <td className="py-2.5 pr-3 text-right" style={{ fontFamily: FONT_MONO }}>{r.completedStudents}</td>
                                <td className="py-2.5 pr-3 text-right" style={{ fontFamily: FONT_MONO }}>{r.attempts}</td>
                                <td className="py-2.5 text-right" style={{ fontFamily: FONT_MONO }}>{r.completedStudents > 0 ? `${r.avgPct}%` : "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </Card>

              {/* Trend chart */}
              <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
                <div className="mb-3 flex items-center justify-between">
                  <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>
                    Last 30 Days
                  </span>
                </div>
                {dailyVisits.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-center" style={{ color: t.textFaint }}>
                    <BarChart3 size={28} />
                    <p className="text-sm">No visits recorded yet.</p>
                  </div>
                ) : (
                  <div style={{ width: "100%", height: 260 }}>
                    <ResponsiveContainer>
                      <LineChart data={dailyVisits} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={t.border} />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(v: string) => v.slice(5)}
                          tick={{ fontSize: 11, fill: t.textFaint }}
                          axisLine={{ stroke: t.border }}
                          tickLine={false}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: t.textFaint }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}`, borderRadius: 10, fontSize: 12 }}
                          labelStyle={{ color: t.text, fontWeight: 700 }}
                        />
                        <Line type="monotone" dataKey="count" name="Visits" stroke={t.purpleStrong} strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {activeTab === "firebase_usage" && <FirebaseUsagePanel />}

      {activeTab === "ai_credits" && <OpenRouterCreditsPanel />}

      {activeTab === "change_price" && <OfferPriceManager />}
    </div>

  );
}
