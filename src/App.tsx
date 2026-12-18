import { lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import Shell from "./components/Shell";
import AdminLayout from "./components/AdminLayout";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import AuthAction from "./pages/AuthAction";
// The browse -> setup -> practice path is bundled with the app on purpose: a student tapping
// "Start" must never depend on a separate script download (slow/flaky data, or a stale cache
// after a deploy, used to make this exact step fail).
import HubBrowse from "./pages/HubBrowse";
import PracticeSetup from "./pages/PracticeSetup";
import Practice from "./pages/Practice";
const Subjects = lazy(() => import("./pages/Subjects"));
const SubjectDetail = lazy(() => import("./pages/SubjectDetail"));
const Tests = lazy(() => import("./pages/Tests"));
const MockTests = lazy(() => import("./pages/MockTests"));
const Search = lazy(() => import("./pages/Search"));
const Results = lazy(() => import("./pages/Results"));
const Builder = lazy(() => import("./pages/Builder"));
const Bookmarks = lazy(() => import("./pages/Bookmarks"));
const WrongMcqs = lazy(() => import("./pages/WrongMcqs"));
const Profile = lazy(() => import("./pages/Profile"));
const Lectures = lazy(() => import("./pages/Lectures"));
const OspeBooks = lazy(() => import("./pages/OspeBooks"));
const StudyNotes = lazy(() => import("./pages/StudyNotes"));
const PastPaperList = lazy(() => import("./pages/PastPaperList"));
const Shop = lazy(() => import("./pages/Shop"));
const AdminGate = lazy(() => import("./pages/AdminGate"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const Paywall = lazy(() => import("./pages/Paywall"));
import NotFound from "./pages/NotFound";
import { subscribeAuth } from "./services/auth";
import { subscribeUserProfile } from "./services/firestore";
import { subscribeFreeBlocks, subscribeFreeSubjects, subscribeFreePaperBlocks, subscribeFreeMockTests, subscribeTestSeriesAccess } from "./services/adminContent";
import { useAppStore } from "./store/useAppStore";
import { initAnalytics } from "./firebase";
import { trackVisit } from "./services/siteStats";

// Blocks direct access to /admin. Anyone who isn't already unlocked (via the
// admin-gate password screen) gets bounced to /admin-gate instead of seeing the panel.
function RequireAdmin({ children }: { children: React.ReactNode }) {
  const isAdmin = useAppStore((s) => s.isAdmin);
  if (!isAdmin) return <Navigate to="/admin-gate" replace />;
  return <>{children}</>;
}

// Old URLs keep working: they forward into the new browse flow (Past Papers: Block > Subheading).
function RedirectToBrowse({ kind }: { kind: "mcqs" | "papers" }) {
  const { block } = useParams();
  return <Navigate to={`/browse/${kind}${block ? `/${block}` : ""}`} replace />;
}

export default function App() {
  const setAuthUser = useAppStore((s) => s.setAuthUser);
  const setProfile = useAppStore((s) => s.setProfile);
  const setAuthReady = useAppStore((s) => s.setAuthReady);
  const setFreeBlocks = useAppStore((s) => s.setFreeBlocks);
  const setFreeSubjects = useAppStore((s) => s.setFreeSubjects);
  const setFreePaperBlocks = useAppStore((s) => s.setFreePaperBlocks);
  const setFreeMockTestIds = useAppStore((s) => s.setFreeMockTestIds);
  const setTestSeriesEnabled = useAppStore((s) => s.setTestSeriesEnabled);
  const uid = useAppStore((s) => s.uid);

  useEffect(() => {
    // Analytics + visit counting are best-effort, so they wait until the browser is idle and
    // never compete with the first screen for network or CPU (see services/siteStats.ts).
    const run = () => {
      initAnalytics();
      trackVisit();
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(run, 2000);
    return () => window.clearTimeout(id);
  }, []);

  // Keep which Blocks are free live for the lifetime of the app, so an
  // admin's toggle on the "Manage Access" tab takes effect immediately for
  // every open tab/session without needing a redeploy.
  useEffect(() => {
    const unsub = subscribeFreeBlocks(setFreeBlocks);
    return unsub;
  }, [setFreeBlocks]);

  // Same for per-subject free access inside paid blocks.
  useEffect(() => subscribeFreeSubjects(setFreeSubjects), [setFreeSubjects]);

  // Same for which Blocks' Past Papers are free.
  useEffect(() => subscribeFreePaperBlocks(setFreePaperBlocks), [setFreePaperBlocks]);

  // Same for which individual Mock Tests are free.
  useEffect(() => subscribeFreeMockTests(setFreeMockTestIds), [setFreeMockTestIds]);

  // Same for the global Test Series on/off switch.
  useEffect(() => subscribeTestSeriesAccess(setTestSeriesEnabled), [setTestSeriesEnabled]);

  // Keep the store in sync with Firebase Auth for the lifetime of the app.
  useEffect(() => {
    const unsub = subscribeAuth((user) => {
      if (user) {
        setAuthUser(user.uid, user.email, user.displayName ?? "");
      } else {
        setAuthUser(null, null, "");
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [setAuthUser, setProfile, setAuthReady]);

  // Once signed in, keep the Firestore profile (streak, daily goal, premium status) live.
  useEffect(() => {
    if (!uid) return;
    const unsub = subscribeUserProfile(uid, setProfile);
    return unsub;
  }, [uid, setProfile]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Student-facing site, wrapped in the shared shell (top bar + nav) */}
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/signup" element={<Auth />} />
          <Route path="/auth-action" element={<AuthAction />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/subjects/block/:block" element={<RedirectToBrowse kind="mcqs" />} />
          <Route path="/browse/:kind" element={<HubBrowse />} />
          <Route path="/browse/:kind/:block" element={<HubBrowse />} />
          <Route path="/browse/:kind/:block/:moduleId" element={<HubBrowse />} />
          <Route path="/browse/:kind/:block/:moduleId/:subjectId" element={<HubBrowse />} />
          <Route path="/subjects/:subjectId" element={<SubjectDetail />} />
          <Route path="/subjects/:subjectId/:moduleId/:block" element={<PracticeSetup />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/mock-tests" element={<MockTests />} />
          <Route path="/mock-tests/:block" element={<MockTests />} />
          <Route path="/search" element={<Search />} />
          <Route path="/results" element={<Results />} />
          <Route path="/builder" element={<Builder />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route path="/wrong-mcqs" element={<WrongMcqs />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/lectures" element={<Lectures />} />
          <Route path="/ospe-books" element={<OspeBooks />} />
          <Route path="/study-notes" element={<StudyNotes />} />
          <Route path="/past-papers" element={<RedirectToBrowse kind="papers" />} />
          <Route path="/past-papers/:block" element={<PastPaperList />} />
          <Route path="/past-papers/:block/:subjectId" element={<RedirectToBrowse kind="papers" />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/paywall" element={<Paywall />} />
        </Route>

        {/* Admin — deliberately outside the student shell and not linked from the homepage */}
        <Route element={<AdminLayout />}>
          <Route path="/admin-gate" element={<AdminGate />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminPanel />
              </RequireAdmin>
            }
          />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
