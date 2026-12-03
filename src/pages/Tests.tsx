import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, ClipboardCheck, X, ClipboardList, Clock, HelpCircle, Play, Loader2, Lock, Unlock, Layers, BookOpen, Trophy, Timer } from "lucide-react";
import Card from "../components/Card";
import Pill from "../components/Pill";
import Btn from "../components/Btn";
import PaidTestModal from "../components/PaidTestModal";
import { useStartGuard } from "../hooks/useStartGuard";
import TestStartModal from "../components/TestStartModal";
import TestLeaderboard from "../components/TestLeaderboard";
import { THEME, FONT_DISPLAY, FONT_MONO } from "../theme";
import {
  useAppStore,
  useCanAccessTestSeries,
  useIsLoggedIn,
  useIsPremium,
} from "../store/useAppStore";
import { subscribePublishedTestSessions } from "../services/testSessions";
import { subscribeFreeTests } from "../services/adminContent";
import {
  beginTestAttempt,
  CooldownError,
  cooldownRemaining,
  formatRemaining,
  loadParticipant,
  saveParticipant,
  subscribeMyTestEntries,
  type Participant,
} from "../services/testLeaderboard";
import { SUBJECT_META, type SubjectId } from "../data/subjects";
import { GENERAL_LABEL, GENERAL_KEY, matchesFilter, slugify, subjectLabel } from "./hubShared";
import type { PracticeConfig, TestLeaderboardEntry, TestSessionDoc, TestSessionSource } from "../types";

/** Unique (block, subjectId) pairs a test touches, de-duplicated and sorted for the badge row. */
function uniqueSources(sources: TestSessionSource[]) {
  const seen = new Set<string>();
  const out: TestSessionSource[] = [];
  for (const s of sources) {
    const key = `${s.block}:${s.subjectId ?? "all"}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out.sort((a, b) => a.block - b.block);
}

export default function Tests() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: "tests" | "leaderboard" = searchParams.get("tab") === "leaderboard" ? "leaderboard" : "tests";
  const leaderboardTestId = searchParams.get("test");
  const uid = useAppStore((s) => s.uid);
  const displayName = useAppStore((s) => s.displayName || s.profile?.displayName || "Student");
  const profileCollege = useAppStore((s) => s.profile?.college ?? "");
  const isDark = useAppStore((s) => s.isDark);
  const startSession = useAppStore((s) => s.startSession);
  const canAccess = useCanAccessTestSeries();
  const isLoggedIn = useIsLoggedIn();
  const isAdmin = useAppStore((s) => s.isAdmin);
  const isPremium = useIsPremium();
  // Admin-granted "Test" override (Manage Access tab) — bypasses the per-test
  // paywall entirely, same as it bypasses the global switch.
  const testSeriesUnlocked = useAppStore((s) => s.profile?.testSeriesUnlocked);
  const t = isDark ? THEME.dark : THEME.light;
  const { guard, modal } = useStartGuard();

  const [tests, setTests] = useState<TestSessionDoc[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters coming from the Test Sessions drill-down (Block > Module > Subject > Subheading).
  // /tests with no filters still lists every test, exactly as before.
  const fBlock = searchParams.get("block");
  const fModule = searchParams.get("module") || undefined;
  const fSubject = searchParams.get("subject") || undefined;
  const fTopic = searchParams.get("topic") || undefined;
  const hasFilter = fBlock !== null;
  const visibleTests = useMemo(() => {
    if (!hasFilter) return tests;
    const f = { block: Number(fBlock), module: fModule, subject: fSubject, topic: fTopic };
    return tests.filter((test) =>
      test.sources.some((src) =>
        matchesFilter(
          {
            block: src.block,
            moduleId: slugify((src.moduleName || "").trim() || GENERAL_LABEL),
            subjectId: src.subjectId || "all",
            topic: (src.topicName || "").trim() || null,
          },
          f
        )
      )
    );
  }, [tests, hasFilter, fBlock, fModule, fSubject, fTopic]);
  // Keep the filter when flipping between the Tests and Leaderboard tabs.
  const filterParams = () => {
    const out: Record<string, string> = {};
    ["block", "module", "subject", "topic"].forEach((k) => {
      const v = searchParams.get(k);
      if (v) out[k] = v;
    });
    return out;
  };

  // The student's own attempts, used for the 2-hour retake cooldown.
  const [myEntries, setMyEntries] = useState<Record<string, TestLeaderboardEntry>>({});
  const [now, setNow] = useState(() => Date.now());
  const [startingId, setStartingId] = useState<string | null>(null);
  // Test waiting on the student's name + college before it starts.
  const [detailsPrompt, setDetailsPrompt] = useState<TestSessionDoc | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      setMyEntries({});
      return;
    }
    return subscribeMyTestEntries(uid, setMyEntries);
  }, [uid]);

  // Tick once a second, but only while at least one cooldown is actually running.
  const anyCooling = Object.values(myEntries).some((e) => cooldownRemaining(e, now) > 0);
  useEffect(() => {
    if (!anyCooling) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [anyCooling]);

  const [paidPrompt, setPaidPrompt] = useState<TestSessionDoc | null>(null);
  const [freeTestIds, setFreeTestIds] = useState<string[]>([]);
  useEffect(() => subscribeFreeTests(setFreeTestIds), []);

  useEffect(() => {
    // Access is switched off for students — don't even bother loading the
    // list of tests, just show the locked state below.
    if (!canAccess) {
      setLoading(false);
      return;
    }
    return subscribePublishedTestSessions(
      (list) => {
        setTests(list.filter((x) => x.questions.length > 0));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [canAccess]);

  // Tests are independent of Blocks/Subjects: a test is FREE only if an admin marked it
  // free (Manage Access > Free Tests). Everything else is PAID. Block/subject paywall
  // settings and per-block unlocks don't affect tests at all.
  const isPaidTest = (test: TestSessionDoc) => !freeTestIds.includes(test.id);
  // Paid tests still open for admins, active Premium, or an account with the admin-granted
  // standalone "Test" override.
  const isTestLocked = (test: TestSessionDoc) =>
    isPaidTest(test) && !(isAdmin || isPremium || testSeriesUnlocked);

  const start = (test: TestSessionDoc) => {
    // Default (showAnswersAtEnd): existing Mock Exam mode — OMR-style answering, strict
    // countdown (1 minute per MCQ), nothing revealed until you finish. `deferResults` also
    // keeps the one-question-at-a-time fallback (phones) from revealing answers.
    // If the admin turned that off, run one-question-at-a-time with instant feedback and
    // the same 1-minute-per-MCQ clock.
    const deferResults = test.showAnswersAtEnd !== false;
    const config: PracticeConfig = deferResults
      ? { mode: "exam", timing: "timed", spacedRep: false, difficultyFilter: "all", deferResults: true }
      : {
          mode: "traditional",
          timing: "timed",
          customTimerSeconds: test.questions.length * 60,
          spacedRep: false,
          difficultyFilter: "all",
          deferResults: false,
        };
    startSession(
      {
        subjectId: "all",
        moduleId: `test-${test.id}`,
        moduleName: "Test Session",
        block: 0,
        setTitle: test.name,
        questions: test.questions.map((q) => ({
          q: q.q,
          options: q.options,
          correct: q.correct,
          explanation: q.explanation,
          subjectId: q.subjectId,
          moduleName: q.moduleName,
          block: q.block,
        })),
      },
      config
    );
    navigate("/practice");
  };

  const handleStart = async (test: TestSessionDoc) => {
    if (isTestLocked(test)) {
      setPaidPrompt(test);
      return;
    }
    setStartError(null);
    // An unfinished MCQ-bank / mock session would be replaced by a test — ask before going on.
    guard(() => proceedStart(test), test.name);
  };

  const proceedStart = async (test: TestSessionDoc) => {

    // Admins can preview any test freely — no lock, nothing written to the leaderboard.
    if (isAdmin) {
      start(test);
      return;
    }
    // Rankings and the retake cooldown are tied to an account.
    if (!uid) {
      navigate("/login");
      return;
    }
    if (cooldownRemaining(myEntries[test.id]) > 0) return;

    // Ask for name + college first; the test begins from confirmStart below.
    setDetailsPrompt(test);
  };

  const confirmStart = async (test: TestSessionDoc, who: Participant) => {
    if (!uid) return;
    setStartError(null);
    setStartingId(test.id);
    try {
      // Stamps the server-side start time (which starts the 2-hour lock) and records
      // the name + college shown on this test's leaderboard.
      await beginTestAttempt({
        testId: test.id,
        testName: test.name,
        uid,
        displayName: who.name,
        college: who.college,
        total: test.questions.length,
      });
      saveParticipant(who);
      setDetailsPrompt(null);
      start(test);
    } catch (err) {
      setDetailsPrompt(null);
      if (err instanceof CooldownError) {
        setNow(Date.now());
        setStartError(err.message);
      } else {
        setStartError("Couldn't start the test. Check your connection and try again.");
      }
    } finally {
      setStartingId(null);
    }
  };

  const setTab = (next: "tests" | "leaderboard") => {
    if (next === "tests") setSearchParams(filterParams(), { replace: true });
    else setSearchParams({ ...filterParams(), tab: "leaderboard" }, { replace: true });
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <button
        onClick={() =>
          navigate(
            hasFilter && fModule && fSubject
              ? `/browse/tests/${fBlock}/${fModule}/${fSubject}`
              : "/browse/tests"
          )
        }
        className="flex items-center gap-1 self-start text-sm font-bold"
        style={{ color: t.textMuted }}
      >
        <ChevronLeft size={15} /> {hasFilter ? "Subheadings" : "Test Sessions"}
      </button>

      {/* Mock Tests: Block 1-15 -> Mock Test 1, 2, ... */}
      <button
        onClick={() => navigate("/mock-tests")}
        className="flex items-center gap-3 rounded-2xl p-4 text-left transition-all hover:scale-[1.01]"
        style={{ backgroundColor: t.surface, border: `1.5px solid ${t.gold}`, boxShadow: `0 10px 28px -16px ${t.gold}` }}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${t.gold}22` }}>
          <ClipboardCheck size={22} color={t.gold} />
        </div>
        <div className="min-w-0 flex-1">
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 17 }}>Mock Tests</div>
          <div className="text-xs" style={{ color: t.textMuted }}>
            Block-wise full-length mock exams — Block 1 to 15, Mock Test 1, 2 and more.
          </div>
        </div>
        <ChevronRight size={18} color={t.gold} />
      </button>

      <div>
        <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 26 }}>Test Sessions</h1>
        <p style={{ color: t.textMuted, fontSize: 14, marginTop: 2 }}>
          Timed exam-style tests curated by our faculty. Pick one and join in.
        </p>
        {hasFilter && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Pill t={t} tone="purple">Block {fBlock}</Pill>
            {fModule && <Pill t={t} tone="teal">{fModule.replace(/-/g, " ")}</Pill>}
            {fSubject && <Pill t={t} tone="gold">{subjectLabel(fSubject)}</Pill>}
            {fTopic && <Pill t={t} tone="green">{fTopic === GENERAL_KEY ? GENERAL_LABEL : fTopic}</Pill>}
            <button
              onClick={() => setSearchParams({}, { replace: true })}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ backgroundColor: t.surfaceAlt, color: t.textMuted }}
            >
              <X size={11} /> Show all tests
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        {(["tests", "leaderboard"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold"
            style={{
              backgroundColor: tab === k ? t.gold : "transparent",
              color: tab === k ? "#241A08" : t.textMuted,
              border: `1.5px solid ${tab === k ? t.gold : t.border}`,
            }}
          >
            {k === "tests" ? <ClipboardList size={14} /> : <Trophy size={14} />}
            {k === "tests" ? "Tests" : "Leaderboard"}
          </button>
        ))}
      </div>

      {startError && (
        <div className="rounded-2xl px-4 py-3 text-sm" style={{ backgroundColor: `${t.red}18`, color: t.red }}>
          {startError}
        </div>
      )}

      {!canAccess ? (
        <Card t={t} style={{ textAlign: "center", padding: 32 }}>
          <Lock size={28} color={t.textFaint} style={{ margin: "0 auto 10px" }} />
          <p style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 16 }}>Test Series is locked</p>
          <p style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>
            Test Series access is currently switched off. Check back later or reach out to the team.
          </p>
        </Card>
      ) : tab === "leaderboard" ? (
        loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm" style={{ color: t.textMuted }}>
            <Loader2 size={16} className="animate-spin" /> Loading&hellip;
          </div>
        ) : (
          <TestLeaderboard tests={tests} initialTestId={leaderboardTestId} />
        )
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm" style={{ color: t.textMuted }}>
          <Loader2 size={16} className="animate-spin" /> Loading tests&hellip;
        </div>
      ) : visibleTests.length === 0 ? (
        <Card t={t} style={{ textAlign: "center", padding: 32 }}>
          <ClipboardList size={28} color={t.textFaint} style={{ margin: "0 auto 10px" }} />
          <p style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 16 }}>{hasFilter ? "No tests in this subheading yet" : "No test sessions right now"}</p>
          <p style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>
            New tests are posted regularly. Check back soon!
          </p>
        </Card>
      ) : (
        // Mobile: single stacked column. Desktop (md+): multi-column grid so
        // more tests are visible without scrolling.
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleTests.map((test) => {
            const locked = isTestLocked(test);
            const paid = isPaidTest(test);
            const srcs = uniqueSources(test.sources);
            const mine = myEntries[test.id];
            const cooling = !isAdmin ? cooldownRemaining(mine, now) : 0;
            const starting = startingId === test.id;

            return (
              <Card key={test.id} t={t} className="flex flex-col gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Pill t={t} tone="teal">
                      <ClipboardList size={12} /> Test session
                    </Pill>
                    {paid ? (
                      locked ? (
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
                          style={{ backgroundColor: t.gold, color: "#241A08" }}
                          title="Paid test"
                        >
                          <Lock size={11} strokeWidth={2.75} /> Paid
                        </span>
                      ) : null
                    ) : (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={{ backgroundColor: `${t.green}22`, color: t.green }}
                        title="Free test"
                      >
                        <Unlock size={11} strokeWidth={2.75} /> Free
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 20, marginTop: 10 }}>{test.name}</h2>
                </div>

                {/* Block / Subject demarcation — what this test actually covers */}
                {srcs.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Layers size={12} color={t.textFaint} />
                      {Array.from(new Set(srcs.map((s) => s.block))).map((block) => (
                        <Pill key={block} t={t} tone="purple" style={{ padding: "3px 10px", fontSize: 11 }}>
                          Block {block}
                        </Pill>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <BookOpen size={12} color={t.textFaint} />
                      {srcs.map((s, i) => {
                        const label = s.subjectId
                          ? SUBJECT_META[s.subjectId as SubjectId]?.label ?? s.subjectId
                          : "All subjects";
                        return (
                          <Pill key={`${s.block}-${s.subjectId ?? "all"}-${i}`} t={t} tone="gold" style={{ padding: "3px 10px", fontSize: 11 }}>
                            B{s.block} · {label}
                          </Pill>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-4 text-sm" style={{ color: t.textMuted }}>
                  <span className="inline-flex items-center gap-1.5">
                    <HelpCircle size={14} />
                    <span style={{ fontFamily: FONT_MONO }}>{test.questions.length}</span> MCQs
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={14} />
                    <span style={{ fontFamily: FONT_MONO }}>{test.questions.length}</span> min
                  </span>
                </div>

                {mine?.completed && !isAdmin && (
                  <div
                    className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                    style={{ backgroundColor: t.surfaceAlt, color: t.textMuted }}
                  >
                    <span>
                      Your best:{" "}
                      <b style={{ fontFamily: FONT_MONO, color: t.text }}>
                        {mine.correct}/{mine.total}
                      </b>{" "}
                      ({mine.scorePct}%)
                    </span>
                    <button
                      onClick={() => setSearchParams({ ...filterParams(), tab: "leaderboard", test: test.id }, { replace: true })}
                      className="inline-flex items-center gap-1 font-bold"
                      style={{ color: t.gold }}
                    >
                      <Trophy size={12} /> Ranking
                    </button>
                  </div>
                )}

                {cooling > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <Btn t={t} full variant="ghost" icon={Timer} disabled>
                      Retake in {formatRemaining(cooling)}
                    </Btn>
                    <p className="text-center text-[11px]" style={{ color: t.textFaint }}>
                      You can attempt a test again 2 hours after you started it.
                    </p>
                  </div>
                ) : (
                  <Btn
                    t={t}
                    full
                    icon={starting ? Loader2 : locked ? Lock : Play}
                    spin={starting}
                    disabled={starting}
                    onClick={() => handleStart(test)}
                  >
                    {locked ? "Paid — unlock to start" : mine ? "Retake test" : "Start test"}
                  </Btn>
                )}
              </Card>
            );
          })}
        </div>
      )}
      {detailsPrompt && (
        <TestStartModal
          testName={detailsPrompt.name}
          initial={loadParticipant() ?? { name: displayName === "Student" ? "" : displayName, college: profileCollege }}
          busy={startingId === detailsPrompt.id}
          onClose={() => setDetailsPrompt(null)}
          onSubmit={(who) => confirmStart(detailsPrompt, who)}
        />
      )}
      {modal}
      {paidPrompt && (
        <PaidTestModal
          testName={paidPrompt.name}
          isLoggedIn={isLoggedIn}
          onClose={() => setPaidPrompt(null)}
          onViewPlans={() => navigate(isLoggedIn ? "/paywall" : "/signup")}
        />
      )}
    </div>
  );
}
