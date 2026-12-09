import { coursePracticeScenario, lessonVmScenario } from "./lib/vmLab";
import { flushSync } from "react-dom";
import { reloadForNewBuild, isStaleChunkError } from "./lib/staleBuild";
import { useTraditional } from "./components/Ruby";
import { scriptBank, scriptCourse, scriptSession } from "./lib/zhScript";
import { createClassroomWorkflowStore } from "./lib/classroomWorkflowStore";
import { classroomPeerSourceOptions, resolveClassroomPeerSource, type ClassroomPeerSourceOption } from "./lib/classroomPeerSources";
import { loadClassroomSubmissions, validateClassroomSubmissionState } from "./lib/classroomSubmissionStore";
import ClassroomWorkflowWorkspace from "./pages/ClassroomWorkflowWorkspace";
import "./classroom-workflows.css";
import { createNativeLifecycleConsumer } from "./lib/nativeLifecycle";
import { configureLocalSession, bindLocalSessionCredential, assertLocalSessionCredential, localSessionLocked, localSessionEpoch, unlockLocalLearner, unlockLocalAdult, lockLocalSession, assertLocalLearner, assertLocalAdult, captureLocalSession } from "./lib/localSession";
import { parentCourseDigest, assertCurrentParentCourseAccess, hasParentCourseReview, makeParentCourseReview, saveParentCourseAssignment } from "./lib/parentCourseReview";
import { TEMPORARY_GUEST, withGuestSession } from "./lib/guestSession";
import { createLearnerPrivacyStore } from "./lib/learnerPrivacyStore";
import { createAdvancedAssessmentStore } from "./lib/advancedAssessmentStore";
import { createScientificWorkspaceStore } from "./lib/scientificWorkspaceStore";
import { createBranchingEngineStore } from "./lib/branchingEngineStore";
import { createInstructionalEvidenceStore } from "./lib/instructionalEvidenceStore";
import { createTransactionEngineStore } from "./lib/transactionEngineStore";
import { createDocumentEngineStore } from "./lib/documentEngineStore";
import { importQtiItem, qtiChoiceToBank } from "./lib/interopQti";
import { createInterventionStore } from "./lib/interventionStore";
import { createInterventionTaskAccess } from "./lib/interventionTaskAccess";
import { taskFromPlan, parseInterventionTask, sameInterventionTask, type InterventionTask } from "./lib/interventionTasks";
import { validateInterventionActivities, interventionStatus, type InterventionActivity } from "./lib/interventions";
import { startPractice } from "./lib/session";
import { validateCourseIntegrity } from "./lib/courseIntegrity";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { registerNavigationGuard, requestNavigation, navigationPosition, newNavigationPosition, withNavigationPosition, sameNavigationPosition, restoreBlockedPop, type DisplayedHistory } from "./lib/navigationGuard";
import type { Bank, Course, Lesson, Progress } from "./lib/types";
import { restoreRun, runSummary, type Resumable, type RunState, type Session } from "./lib/session";
import { formatClock } from "./lib/util";
import * as store from "./lib/storage";
import { normalizeCourse, withBank } from "./lib/course";
import { studyDecks } from "./lib/srs";

import Library from "./pages/Library";
import BankHome from "./pages/BankHome";
import Runner from "./pages/Runner";
import Results from "./pages/Results";
import Editor from "./pages/Editor";
import ProgressPage from "./pages/ProgressPage";
import StudentWorkspacePage from "./pages/StudentWorkspacePage";
import "./student-workspace.css";
import { parseStudentWorkspace, type StudentWorkspace } from "./lib/studentWorkspace";
import { parseLearningPathways, type LearningPathway } from "./lib/learningPathways";
import { LEGAL_TITLES, LegalView, type LegalPage } from "./components/Terms";
import { courseJsonLd, courseUrl, setSeo } from "./lib/seo";
import { APP_ORIGIN, SITE_ORIGIN } from "./lib/site";
import CourseHome, { type CourseTab } from "./pages/CourseHome";
import LessonView from "./pages/LessonView";
import VmStudyWorkspace from "./components/VmStudyWorkspace";
import CourseActivityView from "./pages/CourseActivityView";
import type { CourseActivityKind } from "./lib/courseActivities";
import WorkView from "./pages/WorkView";
import CardsRunner from "./pages/CardsRunner";
import DeckEditor from "./pages/DeckEditor";
import DrillRunner from "./pages/DrillRunner";
import { CATALOG, carryForwardLessons, catalogUpdates, hasActivity, loadCatalogCourse, prerequisites, setCatalog } from "./lib/catalog";
import { fetchCatalog, REMOTE, type CatalogSource } from "./lib/courseSource";
import RefView from "./pages/RefView";
import Reader from "./pages/Reader";
import VocabRunner, { type VocabMode } from "./pages/VocabRunner";
import ConjugationRunner from "./pages/ConjugationRunner";
import ToneRunner from "./pages/ToneRunner";
import { migrateVocabKeys } from "./lib/vocab";
import CourseOverview from "./pages/CourseOverview";
import CourseEditor from "./pages/CourseEditor";
import SearchPage from "./pages/SearchPage";
import { AppUpdateController } from "./lib/appUpdateController";
import { checkForUpdate, openReleasesPage } from "./lib/updates";
import { Mark } from "./components/Mark";
import PhoneNavigation from "./components/PhoneNavigation";
import AppSidebar from "./components/AppSidebar";
import { HOMESCHOOL, classesOf, isClassroom, currentAssignments, loadFamily, type Family, type Student } from "./lib/family";
import { courseFinished, isPublishedCourse } from "./lib/catalog";
import { refreshStates } from "./lib/states";
import { useStudyTimer } from "./lib/timer";
import FamilySetup from "./pages/FamilySetup";
import WhoPage from "./pages/WhoPage";
import ParentArea, { type ParentTab } from "./pages/ParentArea";
import ParentGate from "./pages/ParentGate";
import type { CompetencySupervisorAccess } from "./components/CompetencySupervisor";
import { createCompetencyStore } from "./lib/competencyStore";
import { FOUNDATION_COMPETENCIES } from "./lib/competencyCatalog";
import { resolveCompetencyEvidence } from "./lib/competencyEvidence";
import { AUTHORING, downloadCommunityCourse, isCommunityId } from "./lib/community";
import CreateHome from "./pages/CreateHome";
import CommunityPage from "./pages/CommunityPage";
import PublicCommunity from "./pages/PublicCommunity";
import { COMMUNITY } from "./lib/community";
import CommunityEditor from "./pages/CommunityEditor";
import ReviewQueue from "./pages/ReviewQueue";
import LivePlay from "./pages/LivePlay";
import PresentationPlay from "./pages/PresentationPlay";
import { createPresentationStore } from "./lib/presentationStore";
import { presentationProblems, type PresentationDeck } from "./lib/presentations";
import { LIVE } from "./lib/live";
import { pageKey, pathToView, viewToPath, type RouteCourse } from "./lib/routes";
import { subjectKey } from "./lib/taxonomy";
import { siteUrl } from "./lib/site";

/** The website keeps the address bar in step with the screen; the desktop app has no address bar. */
// (VITE_AS_DESKTOP=1 makes a browser build look like the desktop app, for screenshots.)
const ANDROID_NATIVE = store.inApp && typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
const ROUTES = !store.inApp && typeof window !== "undefined" && import.meta.env?.VITE_AS_DESKTOP !== "1";

/** Screens that hold an activity's in-memory state; going back to one reopens its course instead. */
function restorable(v: View): View {
  switch (v.name) {
    case "run":
    case "results":
    case "editor":
    case "courseEdit":
    case "deckEdit":
      return { name: "library" };
    case "cards":
    case "drill":
    case "vocab":
      return { name: "course", courseId: v.courseId };
    default:
      return v;
  }
}

export type View =
  | { name: "community" }
  | { name: "communityCourse"; id: string }
  | { name: "library" }
  | { name: "progress"; tools?: boolean }
  | { name: "workspace" }
  | { name: "classroom-workflows" }
  | { name: "legal"; page: LegalPage }
  | { name: "bank"; bankId: string }
  | { name: "editor"; bankId: string; isNew?: boolean }
  | { name: "run"; session: Session; initial?: RunState }
  | { name: "results"; attemptId: string; back: View }
  | { name: "course"; courseId: string; tab?: CourseTab }
  | { name: "courseEdit"; courseId: string; isNew?: boolean }
  | { name: "lesson"; courseId: string; lessonId: string }
  | { name: "courseActivity"; courseId: string; kind: CourseActivityKind; sourceId: string }
  | { name: "work"; courseId: string; itemId: string }
  | { name: "cards"; courseId: string; deckIds: string[]; mode: "review" | "cram"; topics?: string[] }
  | { name: "deckEdit"; courseId: string; deckId: string }
  | { name: "drill"; courseId: string; drillIds: string[]; count: number }
  | { name: "ref"; courseId: string; refId: string }
  | { name: "read"; courseId: string; textId: string }
  | { name: "search"; q: string }
  | { name: "overview"; catalogId: string; requestedPath?: string }
  | { name: "vocab"; courseId: string; mode: VocabMode; lessonIds?: string[]; count?: number; batch?: number }
  | { name: "who" }
  | { name: "familySetup" }
  | { name: "parent"; tab?: ParentTab }
  | { name: "create" }
  | { name: "communityEdit"; id: string }
  | { name: "review" }
  | { name: "live"; code?: string }
  | { name: "presentation"; code?: string };

export interface AppApi {
  /** Where the course catalog came from: the website, the copy saved on this device, or the build. */
  /** Unsupervised public-browser study; never grants assignment or credit authority. */
  publicLearning?: boolean;
  classroomWorkflows?: ReturnType<typeof createClassroomWorkflowStore>;
  classroomPeerSources?: (classId: string) => Promise<ClassroomPeerSourceOption[]>;
  learnerPrivacy?: ReturnType<typeof createLearnerPrivacyStore>;
  authorizeAcademicRecords?: (id: string) => Promise<void>;
  catalog: { source: CatalogSource; error?: string; checking?: boolean };
  refreshCatalog?: () => Promise<void>;
  banks: Bank[];
  courses: Course[];
  progress: Progress;
  competencySupervisor?: CompetencySupervisorAccess;
  interventionSupervisor?: ReturnType<typeof createInterventionStore>;
  loadInterventionTasks?: () => Promise<InterventionTask[]>;
  launchInterventionTask?: (task:InterventionTask, activity:InterventionActivity) => Promise<void>;
  importInterventionTask?: () => Promise<boolean>;
  exportInterventionTask?: (studentId:string, planId:string) => Promise<void>;
  importInteroperabilityBank?: (xml: string) => Promise<void>;
  instructionalSupervisor?: ReturnType<typeof createInstructionalEvidenceStore>["supervisor"];
  instructionalLearner?: ReturnType<typeof createInstructionalEvidenceStore>["learner"];
  advancedAssessmentSupervisor?: ReturnType<typeof createAdvancedAssessmentStore>["supervisor"];
  advancedAssessmentLearner?: ReturnType<typeof createAdvancedAssessmentStore>["learner"];
  scientificSupervisor?: ReturnType<typeof createScientificWorkspaceStore>["supervisor"];
  scientificLearner?: ReturnType<typeof createScientificWorkspaceStore>["learner"];
  branchingSupervisor?: ReturnType<typeof createBranchingEngineStore>["supervisor"];
  branchingLearner?: ReturnType<typeof createBranchingEngineStore>["learner"];
  transactionSupervisor?: ReturnType<typeof createTransactionEngineStore>["supervisor"];
  transactionLearner?: ReturnType<typeof createTransactionEngineStore>["learner"];
  documentSupervisor?: ReturnType<typeof createDocumentEngineStore>["supervisor"];
  documentLearner?: ReturnType<typeof createDocumentEngineStore>["learner"];
  presentationLibrary?: ReturnType<typeof createPresentationStore>;
  validatePresentation?: (deck: PresentationDeck) => Promise<string[]>;
  competencySync?: { pending: boolean; error: string };
  retryCompetencySync?: () => void;
  go: (v: View) => void;
  toast: (msg: string) => void;
  reload: () => Promise<void>;
  setProgress: (p: Progress) => Promise<void>;
  /** Session writes remain scoped to the learner and reviewed source that opened this view. */
  saveLearnerSession?: (content: string | null) => Promise<void>;
  /** Functional update against the latest progress (safe for rapid successive writes). */
  updateProgress: (fn: (p: Progress) => Progress) => Promise<void>;
  /** Persist pathway edits against the latest state of the captured learner profile. */
  updateLearningPathways: (fn: (paths: LearningPathway[]) => LearningPathway[]) => Promise<void>;
  /** Private self-directed plans; never modifies assignments, assessment evidence or credentials. */
  updateStudentWorkspace: (fn: (workspace: StudentWorkspace) => StudentWorkspace) => Promise<void>;
  refreshStudentWorkspace: () => Promise<void>;
  /** Saves a standalone bank, or writes the bank back into its course. */
  saveBank: (bank: Bank) => Promise<void>;
  deleteBank: (bank: Bank) => Promise<void>;
  saveCourse: (course: Course, options?: { enroll?: boolean }) => Promise<void>;
  /** Add a catalog course to In progress (loads and stores it), then open it. */
  addCourse: (id: string, requestedPath?: string) => Promise<void>;
  checkAppUpdate: () => Promise<string | null>;
  /** Go back from a bank: to its course if it has one, else the library. */
  bankBack: (bank: Bank) => View;
  /** Homeschool features available (desktop app). */
  homeschool: boolean;
  /** The homeschool family, once set up. */
  family: Family | null;
  /** The student using the app (homeschool families). */
  student: Student | null;
  setFamily: (f: Family, authorization?: () => void) => Promise<void>;
  reauthenticateAdult?: () => Promise<(() => void) | null>;
  /** Refresh imported classroom state without rewriting a stale in-memory snapshot. */
  reloadClassroomState?: () => Promise<void>;
  /** Switch to a student's progress and open their library. */
  chooseStudent: (id: string) => Promise<void>;
  /** Every installed course, whoever is enrolled (parent area). */
  allCourses: Course[];
  /** Can this student start this catalog course? A reason if not. */
  assignmentBlock: (courseId: string) => string | null;
  /** Download (or update) a community course and open it. */
  addCommunityCourse: (id: string) => Promise<void>;
  startAssignedCourse?: (id: string) => Promise<void>;
  assignReviewedCommunityCourse?: (learnerId: string, course: Course, digest: string, subject: string, scope: () => void, installedRaw: string | null, remote: boolean) => Promise<void>;
  removeParentAssignment?: (learnerId: string, courseId: string) => Promise<void>;
}

type Theme = "system" | "light" | "dark" | "sepia" | "dim" | "contrast";
const THEMES: Theme[] = ["system", "light", "dark", "sepia", "dim", "contrast"];

type ReadingWidth = "full" | "comfortable";
type TextSize = "100" | "115" | "130";

function readPref<T extends string>(key: string, allowed: T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

function readTheme(): Theme {
  try {
    const t = localStorage.getItem("examiner.theme");
    return THEMES.includes(t as Theme) ? (t as Theme) : "system";
  } catch {
    return "system";
  }
}

export default function App() {
  // Signing in on the website returns to /?create.
  const [view, setView] = useState<View>(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      if (AUTHORING && q.has("create")) {
        window.history.replaceState(null, "", window.location.pathname);
        return { name: "create" };
      }
      if (LIVE && q.has("presentation")) {
        window.history.replaceState({}, "", window.location.pathname);
        return { name: "presentation", code: q.get("presentation") ?? "" };
      }
      // A live room link (app.erudior.com/?live=CODE) opens the join screen.
      if (LIVE && q.has("live")) {
        window.history.replaceState(null, "", window.location.pathname);
        return { name: "live", code: q.get("live") ?? "" };
      }
    } catch {
      /* not in a browser */
    }
    return { name: "library" };
  });
  const [standalone, setStandalone] = useState<Bank[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  // Chinese courses can be shown in traditional characters (lib/zhScript; per device).
  const traditional = useTraditional();
  const [broken, setBroken] = useState<string[]>([]);
  const [progress, setProgressState] = useState<Progress>(store.emptyProgress());
  const progressRef = useRef(progress);
  const [ready, setReady] = useState(false);
  const [courseOpenError, setCourseOpenError] = useState<{ message: string; reload: boolean } | null>(null);
  const courseOpening = useRef<{ view: View; profile: string | null; selection: number } | null>(null);
  const viewRef = useRef(view); viewRef.current = view;
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [width, setWidth] = useState<ReadingWidth>(() => readPref("examiner.width", ["full", "comfortable"], "full"));
  const [textSize, setTextSize] = useState<TextSize>(() => readPref("examiner.textSize", ["100", "115", "130"], "100"));
  const [displayOpen, setDisplayOpen] = useState(false);
  // Where the course catalog came from (download builds); re-renders pages that read CATALOG.
  const [catalogInfo, setCatalogInfo] = useState<{ source: CatalogSource; error?: string }>({ source: "bundled" });
  const toastTimer = useRef<number>(undefined);
  const mainRef = useRef<HTMLElement>(null);
  const [resumable, setResumable] = useState<Resumable | null>(null);
  const [courseUpdates, setCourseUpdates] = useState<Course[]>([]);
  const [catalogTried, setCatalogTried] = useState(false);
  const [catalogChecking, setCatalogChecking] = useState(false);
  const pendingCatalog = useRef<Promise<void> | null>(null);
  const lastCatalogCheck = useRef(0);
  const refreshCatalog = useCallback((): Promise<void> => {
    if (pendingCatalog.current) return pendingCatalog.current;
    lastCatalogCheck.current = Date.now();
    setCatalogChecking(true);
    const request = (async () => {
      const result = await fetchCatalog();
      if (result) {
        setCatalog(result.entries);
        setCatalogInfo({ source: result.source, error: result.error });
      } else if (REMOTE) {
        setCatalogInfo(previous => ({ ...previous, error: "The current signed catalog could not be loaded." }));
      }
      setCatalogTried(true);
      const { courses: installed } = await store.listCourses();
      const updates = await catalogUpdates(installed);
      setCourseUpdates(updates.map(x => normalizeCourse(x.course)));
    })().catch(() => {
      setCatalogInfo(previous => ({ ...previous, error: "Could not finish checking for course updates." }));
    }).finally(() => {
      pendingCatalog.current = null;
      setCatalogChecking(false);
    });
    pendingCatalog.current = request;
    return request;
  }, []);
  // On a course's page, offer that course's update even when other courses' updates are queued first.
  const courseUpdate = (view.name === "course" ? courseUpdates.find((c) => c.id === view.courseId) : courseUpdates[0]) ?? null;
  const dropUpdate = () => { const id = courseUpdate?.id; setCourseUpdates((u) => u.filter((c) => c.id !== id)); };
  const [updater] = useState(() => new AppUpdateController(checkForUpdate, window.localStorage));
  const appUpdate = useSyncExternalStore(updater.subscribe, updater.snapshot);
  const searchRef = useRef<HTMLInputElement>(null);
  const [family, setFamilyState] = useState<Family | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [localLocked, setLocalLocked] = useState(false);
  const [concealed, setConcealed] = useState(false);
  const concealedRef=useRef(false); concealedRef.current=concealed;
  const [gate, setGate] = useState<{ kind: "learner" | "resume" | "sensitive"; id?: string } | null>(null);
  const gateRef = useRef(gate); gateRef.current = gate;
  const lockedRef = useRef(localLocked); lockedRef.current = localLocked;
  const sensitiveResolver = useRef<((guard: (() => void) | null) => void) | null>(null);
  const [, refreshLocalSession] = useState(0);
  const sessionEpoch = localSessionEpoch();
  const renderSessionGuard = captureLocalSession();
  const adultAccess = useRef({ unlocked: false, parentView: false });
  // Bind document authority to the credential reviewed at this explicit unlock.
  const documentUnlockedCredential = useRef<string | null>(null);
  adultAccess.current = { unlocked: parentUnlocked && !localLocked && !gate, parentView: view.name === "parent" && !localLocked && !gate };
  const [competencySync, setCompetencySync] = useState({ pending: false, error: "" });
  const [competencyRetry, setCompetencyRetry] = useState(0);
  const student = family?.students.find((s) => s.id === studentId) ?? null;
  // Visit-only UI preference: never persist guest-session data.
  const [learningNoticeDismissed, setLearningNoticeDismissed] = useState(false);
  const publicLearning = !store.inApp && !HOMESCHOOL && import.meta.env?.VITE_AS_DESKTOP !== "1" && !family;

  // Ctrl/Cmd+K jumps to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("examiner.theme", theme);
    } catch {
      /* storage unavailable; theme just won't persist */
    }
  }, [theme]);

  // Each subject has its own accent color on its course's screens (styles.css [data-subject]).
  useEffect(() => {
    const id =
      "courseId" in view
        ? view.courseId
        : view.name === "overview"
          ? view.catalogId
          : view.name === "run"
            ? allBanks.find((b) => b.id === view.session.bankId)?.courseId
            : undefined;
    const subject = id ? CATALOG.find((e) => e.id === id)?.subject : undefined;
    const key = subject ? subjectKey(subject) : null;
    if (key) document.documentElement.setAttribute("data-subject", key);
    else document.documentElement.removeAttribute("data-subject");
  }, [view]);

  // Reading width and text size (WCAG 1.4.8 / 1.4.4): applied to <html>, remembered per device.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-width", width);
    root.style.fontSize = textSize === "100" ? "" : `${textSize}%`;
    try {
      localStorage.setItem("examiner.width", width);
      localStorage.setItem("examiner.textSize", textSize);
    } catch {
      /* storage unavailable */
    }
  }, [width, textSize]);

  // New screen starts at the top.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [view]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const reload = useCallback(async () => {
    const [b, c] = await Promise.all([store.listBanks(), store.listCourses()]);
    setStandalone(b.banks);
    setCourses(c.courses);
    setBroken([...c.broken, ...b.broken]);
  }, []);

  const studentSelectionRequest = useRef(0);
  const progressSelectionGeneration = studentSelectionRequest.current;
  const setProgress = useCallback(async (p: Progress) => {
    const profile = studentId;
    const assertProfile = () => { renderSessionGuard(); if (profile) assertLocalLearner(profile); if (store.activeStudent() !== profile || studentSelectionRequest.current !== progressSelectionGeneration) throw Error("Learner changed before saving. The newer learner's progress was not changed."); };
    assertProfile();
    const courseId = "courseId" in view ? view.courseId : view.name === "run" ? courses.find(c => c.banks.some(b => b.id === view.session.bankId))?.id : "bankId" in view ? courses.find(c => c.banks.some(b => b.id === view.bankId))?.id : undefined;
    const source = courseId ? courses.find(c => c.id === courseId) : undefined;
    const digest = family && !isClassroom(family) && profile && source?.community ? await parentCourseDigest(source) : undefined;
    const guard = async () => {
      assertProfile();
      if (profile && !await store.competencyProfileExists(profile)) throw Error("Learner was deleted. Progress was not saved.");
      if (digest && profile && courseId) await assertCurrentParentCourseAccess(profile,courseId,digest);
      assertProfile();
    };
    await guard();
    await store.saveProgress(p,{guard});
    await guard();
    progressRef.current = p;
    setProgressState(p);
  }, [family,courses,view,studentId,progressSelectionGeneration,sessionEpoch]);

  const saveLearnerSession = useCallback(async (content: string | null) => {
    const profile = studentId;
    const assertProfile = () => { renderSessionGuard(); if (profile) assertLocalLearner(profile); if (store.activeStudent() !== profile || studentSelectionRequest.current !== progressSelectionGeneration) throw Error("Learner changed. The session was not saved to another profile."); };
    assertProfile();
    const courseId = "courseId" in view ? view.courseId : view.name === "run" ? courses.find(c => c.banks.some(b => b.id === view.session.bankId))?.id : "bankId" in view ? courses.find(c => c.banks.some(b => b.id === view.bankId))?.id : undefined;
    const source = courseId ? courses.find(c => c.id === courseId) : undefined;
    const digest = family && !isClassroom(family) && profile && source?.community ? await parentCourseDigest(source) : undefined;
    const guard = async () => { assertProfile(); if (profile && !await store.competencyProfileExists(profile)) throw Error("Learner was deleted. The session was not saved."); if (digest && profile && courseId) await assertCurrentParentCourseAccess(profile,courseId,digest); assertProfile(); };
    await guard(); await store.saveProfileSessionState(profile,content,guard); await guard();
  }, [family,courses,view,studentId,progressSelectionGeneration,sessionEpoch]);

  useEffect(() => {
    (async () => {
      try {
        const fam = HOMESCHOOL ? await loadFamily() : null;
        if (fam) {
          setFamilyState(fam);
          configureLocalSession(true);
          store.useStudentFiles(null);
          setView({ name: "who" });
        }
        let p = fam ? store.emptyProgress() : await store.loadProgress();
        // Courses are added from the catalog when someone starts them. Older versions
        // installed every bundled course up front; once, remove the ones never used
        // (progress is kept regardless, and they can be added again).
        if (!fam && !p.catalogV1) {
          const { courses: installed } = await store.listCourses();
          for (const c of installed)
            if (CATALOG.some((e) => e.id === c.id) && !hasActivity(c.id, p)) await store.deleteCourse(c.id);
          p = { ...p, catalogV1: true };
          await store.saveProgress(p);
        }
        // Vocabulary progress moved from per-course to per-language keys (v0.11).
        const migrated = migrateVocabKeys(p, (await store.listCourses()).courses);
        if (!fam && migrated !== p) {
          p = migrated;
          await store.saveProgress(p);
        }
        progressRef.current = p;
        setProgressState(p);
        await reload();
        setReady(true);
        // Builds that download courses: get the signed catalog from the website (or the last
        // one saved here when offline). Bundled builds keep the catalog they shipped with.
        await refreshCatalog();
        if (fam) refreshStates().catch(() => {});
      } catch (e) {
        setLoadError(String(e));
      } finally {
        setCatalogTried(true);
      }
    })();
  }, [reload, refreshCatalog]);

  useEffect(() => {
    if (!ready || !store.inApp || !REMOTE) return;
    const onFocus = () => {
      if (Date.now() - lastCatalogCheck.current >= 15 * 60_000) void refreshCatalog();
    };
    const onOnline = () => { void refreshCatalog(); };
    const timer = window.setInterval(onFocus, 60 * 60_000);
    window.addEventListener("online", onOnline);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("focus", onFocus);
    };
  }, [ready, refreshCatalog]);

  useEffect(() => {
    if (!ready || !store.inApp) return;
    let lastCheck = 0;
    const check = () => {
      lastCheck = Date.now();
      void updater.check().catch(() => {});
    };
    const onFocus = () => {
      if (Date.now() - lastCheck >= 15 * 60_000 || updater.snapshot()?.phase === "opened") check();
    };
    check();
    const timer = window.setInterval(check, 6 * 60 * 60_000);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", check);
    };
  }, [ready, updater]);

  // Homeschool students each see the courses they started (course files are shared on disk).
  const enrolled = family && studentId ? new Set(progress.enrolled ?? []) : null;
  const myCourses = enrolled ? courses.filter((c) => enrolled.has(c.id)) : courses;
  const allBanks = [...myCourses.flatMap((c) => c.banks), ...standalone];

  // Capture from the live persisted profile under CAS; stale async results never replace
  // another learner or a newer answer. Ledger updates merge independently of raw progress.
  const competencyEvidenceVersion = JSON.stringify([progress.attempts, progress.stats, progress.enrolled]);
  useEffect(() => {
    if (!ready || (family && !studentId)) return;
    const selected = store.activeStudent();
    let active = true;
    setCompetencySync({ pending: true, error: "" });
    Promise.resolve().then(() => {
      const graph = resolveCompetencyEvidence(FOUNDATION_COMPETENCIES, courses, { allowMissingCourses: true });
      return store.syncCompetencyState(selected, graph, courses);
    }).then(fresh => {
      if (!active || store.activeStudent() !== selected) return;
      if (JSON.stringify(progressRef.current.competencies) !== JSON.stringify(fresh.competencies)) {
        const merged = { ...progressRef.current, competencies: fresh.competencies };
        progressRef.current = merged; setProgressState(merged);
      }
      setCompetencySync({ pending: false, error: "" });
    }, error => {
      if (active && store.activeStudent() === selected) setCompetencySync({ pending: false, error: error instanceof Error ? error.message : String(error) });
    });
    return () => { active = false; };
  }, [ready, courses, studentId, competencyEvidenceVersion, !!family, competencyRetry]);


  // Website addresses: app.erudior.com/<course>, /<course>/lessons/<id>, … (see lib/routes.ts).
  // An address typed or reloaded is opened once the courses (and the catalog) are known.
  const pendingPath = useRef<string | null>(
    ROUTES && window.location.pathname !== "/" ? window.location.pathname + window.location.search : null,
  );
  const skipResolvingPathWrite = useRef(false);
  const fromPop = useRef(false);
  const displayedHistory = useRef<DisplayedHistory>({ url: window.location.pathname + window.location.search + window.location.hash, state: window.history.state });
  const restoringHistory = useRef(false);
  const lastPage = useRef<string | null>(null);
  const routeCourses = (): RouteCourse[] => {
    const seen = new Map<string, RouteCourse>();
    for (const c of [...courses, ...CATALOG]) if (!seen.has(c.id)) seen.set(c.id, { id: c.id, title: c.title });
    return [...seen.values()];
  };
  const bankCourse = (bankId: string) => allBanks.find((b) => b.id === bankId)?.courseId;

  useEffect(() => {
    if (!ROUTES || !ready || !pendingPath.current) return;
    const url = new URL(pendingPath.current, window.location.origin);
    const v = pathToView(url.pathname, url.search, family ? courses : myCourses, CATALOG);
    // A shared-device deep link waits for explicit learner selection; never select
    // a child from the URL or discard the requested reviewed-content destination.
    if (family && !studentId && view.name === "who" && v && v.name !== "parent") return;
    if (v || catalogTried) {
      pendingPath.current = null;
      if (v && (view.name === "library" || (v.name === "parent" && view.name === "who"))) {
        // A direct adult-area link may open the existing password gate without
        // selecting a child first. It never unlocks the adult area.
        // The route writer below runs in this same effect cycle with the old
        // startup view. Wait for this state update before writing history, so
        // loading/reloading a deep link replaces its own entry, not a fake "/".
        skipResolvingPathWrite.current = true;
        setView(v);
      } else setView((cur) => ({ ...cur })); // write the address for the screen we're on
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, catalogTried, courses, studentId, family]);

  useEffect(() => {
    if (!ROUTES || !ready || pendingPath.current) return;
    if (skipResolvingPathWrite.current) {
      skipResolvingPathWrite.current = false;
      return;
    }
    const key = pageKey(view);
    const path = withGuestSession(viewToPath(view, routeCourses(), bankCourse));
    const id = "courseId" in view ? view.courseId : view.name === "overview" ? view.catalogId : null;
    const courseTitle = id ? routeCourses().find((c) => c.id === id)?.title : null;
    const title = courseTitle ? `${courseTitle} · Erudior` : "Erudior";
    // What search engines see: a catalog course's overview is its public page (schema.org Course);
    // the library and community lists are indexable; personal screens are not.
    const entry = id ? CATALOG.find((e) => e.id === id) : null;
    if (entry) setSeo({ title, description: entry.description, url: courseUrl(entry.title), jsonLd: view.name === "overview" ? courseJsonLd(entry) : undefined });
    else if (view.name === "library")
      setSeo({ title: "Free courses · Erudior", description: `Free courses: ${CATALOG.map((e) => e.title).join(", ")}.`, url: APP_ORIGIN + "/" });
    else if (view.name === "communityCourse") setSeo({ title: "Community course · Erudior", description: "Read a community course and start learning without an account.", url: APP_ORIGIN + "/community/" + encodeURIComponent(view.id) });
    else if (view.name === "community") setSeo({ title: "Community courses · Erudior", description: "Free courses written by people who use Erudior.", url: APP_ORIGIN + "/community" });
    else if (view.name === "legal") setSeo({ title: `${LEGAL_TITLES[view.page]} · Erudior`, url: `${SITE_ORIGIN}/${view.page}` });
    else setSeo({ title, noindex: true });
    if (fromPop.current) {
      fromPop.current = false;
      lastPage.current = key;
      return;
    }
    const write = (push: boolean) => {
      const fn = push ? window.history.pushState : window.history.replaceState;
      const position = navigationPosition(displayedHistory.current.state) ?? newNavigationPosition();
      if (push) position.index += 1;
      try {
        fn.call(window.history, withNavigationPosition(TEMPORARY_GUEST ? {} : { erudiorView: view }, position), "", path);
      } catch {
        fn.call(window.history, withNavigationPosition({}, position), "", path); // retain routing position if view state can't be stored
      }
      displayedHistory.current = { url: window.location.pathname + window.location.search + window.location.hash, state: window.history.state };
    };
    write(lastPage.current !== null && lastPage.current !== key);
    lastPage.current = key;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, ready]);

  useEffect(() => {
    if (!ROUTES) return;
    const onPop = (e: PopStateEvent) => {
      if (restoringHistory.current && sameNavigationPosition(e.state, displayedHistory.current.state)) {
        restoringHistory.current = false;
        return;
      }
      restoringHistory.current = false;
      if (!requestNavigation("history")) {
        const restored = restoreBlockedPop(window.history, displayedHistory.current, e.state);
        restoringHistory.current = restored.traversing;
        displayedHistory.current = restored.displayed;
        return;
      }
      pendingPath.current = null;
      displayedHistory.current = { url: window.location.pathname + window.location.search + window.location.hash, state: e.state };
      const saved = (e.state as { erudiorView?: View } | null)?.erudiorView;
      const v = saved
        ? restorable(saved)
        : pathToView(window.location.pathname, window.location.search, family ? courses : myCourses, CATALOG) ?? { name: "library" };
      fromPop.current = true;
      setView(v);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, studentId]);

  // Look for an unfinished session whenever we're not inside one.
  const banksKey = allBanks.map((b) => b.id + b.questions.length).join();
  useEffect(() => {
    if (!ready || view.name === "run" || (family && !studentId)) return;
    store
      .loadSessionState()
      .then((text) => setResumable(text ? restoreRun(text, allBanks) : null))
      .catch(() => setResumable(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, view, banksKey, studentId]);

  const [reviewDigests, setReviewDigests] = useState<Map<Course, string>>(new Map());
  useEffect(() => { let live = true; Promise.all(courses.filter(c => c.community).map(async c => [c, await parentCourseDigest(c)] as const)).then(entries => { if (live) setReviewDigests(new Map(entries)); }).catch(() => { if (live) setReviewDigests(new Map()); }); return () => { live = false; }; }, [courses]);

  const enroll = useCallback(
    async (id: string, fromCatalog = false) => {
      const previous = progressRef.current;
      let p = fromCatalog ? carryForwardLessons(id, previous) : previous;
      if (family && studentId && !p.enrolled?.includes(id))
        p = { ...p, enrolled: [...(p.enrolled ?? []), id] };
      if (p !== previous) await setProgress(p);
    },
    [family, studentId, setProgress],
  );

  const saveCourse = useCallback(
    async (course: Course, options?: { enroll?: boolean }) => {
      renderSessionGuard();
      // Bank/deck editors share this boundary: no alternate editor may persist
      // deletion of a question still used by a lesson or reading section.
      const issues = validateCourseIntegrity(course);
      if (issues.length) throw Error("Cannot save course: " + issues.map(issue => `${issue.path}: ${issue.message}`).join("; "));
      await store.saveCourse(course);
      renderSessionGuard();
      // Shared authored imports must not mutate whichever learner switches in while I/O is pending.
      if (options?.enroll !== false) await enroll(course.id);
      await reload();
    },
    [reload, enroll, sessionEpoch],
  );

  const assignmentBlock = useCallback(
    (courseId: string): string | null => {
      if (!student) return null;
      const source = courses.find(c => c.id === courseId);
      if (!isClassroom(family) && (source?.community || courseId.startsWith("community-"))) {
        const assignment = student.assigned.find(a => a.courseId === courseId);
        if (!source || !hasParentCourseReview(student.id, source, reviewDigests.get(source), assignment?.communityReview)) return "Parent review required for this exact community version";
      }
      if (isClassroom(family)) {
        const mine = classesOf(family!, student.id);
        if (mine.some((c) => c.assignments.some((a) => a.courseId === courseId) || c.freeChoice)) return null;
        return "Not assigned in your class";
      }
      const finished = (id: string) => courseFinished(id, progressRef.current, courses.find((c) => c.id === id)).done;
      const current = currentAssignments(student, finished);
      if (current.has(courseId)) return null;
      const a = student.assigned.find((x) => x.courseId === courseId);
      if (a) {
        if (finished(courseId)) return null;
        const before = student.assigned.find((x) => x.subject === a.subject && current.has(x.courseId));
        return before ? `Starts after ${CATALOG.find((e) => e.id === before.courseId)?.title ?? before.courseId}` : null;
      }
      return student.freeChoice ? null : "Not assigned yet; ask a parent";
    },
    [student, courses, family, reviewDigests],
  );

  const openAuthorizedStudent = useCallback(
    async (id: string) => {
      assertLocalLearner(id);
      const lease = captureLocalSession();
      adultAccess.current = {unlocked:false,parentView:false}; setParentUnlocked(false);
      const request = ++studentSelectionRequest.current;
      if (!await store.competencyProfileExists(id)) throw Error("This learner no longer exists.");
      // Read the selected files without changing the active student's storage context.
      const guard = async () => { lease(); assertLocalLearner(id); if (request !== studentSelectionRequest.current || !await store.competencyProfileExists(id)) throw Error("Learner changed or was deleted during selection."); };
      await guard();
      let p = await store.loadProfileProgress(id);
      if (migrateVocabKeys(p,courses) !== p) p = await store.updateProfileProgress(id,async current => { await guard(); return migrateVocabKeys(current,courses); });
      await guard();
      if (request !== studentSelectionRequest.current) return;
      store.useStudentFiles(id);
      progressRef.current = p;
      setProgressState(p);
      setStudentId(id);
      setResumable(null);
      setView({ name: "library" });
    },
    [courses],
  );

  const persistGateFamily = async (next: Family) => {
    const expected = family;
    if (!expected || (!gateRef.current && (viewRef.current.name !== "parent" || adultAccess.current.unlocked))) throw Error("Authentication screen changed. Try again.");
    if (JSON.stringify({...next,parent:expected.parent}) !== JSON.stringify(expected)) throw Error("Authentication cannot change learner settings.");
    const currentGate = gateRef.current;
    await store.updateFamilyAuthentication(expected,next,()=>{
      if(currentGate !== gateRef.current || (!currentGate && (viewRef.current.name !== "parent" || adultAccess.current.unlocked))) throw Error("Authentication screen changed. Try again.");
    });
    setFamilyState(next);
  };
  const lockWorkspace = useCallback(() => {
    lockLocalSession(); ++studentSelectionRequest.current;
    adultAccess.current = {unlocked:false,parentView:false};
    documentUnlockedCredential.current = null;
    lockedRef.current = true; setLocalLocked(true);
    sensitiveResolver.current?.(null); sensitiveResolver.current=null;
    setGate(null); refreshLocalSession(x=>x+1);
  }, []);
  const chooseStudent = async (id: string) => {
    if (!family?.students.some(s=>s.id===id)) throw Error("This learner no longer exists.");
    if (!requestNavigation("app", {name:"library"})) return;
    lockWorkspace(); setGate({kind:"learner",id});
  };
  const reauthenticateAdult = (): Promise<(() => void) | null> => {
    if (!family || !adultAccess.current.unlocked || !adultAccess.current.parentView || sensitiveResolver.current) return Promise.resolve(null);
    lockWorkspace(); setGate({kind:"sensitive"});
    return new Promise(resolve => { sensitiveResolver.current=resolve; });
  };
  const finishGate = async (f: Family) => {
    const requested = gateRef.current;
    if (!requested) return;
    try {
      const fresh = await loadFamily();
      if (!fresh || JSON.stringify(fresh.parent) !== JSON.stringify(f.parent)) throw Error("Family changed. Authenticate again.");
      if (requested !== gateRef.current) return;
      bindLocalSessionCredential(f.parent);
      documentUnlockedCredential.current = JSON.stringify(f.parent.password);
      if (requested.kind === "sensitive" || (requested.kind === "resume" && viewRef.current.name === "parent")) {
        unlockLocalAdult(); adultAccess.current={unlocked:true,parentView:true}; setParentUnlocked(true);
      } else {
        const id = requested.id ?? studentId;
        if (!id || !fresh.students.some(s=>s.id===id) || !await store.competencyProfileExists(id)) throw Error("Learner no longer exists. Reload Family.");
        if (requested !== gateRef.current) return;
        unlockLocalLearner(id); setParentUnlocked(false);
        if (requested.kind === "learner") await openAuthorizedStudent(id);
      }
      lockedRef.current=false; setLocalLocked(false); setGate(null); refreshLocalSession(x=>x+1);
      const resolve=sensitiveResolver.current; sensitiveResolver.current=null;
      resolve?.(captureLocalSession());
    } catch(e) { toast((e as Error).message); lockWorkspace(); }
  };
  useEffect(()=>{ if(localLocked && !gate) document.querySelector<HTMLButtonElement>(".local-session-lock button")?.focus(); },[localLocked,gate]);
  useEffect(() => registerNavigationGuard(() => !lockedRef.current && !gateRef.current), []);
  useEffect(()=>{
    const protectHiddenShortcuts=(event:KeyboardEvent)=>{
      if(!lockedRef.current && !gateRef.current && !concealedRef.current)return;
      if(event.target instanceof Element && event.target.closest(".local-session-lock"))return;
      event.preventDefault(); event.stopImmediatePropagation();
      if(event.key==="Tab")document.querySelector<HTMLElement>(".local-session-lock input:not([disabled]), .local-session-lock button:not([disabled])")?.focus();
    };
    window.addEventListener("keydown",protectHiddenShortcuts,true);
    window.addEventListener("keyup",protectHiddenShortcuts,true);
    return()=>{window.removeEventListener("keydown",protectHiddenShortcuts,true);window.removeEventListener("keyup",protectHiddenShortcuts,true);};
  }, []);

  const lifecycleContext = useRef({family: !!family, active: !!studentId || parentUnlocked});
  lifecycleContext.current = {family: !!family, active: !!studentId || parentUnlocked};
  const nativeLifecycleConsumer = useRef(createNativeLifecycleConsumer());
  const lifecycleActivityAt = useRef(Date.now());
  useEffect(() => { lifecycleActivityAt.current = Date.now(); }, [sessionEpoch]);
  useEffect(() => {
    let hiddenAt:number|null=null, nativePaused=false;
    const relevant=()=>lifecycleContext.current.family && lifecycleContext.current.active;
    const activity=()=>{ if (!document.hidden && !lockedRef.current) lifecycleActivityAt.current=Date.now(); };
    const conceal=()=>{ if(!relevant())return; concealedRef.current=true; setConcealed(true); if(hiddenAt===null)hiddenAt=Date.now(); };
    const reveal=()=>{ if(document.hidden || nativePaused)return; if(relevant() && hiddenAt!==null && Date.now()-hiddenAt>=30_000)lockWorkspace(); hiddenAt=null; concealedRef.current=false; setConcealed(false); };
    const visibility=()=>{ if(document.hidden)conceal(); else reveal(); };
    // Stable across auth/learner renders. Cancel only after flushSync commits the
    // validated event, so native can safely remove its own concealment shield.
    const nativeLifecycle=(event:Event)=>{
      if(!event.cancelable)return;
      const detail=(event as CustomEvent).detail;
      if(nativeLifecycleConsumer.current(detail,{
        conceal:()=>{nativePaused=true;conceal();},
        reveal:()=>{nativePaused=false;reveal();},
        lock:()=>{if(lifecycleContext.current.family && !lockedRef.current)lockWorkspace();},
      },flushSync))event.preventDefault();
    };
    window.addEventListener("erudior-native-lifecycle",nativeLifecycle);
    const tick=window.setInterval(()=>{ if(!relevant() || lockedRef.current)return; if((hiddenAt!==null && Date.now()-hiddenAt>=30_000) || Date.now()-lifecycleActivityAt.current>=10*60_000)lockWorkspace(); },1000);
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("blur",conceal); window.addEventListener("focus",reveal);
    for(const name of ["pointerdown","keydown","touchstart"])document.addEventListener(name,activity,{passive:true});
    return()=>{window.removeEventListener("erudior-native-lifecycle",nativeLifecycle);window.clearInterval(tick);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",conceal);window.removeEventListener("focus",reveal);for(const name of ["pointerdown","keydown","touchstart"])document.removeEventListener(name,activity);};
  }, [lockWorkspace]);

  useEffect(() => {
    if (!family || localLocked || gate || localSessionLocked()) return;
    let alive=true, checking=false;
    const check=async()=>{
      if(checking)return;checking=true;
      try {
        const current=await loadFamily();
        if(!alive)return;
        if(!current || (studentId && (!current.students.some(s=>s.id===studentId) || !await store.competencyProfileExists(studentId)))) { lockWorkspace(); return; }
        try { assertLocalSessionCredential(current.parent); }
        catch { setFamilyState(current); lockWorkspace(); }
      } catch { if(alive)lockWorkspace(); }
      finally {checking=false;}
    };
    const timer=window.setInterval(()=>void check(),5000);
    window.addEventListener("focus",check);
    return()=>{alive=false;window.clearInterval(timer);window.removeEventListener("focus",check);};
  }, [family,studentId,localLocked,gate,sessionEpoch,lockWorkspace]);

  const setFamily = useCallback(async (f: Family, authorization?: () => void) => {
    let expected = family;
    if (!expected) throw Error("Family changed. Reopen the workspace.");
    if (authorization) {
      authorization(); const fresh = await loadFamily(); authorization();
      if (!fresh || JSON.stringify({...fresh,parent:expected.parent}) !== JSON.stringify(expected) || JSON.stringify(fresh.parent.password) !== JSON.stringify(expected!.parent.password) || JSON.stringify(fresh.parent.pin) !== JSON.stringify(expected.parent.pin) || JSON.stringify(fresh.parent.recovery) !== JSON.stringify(expected.parent.recovery)) throw Error("Family changed during authentication. Reopen settings.");
      const requestedParent = f.parent;
      f = {...f,parent:{...fresh.parent,...requestedParent,failures:fresh.parent.failures,lockedUntil:fresh.parent.lockedUntil}};
      expected=fresh;
    }
    const wasUnlocked = adultAccess.current.unlocked;
    const lease = authorization ?? renderSessionGuard;
    const assertScope = () => {
      lease(); assertLocalAdult();
      if (viewRef.current.name !== "parent") throw Error("Reopen the supervising-adult area before changing family settings.");
      if (wasUnlocked && (!adultAccess.current.unlocked || !adultAccess.current.parentView || documentUnlockedCredential.current !== JSON.stringify(expected!.parent.password))) throw Error("Adult access changed. Lock and reopen Family.");
      if (!wasUnlocked && JSON.stringify({...f,parent:expected!.parent}) !== JSON.stringify(expected)) throw Error("Unlock Family before changing learner plans.");
    };
    assertScope();
    await store.updateState("family", old => {
      assertScope();
      const current = old ? JSON.parse(old) as Family : null;
      if (!current || JSON.stringify({...current,reminders:current.reminders ?? [],done:current.done ?? []}) !== JSON.stringify(expected)) throw Error("Family changed in another view. Reload before saving; your changes were not written.");
      return JSON.stringify(f);
    });
    setFamilyState(f);
    if (JSON.stringify(f.parent.password)!==JSON.stringify(expected.parent.password) || JSON.stringify(f.parent.pin)!==JSON.stringify(expected.parent.pin)) lockWorkspace();
  }, [family, sessionEpoch, lockWorkspace]);

  // Leaving the parent area locks it again.
  useEffect(() => {
    if (view.name !== "parent" && parentUnlocked && !localLocked) {
      if(studentId) unlockLocalLearner(studentId); else lockLocalSession();
      setParentUnlocked(false); refreshLocalSession(x=>x+1);
    }
  }, [view.name, parentUnlocked, localLocked, studentId]);

  const addCourse = useCallback(
    async (id: string, requestedPath?: string) => {
      if (courseOpening.current?.view === viewRef.current && courseOpening.current.profile === store.activeStudent() && courseOpening.current.selection === studentSelectionRequest.current) return;
      const entry = CATALOG.find((e) => e.id === id);
      if (!entry) return;
      const needs = prerequisites(entry, progressRef.current).filter((r) => !r.done);
      if (!publicLearning && needs.length) {
        toast(`Finish ${needs.map((r) => r.title).join(" and ")} first`);
        return;
      }
      const blocked = assignmentBlock(id);
      if (blocked) { toast(blocked); return; }
      const initialView = viewRef.current, profile = store.activeStudent(), selection = studentSelectionRequest.current;
      const current = () => viewRef.current === initialView && store.activeStudent() === profile && studentSelectionRequest.current === selection;
      const request = { view: initialView, profile, selection };
      courseOpening.current = request; setCourseOpenError(null);
      try {
        // Only the signed catalog loader can supply an official course. A link never
        // supplies course bytes, an approval, a learner identity or enrollment authority.
        if (!courses.some((c) => c.id === id)) {
          const downloaded = normalizeCourse(await loadCatalogCourse(entry));
          if (!current()) return;
          if (HOMESCHOOL && JSON.stringify(await loadFamily()) !== JSON.stringify(family)) throw Error("Family assignments changed. Reopen the course.");
          if (!current()) return;
          await store.saveCourse(downloaded);
        }
        if (HOMESCHOOL && JSON.stringify(await loadFamily()) !== JSON.stringify(family)) throw Error("Family assignments changed. Reopen the course.");
        if (!current()) return;
        await enroll(id, true);
        if (!current()) return;
        await reload();
        if (!current()) return;
        const linked = requestedPath ? pathToView(requestedPath, "", [entry], []) : null;
        const target = linked && "courseId" in linked && linked.courseId === id ? linked : { name: "course" as const, courseId: id };
        if (requestNavigation("app", target)) setView(target);
      } catch (e) {
        if (!store.inApp && isStaleChunkError(e) && reloadForNewBuild()) return;
        if (current()) {
          const moduleUnavailable = /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk [\w-]+ failed/i.test(String(e));
          setCourseOpenError({
            message: moduleUnavailable
              ? `Couldn't open "${entry.title}". Reconnect if offline, then reload the app and open the course again. Your saved learning records are kept.`
              : `Couldn't open "${entry.title}": ${String(e)}. Your existing learning records are preserved. Retry when ready.`,
            reload: moduleUnavailable,
          });
        }
      } finally { if (courseOpening.current === request) courseOpening.current = null; }
    },
    [reload, toast, assignmentBlock, courses, enroll, publicLearning, family],
  );

  const addCommunityCourse = async (id: string, throwOnError = false) => {
    // A public detail link is discovery, never enrollment or family approval.
    // Do not let an in-flight download install into a newly selected profile.
    if (family) { toast("Review community courses with the supervising adult before adding them to a learning plan."); return; }
    const initialView = viewRef.current, profile = store.activeStudent(), selection = studentSelectionRequest.current;
    const current = () => viewRef.current === initialView && store.activeStudent() === profile && studentSelectionRequest.current === selection;
    if (courseOpening.current?.view === initialView) return;
    const request = { view: initialView, profile, selection };
    courseOpening.current = request;
    try {
      const course = normalizeCourse(await downloadCommunityCourse(id));
      if (!current()) return;
      if (HOMESCHOOL && await loadFamily()) throw Error("Family access changed. Reopen the course with the supervising adult.");
      if (!current()) return;
      await saveCourse(course);
      if (!current()) return;
      const target = { name: "course" as const, courseId: course.id };
      if (requestNavigation("app", target)) setView(target);
    } catch (e) {
      if (current()) {
        toast(`Couldn't add the course: ${(e as Error).message}`);
        if (throwOnError) throw e;
      }
    } finally { if (courseOpening.current === request) courseOpening.current = null; }
  };

  const classroomAccess = useMemo(() => {
    const guard = captureLocalSession();
    const selected = studentId, selection = studentSelectionRequest.current;
    const currentFamily = async () => {
      guard();
      if (!HOMESCHOOL || TEMPORARY_GUEST) throw Error("Classroom collaboration is available in the configured local app.");
      const current = await loadFamily();
      guard();
      if (!current || !isClassroom(current)) throw Error("Open a configured local Classroom workspace.");
      assertLocalSessionCredential(current.parent);
      const deleted = validateClassroomSubmissionState(await store.loadState("classroom-submissions")).deletedStudentIds ?? [];
      guard();
      if (current.students.some(s => deleted.includes(s.id))) throw Error("Learner removal is still in progress. Finish removal before reopening class collaboration.");
      return current;
    };
    const authorizeAdult = async () => {
      guard(); assertLocalAdult();
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the teacher area before opening class collaboration.");
      const current = await currentFamily();
      if (documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Teacher credentials changed. Lock and reopen Classroom.");
      guard(); assertLocalAdult();
      return {authorityKey: JSON.stringify(current.parent)};
    };
    const peerSources = async (classId: string) => {
      await authorizeAdult();
      const current = await currentFamily(), receipts = await loadClassroomSubmissions();
      await authorizeAdult();
      if (JSON.stringify(current) !== JSON.stringify(await currentFamily())) throw Error("Class membership changed. Reload the source selection.");
      return classroomPeerSourceOptions(current,classId,receipts);
    };
    const workflows = createClassroomWorkflowStore({
      read: () => store.loadState("classroom-workflows"),
      update: change => store.updateState("classroom-workflows",change),
      family: currentFamily,
      authorizeAdult,
      learnerContext: async () => {
        guard(); assertLocalLearner(selected);
        if (!selected || store.activeStudent() !== selected || studentSelectionRequest.current !== selection) throw Error("Learner changed. Reopen My classroom.");
        const current = await currentFamily();
        if (!current.students.some(s => s.id === selected) || !await store.competencyProfileExists(selected)) throw Error("This learner is no longer available.");
        guard(); assertLocalLearner(selected);
        if (store.activeStudent() !== selected || studentSelectionRequest.current !== selection) throw Error("Learner changed. Reopen My classroom.");
        return {studentId:selected};
      },
      resolvePeerSource: async (classId,key) => resolveClassroomPeerSource(await peerSources(classId),key),
      peerSourceCurrent: async (classId,source) => {
        const current = await currentFamily();
        const receipts = await loadClassroomSubmissions();
        guard();
        if (JSON.stringify(current) !== JSON.stringify(await currentFamily())) return false;
        const exact = classroomPeerSourceOptions(current,classId,receipts).find(o => o.key === source.key);
        return !!exact && exact.studentId === source.studentId && exact.receiptId === source.receiptId && exact.version === source.version && exact.text === source.text;
      },
      now: () => new Date().toISOString(),
    });
    return {workflows,peerSources};
  }, [studentId, sessionEpoch]);

  const competencyAdultStore = createCompetencyStore({
    readProgress: store.loadProfileProgress,
    updateProgress: store.updateProfileProgress,
    studentExists: store.competencyProfileExists,
    authorize: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review learning paths.");
      const current = await loadFamily();
      if (!current || !current.students.some(s => s.id === id) || !adultAccess.current.unlocked || !adultAccess.current.parentView)
        throw Error("Adult access or learner membership changed; reopen the learning path.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent") };
    },
    now: () => new Date().toISOString(),
  });
  const competencySupervisor: CompetencySupervisorAccess = {
    load: async id => {
      const graph = resolveCompetencyEvidence(FOUNDATION_COMPETENCIES, courses, { allowMissingCourses: true });
      await competencyAdultStore.sync(id, graph, courses);
      return competencyAdultStore.load(id);
    },
    decide: async (id, input) => {
      if (!FOUNDATION_COMPETENCIES.some(s => s.id === input.skillId)) throw Error("Unknown skill.");
      const fresh = await competencyAdultStore.decide(id, input);
      if (store.activeStudent() === id) {
        const merged = { ...progressRef.current, competencies: fresh.competencies };
        progressRef.current = merged; setProgressState(merged);
      }
      return fresh;
    },
  };

  const interventionSupervisor = createInterventionStore({
    read: () => store.loadState("interventions"),
    update: change => store.updateState("interventions", change),
    readProgress: store.loadProfileProgress,
    readCourses: async () => (await store.listCourses()).courses,
    now: () => new Date().toISOString(),
    authorize: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review interventions.");
      const current = await loadFamily();
      if (!current || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult access or learner membership changed. Reopen diagnostics.");
      return {actorId:"local-supervising-adult",actorName:current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"),authorityKey:JSON.stringify(current.parent.password)};
    },
  });
  const interventionTasks = createInterventionTaskAccess({
    context: async () => {
      const profileId = store.activeStudent(), current = await loadFamily();
      if (store.activeStudent() !== profileId || (!current && profileId !== null) || (current && (!profileId || !current.students.some(s => s.id === profileId)))) throw Error("Select a current learner profile before opening support tasks.");
      return {profileId,scope:JSON.stringify(current ? {mode:current.mode,student:current.students.find(s=>s.id===profileId),classes:current.classes,password:current.parent.password} : null)};
    },
    readInterventions: () => store.loadState("interventions"),
    readProgress: store.loadProfileProgress,
    updateProgress: store.updateProfileProgress,
    readCourses: async () => (await store.listCourses()).courses,
    allowed: async (courseId, context, p, installed) => {
      const current = await loadFamily();
      if (current && context.profileId) {
        const learner = current.students.find(s => s.id === context.profileId);
        if (!learner) return "This learner profile no longer exists.";
        if (!p.enrolled?.includes(courseId)) return "Open this assigned course from the library before starting its support activity.";
        if (isClassroom(current)) {
          if (!classesOf(current, learner.id).some(c => c.freeChoice || c.assignments.some(a => a.courseId === courseId))) return "This course is not assigned in your class.";
        } else {
          const finished = (id:string) => courseFinished(id,p,installed.find(c=>c.id===id)).done;
          if (!currentAssignments(learner,finished).has(courseId) && !finished(courseId) && !learner.freeChoice) return "This course is not currently assigned. Ask the supervising adult.";
        }
      }
      const entry = CATALOG.find(c => c.id === courseId);
      if (entry && prerequisites(entry,p).some(r => !r.done)) return "Course prerequisites are not yet satisfied. Ask the supervising adult to review them.";
      return null;
    },
  });

  const advancedAssessment = createAdvancedAssessmentStore({
    read: () => store.loadState("advanced-assessment"),
    update: change => store.updateState("advanced-assessment", change),
    now: () => new Date().toISOString(),
    authorizeAdult: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review educational advanced assessments.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen advanced assessments.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"), authorityKey: JSON.stringify({password: current.parent.password, students: current.students.map(s => s.id)}) };
    },
    learnerContext: async () => {
      const selected = store.activeStudent(), current = await loadFamily();
      if (!selected || !current || !current.students.some(s => s.id === selected) || store.activeStudent() !== selected) throw Error("Select a current learner profile before opening advanced assessments.");
      return { studentId: selected, authorityKey: JSON.stringify({student: current.students.find(s => s.id === selected), password: current.parent.password}) };
    },
  });

  const scientificWorkspace = createScientificWorkspaceStore({
    read: () => store.loadState("scientific-workspace"),
    update: change => store.updateState("scientific-workspace", change),
    now: () => new Date().toISOString(),
    authorizeAdult: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review educational scientific workspaces.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen scientific workspaces.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"), authorityKey: JSON.stringify({password: current.parent.password, students: current.students.map(s => s.id)}) };
    },
    learnerContext: async () => {
      const selected = store.activeStudent(), current = await loadFamily();
      if (!selected || !current || !current.students.some(s => s.id === selected) || store.activeStudent() !== selected) throw Error("Select a current learner profile before opening scientific workspaces.");
      return { studentId: selected, authorityKey: JSON.stringify({student: current.students.find(s => s.id === selected), password: current.parent.password}) };
    },
  });

  const branchingEngine = createBranchingEngineStore({
    read: () => store.loadState("branching-engine"),
    update: change => store.updateState("branching-engine", change),
    now: () => new Date().toISOString(),
    authorizeAdult: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review fictional branching scenarios.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen branching cases.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"), authorityKey: JSON.stringify({password: current.parent.password, students: current.students.map(s => s.id)}) };
    },
    learnerContext: async () => {
      const selected = store.activeStudent(), current = await loadFamily();
      if (!selected || !current || !current.students.some(s => s.id === selected) || store.activeStudent() !== selected) throw Error("Select a current learner profile before opening branching cases.");
      return { studentId: selected, authorityKey: JSON.stringify({student: current.students.find(s => s.id === selected), password: current.parent.password}) };
    },
  });

  const instructionalEvidence = createInstructionalEvidenceStore({
    read: () => store.loadState("instructional-evidence"),
    update: change => store.updateState("instructional-evidence", change),
    readCourses: async () => (await store.listCourses()).courses,
    readProgress: async id => {
      const raw = await store.loadState(`progress-${id}`);
      return raw === null ? store.emptyProgress() : { ...store.emptyProgress(), ...JSON.parse(raw) };
    },
    readRecords: id => store.loadState(`records-${id}`),
    now: () => new Date().toISOString(),
    authorizeAdult: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review instructional workload evidence.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen instructional evidence.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"), authorityKey: JSON.stringify({password: current.parent.password, students: current.students.map(s => s.id)}) };
    },
    learnerContext: async () => {
      const selected = store.activeStudent(), current = await loadFamily();
      if (!selected || !current || !current.students.some(s => s.id === selected) || store.activeStudent() !== selected) throw Error("Select a current learner profile before opening instructional evidence.");
      return { studentId: selected, authorityKey: JSON.stringify({student: current.students.find(s => s.id === selected), password: current.parent.password}) };
    },
  });

  const transactionEngine = createTransactionEngineStore({
    read: () => store.loadState("transaction-engine"),
    update: change => store.updateState("transaction-engine", change),
    now: () => new Date().toISOString(),
    authorizeAdult: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review educational transaction simulations.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen transaction cases.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"), authorityKey: JSON.stringify({password: current.parent.password, students: current.students.map(s => s.id)}) };
    },
    learnerContext: async () => {
      const selected = store.activeStudent(), current = await loadFamily();
      if (!selected || !current || !current.students.some(s => s.id === selected) || store.activeStudent() !== selected) throw Error("Select a current learner profile before opening transaction cases.");
      return { studentId: selected, authorityKey: JSON.stringify({student: current.students.find(s => s.id === selected), password: current.parent.password}) };
    },
  });

  const documentEngine = createDocumentEngineStore({
    read: () => store.loadState("document-engine"),
    update: change => store.updateState("document-engine", change),
    now: () => new Date().toISOString(),
    authorizeAdult: async id => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to review educational documents.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || (id && !current.students.some(s => s.id === id)) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen document cases.");
      return { actorId: "local-supervising-adult", actorName: current.school?.administrator?.trim() || (isClassroom(current) ? "Teacher" : "Parent"), authorityKey: JSON.stringify({password: current.parent.password, students: current.students.map(s => s.id)}) };
    },
    learnerContext: async () => {
      const selected = store.activeStudent(), current = await loadFamily();
      if (!selected || !current || !current.students.some(s => s.id === selected) || store.activeStudent() !== selected) throw Error("Select a current learner profile before opening document cases.");
      return { studentId: selected, authorityKey: JSON.stringify({student: current.students.find(s => s.id === selected), password: current.parent.password}) };
    },
  });

  const learnerPrivacy = useMemo(() => createLearnerPrivacyStore({
    read: () => store.loadState("learner-privacy"),
    update: change => store.updateState("learner-privacy", change),
    courses: async () => (await store.listCourses()).courses,
    progress: id => store.loadProfileProgress(id),
    updateProgress: (id, change) => store.updateProfileProgress(id, change),
    anonymous: {
      read: () => store.readAnonymousPrivacy(),
      erase: (expected, guard) => store.eraseAnonymousPrivacy(expected, guard),
      recover: (expected, progress, session, files, guard) => store.recoverAnonymousPrivacy(expected, progress, session, files, guard),
      sources: async () => {
        const [courses, banks] = await Promise.all([store.listCourses(), store.listBanks()]);
        return { courses: courses.courses, banks: [...banks.banks, ...courses.courses.flatMap(course => course.banks)] };
      },
      changed: async progress => {
        // Display only: deletion invalidates this realm's write lease until explicit reload.
        if (store.activeStudent() === null && !await loadFamily()) {
          progressRef.current = progress; setProgressState(progress); setResumable(null);
        }
      },
    },
    authorize: async id => {
      // Anonymous practice has no account or upload identity. Family privacy actions require
      // the current unlocked adult, never a learner selection or a community author cookie.
      const current = await loadFamily();
      if (id === null) {
        if (current || store.activeStudent() !== null) throw Error("Anonymous practice scope changed.");
        return "anonymous-local-device";
      }
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area for learner privacy controls.");
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || !current.students.some(s => s.id === id) || !await store.competencyProfileExists(id) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Reopen privacy controls.");
      return JSON.stringify({ password: current.parent.password, students: current.students.map(s => s.id) });
    },
    // No production remote identity provider is configured. No network call is made here.
  }), [sessionEpoch]);

  const presentationLibrary = createPresentationStore({
    read: () => store.loadState("presentations"),
    update: change => store.updateState("presentations", change),
    authorize: async () => {
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area to edit presentations.");
      const current = await loadFamily();
      if (!current || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult access changed. Reopen the presentation library.");
      return JSON.stringify(current.parent.password);
    },
  });

  const api: AppApi = {
    publicLearning,
    classroomWorkflows: classroomAccess.workflows,
    classroomPeerSources: classroomAccess.peerSources,
    learnerPrivacy,
    catalog: { ...catalogInfo, checking: catalogChecking },
    refreshCatalog,
    banks: allBanks,
    courses: myCourses,
    progress,
    competencySync,
    retryCompetencySync: () => setCompetencyRetry(n => n + 1),
    competencySupervisor,
    interventionSupervisor,
    instructionalSupervisor: instructionalEvidence.supervisor,
    instructionalLearner: instructionalEvidence.learner,
    advancedAssessmentSupervisor: advancedAssessment.supervisor,
    advancedAssessmentLearner: advancedAssessment.learner,
    scientificSupervisor: scientificWorkspace.supervisor,
    scientificLearner: scientificWorkspace.learner,
    branchingSupervisor: branchingEngine.supervisor,
    branchingLearner: branchingEngine.learner,
    transactionSupervisor: transactionEngine.supervisor,
    transactionLearner: transactionEngine.learner,
    documentSupervisor: documentEngine.supervisor,
    documentLearner: documentEngine.learner,
    loadInterventionTasks: () => interventionTasks.load(),
    importInterventionTask: async () => {
      renderSessionGuard();
      const context = await interventionTasks.context();
      const raw = await store.pickJsonFile(); if (raw === null) return false;
      const task = parseInterventionTask(raw);
      const current = await loadFamily();
      const name = current?.students.find(s=>s.id===context.profileId)?.name ?? "this local learner";
      if (!await store.confirmAction(`Import support instructions for ${name}? Goal: ${task.goal}. This file does not authenticate its sender or confer grades. Confirm it was intended for this learner.`, "Import learner support task")) return false;
      await interventionTasks.install(task,context);
      if (store.activeStudent() === context.profileId) {
        const fresh = await store.loadProfileProgress(context.profileId);
        if (store.activeStudent() === context.profileId) {const next={...progressRef.current,interventionTasks:fresh.interventionTasks};progressRef.current=next;setProgressState(next);}
      }
      return true;
    },
    exportInterventionTask: async (id,planId) => {
      renderSessionGuard();
      const state = await interventionSupervisor.load(id), plan = state.plans.find(p=>p.id===planId);
      if (!plan || interventionStatus(state,planId) !== "active") throw Error("Only an active plan can be shared as a learner task.");
      await validateInterventionActivities((await store.listCourses()).courses,plan.skillId,plan.activities);
      const refreshed = await interventionSupervisor.load(id);
      const currentPlan=refreshed.plans.find(p=>p.id===planId);
      if (!currentPlan || interventionStatus(refreshed,planId) !== "active" || !sameInterventionTask(taskFromPlan(currentPlan),taskFromPlan(plan))) throw Error("The plan changed while preparing its handoff. Reload it.");
      await store.exportText(JSON.stringify(taskFromPlan(currentPlan)),"erudior-support-task.json","Learner support task");
    },
    launchInterventionTask: async (task,activity) => {
      renderSessionGuard();
      const context = await interventionTasks.context();
      if (activity.kind === "practice" && resumable && !await store.confirmAction("Starting this assigned practice replaces the unfinished session. Continue?", "Start assigned practice")) return;
      const ready = await interventionTasks.prepare(task,activity);
      if (ready.context.profileId !== context.profileId || ready.context.scope !== context.scope) throw Error("Learner changed while confirming the activity. Reopen it.");
      let target: View;
      if (activity.kind === "lesson") target={name:"lesson",courseId:activity.courseId,lessonId:activity.lessonId!};
      else {
        const source=ready.courses.find(c=>c.id===activity.courseId)?.banks.find(b=>b.id===activity.bankId);
        if (!source) throw Error("The assigned practice bank is unavailable.");
        const ids=new Set(activity.questionIds), bank={...source,questions:source.questions.filter(q=>ids.has(q.id))};
        target={name:"run",session:{...startPractice(bank,ready.progress,{count:Math.min(10,bank.questions.length),topics:[],sections:[],filter:"all",shuffleChoices:true}),intervention:{skillId:task.skillId,baseline:ready.mastery}}};
      }
      if (!requestNavigation("app",target)) return;
      if (activity.kind === "practice" && resumable) {
        await store.saveState(context.profileId ? `session-${context.profileId}` : "session",null);
        const current=await interventionTasks.context();
        if (current.profileId!==context.profileId||current.scope!==context.scope) throw Error("Learner changed. The activity was not opened.");
        // Revalidate after asynchronous session cleanup before exposing question content.
        await interventionTasks.prepare(task,activity);
        setResumable(null);
      }
      if (requestNavigation("app",target)) {adultAccess.current={unlocked:false,parentView:false};setView(target);}
    },
    presentationLibrary,
    validatePresentation: async deck => {
      renderSessionGuard();
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the adult area before delivery.");
      const before = await loadFamily();
      const fresh = await store.listCourses();
      const after = await loadFamily();
      if (!before || !after || JSON.stringify(before.parent.password) !== JSON.stringify(after.parent.password) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority changed during source verification.");
      return presentationProblems(deck, fresh.courses);
    },
    go: (v) => {
      if (lockedRef.current || gateRef.current) return;
      if (!requestNavigation("app", v)) return;
      pendingPath.current = null;
      if (family && v.name !== "parent" && adultAccess.current.unlocked) {
        if (studentId) unlockLocalLearner(studentId); else lockLocalSession();
        refreshLocalSession(x=>x+1);
      }
      if (v.name !== "parent") { adultAccess.current = { unlocked: false, parentView: false }; setParentUnlocked(false); }
      // Starting a new session replaces the saved one, so ask first.
      if (v.name === "run" && !v.initial && resumable) {
        const s = runSummary(resumable);
        const what = resumable.session.mode === "exam" ? "exam" : "practice session";
        store
          .confirmAction(
            `You have an unfinished ${what} in ${resumable.session.bankTitle} (${s.answered} of ${s.total} answered). Starting a new one discards it. Continue?`,
            "Start new session",
          )
          .then(async (ok) => {
            if (!ok || !requestNavigation("app", v)) return;
            await saveLearnerSession(null);
            setResumable(null);
            if (requestNavigation("app", v)) setView(v);
          }).catch(e => toast((e as Error).message));
        return;
      }
      setView(v);
    },
    toast,
    reload,
    setProgress,
    updateProgress: (fn) => setProgress(fn(progressRef.current)),
    saveLearnerSession,
    updateLearningPathways: async (fn) => {
      renderSessionGuard();
      const selected = studentId;
      const selection = studentSelectionRequest.current;
      const generation = progressRef.current.anonymousGeneration ?? 0;
      const assertProfile = async () => {
        renderSessionGuard();
        if (store.activeStudent() !== selected || studentSelectionRequest.current !== selection) throw Error("The learner changed. Reopen the pathway.");
        if (selected !== null && !await store.competencyProfileExists(selected)) throw Error("This learner profile no longer exists.");
      };
      await assertProfile();
      const fresh = await store.updateProfileProgress(selected, async current => {
        await assertProfile();
        if (selected === null && (current.anonymousGeneration ?? 0) !== generation) throw Error("Local learning data changed. Reload before editing a pathway.");
        const paths = parseLearningPathways(fn(parseLearningPathways(current.learningPathways)));
        return { ...current, learningPathways: paths };
      });
      if (store.activeStudent() === selected && studentSelectionRequest.current === selection
          && (selected !== null || (progressRef.current.anonymousGeneration ?? 0) === generation)) {
        const merged = { ...progressRef.current, learningPathways: fresh.learningPathways };
        progressRef.current = merged;
        setProgressState(merged);
      }
    },
    refreshStudentWorkspace: async () => {
      renderSessionGuard();
      const selected = studentId;
      const selection = studentSelectionRequest.current;
      const priorWorkspace = JSON.stringify(progressRef.current.studentWorkspace);
      const generation = progressRef.current.anonymousGeneration ?? 0;
      const fresh = await store.loadProfileProgress(selected);
      renderSessionGuard();
      if (store.activeStudent() !== selected || studentSelectionRequest.current !== selection) throw Error("The learner changed. Reopen the workspace.");
      if (selected !== null && !await store.competencyProfileExists(selected)) throw Error("This learner profile no longer exists.");
      renderSessionGuard();
      if (store.activeStudent() !== selected || studentSelectionRequest.current !== selection) throw Error("The learner changed. Reopen the workspace.");
      if (selected === null && ((fresh.anonymousGeneration ?? 0) !== generation || (progressRef.current.anonymousGeneration ?? 0) !== generation)) throw Error("Local learning data changed. Reload the app before continuing.");
      if (JSON.stringify(progressRef.current.studentWorkspace) !== priorWorkspace) throw Error("Workspace changed while refreshing. Try again.");
      const merged = { ...progressRef.current, studentWorkspace: parseStudentWorkspace(fresh.studentWorkspace) };
      progressRef.current = merged;
      setProgressState(merged);
    },
    updateStudentWorkspace: async (fn) => {
      renderSessionGuard();
      const selected = studentId;
      const selection = studentSelectionRequest.current;
      const generation = progressRef.current.anonymousGeneration ?? 0;
      const assertProfile = async (current?: Progress) => {
        const assertSelection = () => {
          renderSessionGuard();
        if (store.activeStudent() !== selected || studentSelectionRequest.current !== selection) throw Error("The learner changed. Reopen the workspace.");
          if (selected === null && ((progressRef.current.anonymousGeneration ?? 0) !== generation || current && (current.anonymousGeneration ?? 0) !== generation)) throw Error("Local learning data changed. Reload before editing a workspace.");
        };
        assertSelection();
        if (selected !== null && !await store.competencyProfileExists(selected)) throw Error("This learner profile no longer exists.");
        assertSelection();
      };
      const fresh = await store.updateStudentWorkspaceProfile(selected, fn, assertProfile);
      if (store.activeStudent() === selected && studentSelectionRequest.current === selection
          && (selected !== null || (progressRef.current.anonymousGeneration ?? 0) === generation)) {
        const merged = { ...progressRef.current, studentWorkspace: fresh.studentWorkspace };
        progressRef.current = merged;
        setProgressState(merged);
      }
    },
    saveCourse,
    addCourse,
    importInteroperabilityBank: async (xml) => {
      renderSessionGuard();
      // A file never carries adult authority, a published source identity, or credit.
      const assertAdult = async () => {
        renderSessionGuard(); assertLocalAdult();
        if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the supervising-adult area before importing content.");
        const current = await loadFamily();
        if (!current || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult access changed; reopen content exchange.");
        return JSON.stringify(current.parent.password);
      };
      const authority = await assertAdult();
      const bank = qtiChoiceToBank(importQtiItem(xml), `qti-${crypto.randomUUID()}`);
      if (await assertAdult() !== authority) throw Error("Supervising adult changed; review the import again.");
      await store.saveBank(bank); // New random standalone ID only; never replaces an installed source.
      // A refresh failure must not misreport a completed save and invite a duplicate retry.
      try { await reload(); } catch { toast("The new bank was saved. Reopen the library to refresh its listing."); }
    },
    saveBank: async (bank) => {
      renderSessionGuard();
      if (bank.courseId) {
        const course = courses.find((c) => c.id === bank.courseId);
        if (!course) throw new Error("This bank's course is missing.");
        await saveCourse(withBank(course, bank));
      } else {
        await store.saveBank(bank);
        await reload();
      }
    },
    deleteBank: async (bank) => {
      renderSessionGuard();
      if (bank.courseId) {
        const course = courses.find((c) => c.id === bank.courseId);
        if (course) await saveCourse({ ...course, banks: course.banks.filter((b) => b.id !== bank.id) });
      } else {
        await store.deleteBank(bank.id);
        await reload();
      }
    },
    checkAppUpdate: () => updater.check(true),
    bankBack: (bank) =>
      bank.courseId ? { name: "course", courseId: bank.courseId, tab: "banks" } : { name: "library" },
    homeschool: HOMESCHOOL,
    family,
    student,
    setFamily,
    reloadClassroomState: async () => {
      const selected = store.activeStudent();
      const [freshFamily, freshProgress] = await Promise.all([loadFamily(), store.loadProgress()]);
      setFamilyState(freshFamily);
      if (store.activeStudent() === selected) { progressRef.current = freshProgress; setProgressState(freshProgress); }
      await reload();
    },
    chooseStudent,
    reauthenticateAdult,
    authorizeAcademicRecords: async id => {
      renderSessionGuard(); assertLocalAdult();
      if (!adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Unlock the adult area before opening academic records.");
      const current = await loadFamily();
      if (!current || documentUnlockedCredential.current !== JSON.stringify(current.parent.password) || !current.students.some(s => s.id === id) || !await store.competencyProfileExists(id) || !adultAccess.current.unlocked || !adultAccess.current.parentView) throw Error("Adult authority or learner membership changed. Lock and reopen academic records.");
      renderSessionGuard(); assertLocalAdult();
    },
    allCourses: courses,
    assignmentBlock,
    startAssignedCourse: async id => {
      renderSessionGuard();
      const course = courses.find(c => c.id === id);
      if (!course || CATALOG.some(c => c.id === id)) { await addCourse(id); return; }
      const selected = store.activeStudent(), capturedFamily = family, selectedRequest = studentSelectionRequest.current;
      const guard = async () => {
        renderSessionGuard();
        if (!selected || store.activeStudent() !== selected || selectedRequest !== studentSelectionRequest.current) throw Error("Learner changed. Reopen the assigned course.");
        const fresh = await loadFamily();
        if (!fresh || JSON.stringify(fresh) !== JSON.stringify(capturedFamily) || !await store.competencyProfileExists(selected)) throw Error("Assignments changed. Reload Family before starting.");
        const reason = assignmentBlock(id); if (reason) throw Error(reason);
        const saved = await store.loadStoredCourseSnapshot(id);
        if (!saved || await parentCourseDigest(saved.course) !== await parentCourseDigest(course)) throw Error("Course changed. Ask the parent to review the current version.");
        if (store.activeStudent() !== selected || selectedRequest !== studentSelectionRequest.current) throw Error("Learner changed. Reopen the assigned course.");
      };
      try {
        await guard();
        await store.updateProfileProgress(selected, async p => { await guard(); return {...p,enrolled:[...new Set([...(p.enrolled ?? []),id])]}; });
        await guard();
        const p = await store.loadProfileProgress(selected); await guard(); progressRef.current=p; setProgressState(p);
        if (requestNavigation("app",{name:"course",courseId:id})) setView({name:"course",courseId:id});
      } catch(e) { toast((e as Error).message); }
    },
    assignReviewedCommunityCourse: async (learnerId, course, digest, subject, scope, installedRaw, remote) => {
      renderSessionGuard();
      if (!family || isClassroom(family)) throw Error("Open the local Family workspace to assign a personally reviewed course.");
      const expected = family;
      const authorize = async () => { scope(); await api.authorizeAcademicRecords!(learnerId); scope(); };
      await authorize();
      if (JSON.stringify(await loadFamily()) !== JSON.stringify(expected)) throw Error("Family changed. Reload and review again.");
      if (!course.community || await parentCourseDigest(course) !== digest) throw Error("Review content changed. Load the review again.");
      if (remote) {
        const latest = normalizeCourse(await downloadCommunityCourse(course.community.id));
        if (await parentCourseDigest(latest) !== digest) throw Error("Published version changed during review. Cancel and load the current source.");
      }
      const issues = validateCourseIntegrity(course); if (issues.length) throw Error("This course has invalid content references and cannot be assigned.");
      await authorize();
      if (!await store.compareAndSwapCourse(installedRaw,course)) throw Error("Installed source changed during review. Cancel and review the current source; no course was overwritten.");
      const guard = async () => {
        renderSessionGuard(); await authorize(); const stored = await store.loadStoredCourseSnapshot(course.id); if (!stored || await parentCourseDigest(stored.course) !== digest) throw Error("Installed source changed. Review the current source again."); await authorize(); };
      const next = await saveParentCourseAssignment(expected,learnerId,course.id,{courseId:course.id,subject,communityReview:makeParentCourseReview(learnerId,course,digest)},guard);
      setFamilyState(next); await reload();
    },
    removeParentAssignment: async (learnerId, courseId) => {
      renderSessionGuard();
      if (!family) throw Error("Family is unavailable.");
      const next = await saveParentCourseAssignment(family,learnerId,courseId,null,async () => { await api.authorizeAcademicRecords!(learnerId); });
      setFamilyState(next);
    },
    addCommunityCourse,
  };

  // Persisted personal suitability authorization applies to deep links and resumed bank work.
  const routedCourseId = "courseId" in view ? view.courseId : view.name === "run" ? allBanks.find(b => b.id === view.session.bankId)?.courseId : "bankId" in view ? allBanks.find(b => b.id === view.bankId)?.courseId : undefined;
  const routedCommunity = routedCourseId ? courses.find(c => c.id === routedCourseId && c.community) : undefined;
  const [communityRoute, setCommunityRoute] = useState<{view: View; student: string | null; course: Course; error: string} | null>(null);
  useEffect(() => {
    if (!family || isClassroom(family) || !studentId || !routedCommunity) return;
    let live = true, ticket = 0;
    const check = async () => {
      const request = ++ticket;
      try {
        const fresh = await loadFamily(), saved = await store.loadStoredCourseSnapshot(routedCommunity.id);
        const child = fresh?.students.find(s => s.id === studentId);
        if (!child || !saved || !await store.competencyProfileExists(studentId) || !hasParentCourseReview(studentId,saved.course,await parentCourseDigest(saved.course),child.assigned.find(a => a.courseId === saved.course.id)?.communityReview) || await parentCourseDigest(saved.course) !== await parentCourseDigest(routedCommunity)) throw Error("Parent review required for this exact community version. Return to Family to review or restore the assignment. Prior progress is preserved.");
        const reason = assignmentBlock(saved.course.id); if (reason) throw Error(reason);
        if (live && request === ticket) setCommunityRoute({view,student:studentId,course:routedCommunity,error:""});
      } catch(e) { if (live && request === ticket) setCommunityRoute({view,student:studentId,course:routedCommunity,error:(e as Error).message}); }
    };
    void check();
    const focus = () => { setCommunityRoute(null); void check(); };
    window.addEventListener("focus",focus);
    const interval = window.setInterval(check,2000);
    return () => {live=false;window.removeEventListener("focus",focus);window.clearInterval(interval);};
  }, [view,studentId,family,routedCommunity,assignmentBlock]);

  // Active study time for the student's records.
  const studyCourse = (() => {
    switch (view.name) {
      case "lesson":
      case "courseActivity":
      case "vocab":
      case "cards":
      case "drill":
      case "ref":
      case "work":
      case "read":
        return view.courseId;
      case "run": {
        const b = allBanks.find((x) => x.id === view.session.bankId);
        return b?.courseId ?? `bank:${view.session.bankId}`;
      }
      default:
        return null;
    }
  })();
  // Community courses are free learning only: their time isn't recorded.
  useStudyTimer(family && !localLocked && !gate && !concealed ? studentId : null, studyCourse && !isCommunityId(studyCourse) ? studyCourse : null);

  if (loadError) {
    return (
      <div className="page">
        <h1>Erudior couldn't load your data</h1>
        <p className="notice error" style={{ marginTop: 16 }}>
          {loadError}
        </p>
        {publicLearning && !TEMPORARY_GUEST && <p>Your saved data has not been cleared. <a href={withGuestSession(window.location.pathname + window.location.search, true)}>Continue in a temporary guest session</a> without using device learning storage.</p>}
      </div>
    );
  }
  if (!ready) return null;

  // Lookups for learner views show Chinese courses in the chosen script; editors get them as stored.
  const rawBankFor = (id: string) => allBanks.find((b) => b.id === id);
  const rawCourseFor = (id: string) => myCourses.find((c) => c.id === id);
  const courseFor = (id: string) => {
    const c = rawCourseFor(id);
    return c && scriptCourse(c, traditional);
  };
  const bankFor = (id: string) => {
    const b = rawBankFor(id);
    const c = b?.courseId ? courses.find((x) => x.id === b.courseId) : undefined;
    return b && c ? scriptBank(b, scriptCourse(c, traditional)) : b;
  };
  const fallback = <Library api={api} broken={broken} standalone={standalone} />;

  function studyPage(course: Course, content: React.ReactNode, lesson?: Lesson) {
    const sharedMachines = coursePracticeScenario(course);
    if (!store.inApp || ANDROID_NATIVE || (!sharedMachines && !(lesson && lessonVmScenario(course.id, lesson)))) return content;
    if (localLocked || gate || concealed || (family && !student)) return null;
    const scope = JSON.stringify([studentId, progress.anonymousGeneration ?? 0, course.id]);
    const page = view.name === "course" ? view.tab ?? "today" : pageKey(view);
    return <VmStudyWorkspace key={scope} api={api} course={course.id} page={page} practiceScenario={sharedMachines} lessonMachines={!!lesson && !!lessonVmScenario(course.id, lesson)}>
      {content}
    </VmStudyWorkspace>;
  }

  let body: React.ReactNode = fallback;
  let fullScreen = false;
  switch (view.name) {
    case "library":
      break;
    case "community":
      // Browsing is public. Family course approval/assignment remains a separate adult action.
      if (COMMUNITY) body = family ? <PublicCommunity appContext onNavigate={(id) => api.go(id ? { name: "communityCourse", id } : { name: "community" })} /> : <CommunityPage api={api} />;
      break;
    case "communityCourse":
      if (COMMUNITY) body = <PublicCommunity id={view.id} appContext onNavigate={(id) => api.go(id ? { name: "communityCourse", id } : { name: "community" })} onStart={family ? undefined : (id) => addCommunityCourse(id, true)} />;
      break;

    case "classroom-workflows":
      body = <ClassroomWorkflowWorkspace key={studentId ?? "unconfigured"} api={api} />;
      break;
    case "workspace":
      body = <StudentWorkspacePage key={studentId === null ? "independent" : `student:${studentId}`} api={api} />;
      break;
    case "progress":
      body = <ProgressPage key={studentId === null ? "independent" : `student:${studentId}`} api={api} initialToolsOpen={view.tools} />;
      break;
    case "legal":
      body = (
        <div className="page">
          <button className="back" onClick={() => api.go({ name: "library" })}>
            ← Library
          </button>
          <LegalView
            page={view.page}
            linkTo={(page, label) => (
              <button className="linkish" onClick={() => api.go({ name: "legal", page })}>
                {label}
              </button>
            )}
          />
        </div>
      );
      break;
    case "bank": {
      const bank = bankFor(view.bankId);
      if (bank) body = <BankHome api={api} bank={bank} />;
      break;
    }
    case "editor": {
      const bank = rawBankFor(view.bankId);
      // Published courses can't be edited here (links or old addresses land on the bank instead).
      if (bank && bank.courseId && isPublishedCourse(rawCourseFor(bank.courseId))) body = <BankHome api={api} bank={bankFor(view.bankId)!} />;
      else if (bank) body = <Editor key={bank.id} api={api} bank={bank} isNew={view.isNew} />;
      fullScreen = true;
      break;
    }
    case "run":
      body = (
        <Runner
          key={view.session.id}
          api={api}
          session={scriptSession(view.session, bankFor(view.session.bankId))}
          bank={bankFor(view.session.bankId)}
          initial={view.initial}
        />
      );
      fullScreen = true;
      break;
    case "results": {
      const attempt = progress.attempts.find((a) => a.id === view.attemptId);
      if (attempt) body = <Results api={api} attempt={attempt} bank={bankFor(attempt.bankId)} back={view.back} />;
      break;
    }
    case "overview":
      body = <CourseOverview key={view.catalogId} api={api} id={view.catalogId} requestedPath={view.requestedPath} />;
      break;
    case "course": {
      const c = courseFor(view.courseId);
      if (c) body = studyPage(c, <CourseHome key={c.id} api={api} course={c} tab={view.tab ?? "today"} />);
      break;
    }
    case "courseEdit": {
      const c = rawCourseFor(view.courseId);
      if (c && isPublishedCourse(c)) body = <CourseHome key={c.id} api={api} course={scriptCourse(c, traditional)} tab="today" />;
      else if (c) body = <CourseEditor key={c.id} api={api} course={c} isNew={view.isNew} />;
      fullScreen = true;
      break;
    }
    case "lesson": {
      const c = courseFor(view.courseId);
      const l = c?.lessons.find((x) => x.id === view.lessonId);
      if (c && l) body = studyPage(c, <LessonView key={l.id} api={api} course={c} lesson={l} />, l);
      else body = <div className="page"><h1>Lesson unavailable</h1><p role="alert">This lesson is not in the current course. The link may be outdated.</p><button className="btn" onClick={() => api.go(c ? {name:"course",courseId:c.id,tab:"lessons"} : {name:"library"})}>Browse available lessons</button></div>;
      break;
    }
    case "courseActivity": {
      const c = courseFor(view.courseId);
      if (c) body = studyPage(c, <CourseActivityView key={JSON.stringify([view, c.revision, api.student?.id])} api={api} course={c} kind={view.kind} sourceId={view.sourceId} />);
      break;
    }
    case "work": {
      const c = courseFor(view.courseId);
      if (c) body = studyPage(c, <WorkView key={view.itemId} api={api} course={c} itemId={view.itemId} />);
      break;
    }
    case "vocab": {
      const c = courseFor(view.courseId);
      if (c)
        body =
          view.mode === "conjugation" ? (
            <ConjugationRunner key={JSON.stringify(view)} api={api} course={c} />
          ) : view.mode === "tones" ? (
            <ToneRunner key={JSON.stringify(view)} api={api} course={c} lessonIds={view.lessonIds} />
          ) : (
            <VocabRunner key={JSON.stringify(view)} api={api} course={c} mode={view.mode} lessonIds={view.lessonIds} count={view.count} />
          );
      fullScreen = true;
      break;
    }
    case "cards": {
      const c = courseFor(view.courseId);
      if (c)
        body = (
          <CardsRunner
            api={api}
            course={c}
            decks={studyDecks(c, progress).filter((d) => view.deckIds.includes(d.id))}
            mode={view.mode}
            topics={view.topics}
          />
        );
      fullScreen = true;
      break;
    }
    case "deckEdit": {
      const c = rawCourseFor(view.courseId);
      const d = c?.decks.find((x) => x.id === view.deckId);
      if (c && isPublishedCourse(c)) body = <CourseHome key={c.id} api={api} course={scriptCourse(c, traditional)} tab="cards" />;
      else if (c && d) body = <DeckEditor key={d.id} api={api} course={c} deck={d} />;
      fullScreen = true;
      break;
    }
    case "drill": {
      const c = courseFor(view.courseId);
      if (c)
        body = (
          <DrillRunner
            api={api}
            course={c}
            drills={c.drills.filter((d) => view.drillIds.includes(d.id))}
            count={view.count}
          />
        );
      fullScreen = true;
      break;
    }
    case "search":
      body = <SearchPage key={view.q} api={api} initial={view.q} />;
      break;
    case "read": {
      const c = courseFor(view.courseId);
      const t = c?.texts?.find((x) => x.id === view.textId);
      if (c && t) body = studyPage(c, <Reader key={`${c.id}/${t.id}`} api={api} course={c} text={t} />);
      break;
    }
    case "ref": {
      const c = courseFor(view.courseId);
      const r = c?.references.find((x) => x.id === view.refId);
      if (c && r) body = studyPage(c, <RefView api={api} course={c} sheet={r} />);
      break;
    }
    case "who":
      if (family) body = <WhoPage api={api} family={family} />;
      break;
    case "familySetup":
      if (HOMESCHOOL && !family)
        body = (
          <FamilySetup
            api={api}
            onDone={async (f) => {
              if (!requestNavigation("app", { name: isClassroom(f) ? "parent" : "library" })) return;
              setFamilyState(f);
              configureLocalSession(true);
              bindLocalSessionCredential(f.parent);
              unlockLocalAdult(); refreshLocalSession(x=>x+1);
              if (isClassroom(f)) {
                // The teacher who just set it up goes straight to their area.
                bindLocalSessionCredential(f.parent);
      documentUnlockedCredential.current = JSON.stringify(f.parent.password);
                setParentUnlocked(true);
                api.go({ name: "parent", tab: "classes" });
                return;
              }
              unlockLocalLearner(f.students[0].id);
              await openAuthorizedStudent(f.students[0].id);
              if (store.activeStudent() !== f.students[0].id || !requestNavigation("app", { name: "library" })) return;
              // Courses already on this computer stay in the first student's list.
              const selected = f.students[0].id, selection = studentSelectionRequest.current;
              const p = await store.updateProfileProgress(selected,async current => {
                if (store.activeStudent() !== selected || selection !== studentSelectionRequest.current || !await store.competencyProfileExists(selected)) throw Error("Learner changed during setup. Existing progress was preserved.");
                return {...current,enrolled:courses.map(c=>c.id)};
              });
              if (store.activeStudent() === selected && selection === studentSelectionRequest.current) { progressRef.current=p; setProgressState(p); }
            }}
          />
        );
      break;
    case "parent":
      if (family)
        body = parentUnlocked ? (
          <ParentArea api={api} family={family} tab={view.tab ?? "overview"} onLock={() => api.go({ name: "library" })} />
        ) : (
          <ParentGate api={{...api, setFamily: persistGateFamily}} family={family} onUnlock={f => { unlockLocalAdult(); refreshLocalSession(x=>x+1); bindLocalSessionCredential(f.parent);
      documentUnlockedCredential.current = JSON.stringify(f.parent.password); adultAccess.current = { unlocked: true, parentView: true }; setParentUnlocked(true); }} />
        );
      else if (view.tab === "classroom-workflows")
        body = <ClassroomWorkflowWorkspace api={api} teacher />;
      else if (view.tab === "academic-records" || view.tab === "planning")
        body = <div className="page">
          <h1>{view.tab === "planning" ? "Parent homeschool planning" : "Academic records and portability"}</h1>
          {HOMESCHOOL && !TEMPORARY_GUEST ? <>
            <p>Set up a local Family or Classroom workspace before opening learner records. Existing workspaces require the supervising adult's password; this link does not unlock records.</p>
            <button className="btn" onClick={() => api.go({ name: "familySetup" })}>Set up Family or Classroom</button>
          </> : <>
            <p>{view.tab === "planning" ? "Parent homeschool planning is available in the local app with a configured Family workspace. It is not part of account-free public learning." : "Academic records are available in the local app with a configured Family or Classroom workspace. They are not part of account-free public learning."}</p>
            <p>This academic planning update ships with the next app version. An older installed version may not include it yet.</p>
            {TEMPORARY_GUEST && <p>This temporary guest session cannot create or open a persistent learner workspace. Saved device records have not been opened or changed.</p>}
            <a className="btn" href={siteUrl("/download")}>Download app</a>
          </>}
          <p>No learner records have been opened. Academic planning is not institutional verification or a legal graduation determination.</p>
          <button className="btn" onClick={() => api.go({ name: "library" })}>Browse courses</button>
        </div>;
      break;
  }
  if (view.name === "create" && AUTHORING) body = <CreateHome api={api} />;
  if (view.name === "communityEdit" && AUTHORING) {
    body = <CommunityEditor key={view.id} api={api} id={view.id} />;
  }
  if (view.name === "review" && AUTHORING) body = <ReviewQueue api={api} />;
  if (view.name === "live" && LIVE) body = <LivePlay key={view.code ?? ""} api={api} initialCode={view.code} />;
  if (view.name === "presentation" && LIVE) body = <PresentationPlay key={view.code ?? ""} api={api} initialCode={view.code} />;
  if (TEMPORARY_GUEST && ["create", "communityEdit", "review", "live", "presentation"].includes(view.name)) {
    body = <div className="page"><h1>Independent guest study</h1><p>Live rooms and account-based publishing use server data, so they are not available in this temporary learning session. Use the saved-device app to access those separate workflows.</p><button className="btn" onClick={() => api.go({name:"library"})}>Browse courses</button></div>;
    fullScreen = false;
  }
  // Students pick who they are before anything else.
  if (family && !studentId && view.name !== "parent") body = <WhoPage api={api} family={family} />;

  const navCurrent =
    view.name === "progress" || view.name === "workspace" || view.name === "classroom-workflows"
      ? "progress"
      : view.name === "community" || view.name === "communityCourse" || view.name === "create" || view.name === "communityEdit"
            ? "community"
            : view.name === "parent" || view.name === "who" || view.name === "familySetup"
              ? null
              : "library";
  if (family && !isClassroom(family) && studentId && routedCommunity) {
    const authorized = communityRoute?.view === view && communityRoute.student === studentId && communityRoute.course === routedCommunity;
    if (!authorized || communityRoute.error) { fullScreen=false; body=<div className="page"><h1>Community learning plan</h1><p role="status">{authorized ? communityRoute.error : "Checking this learner's reviewed course version…"}</p><button className="btn" onClick={() => api.go({name:"library"})}>Back to Library</button></div>; }
  }
  const showCommunity = COMMUNITY;
  // This describes the existing local workspace. Opening it still requires the adult gate.
  const managementLabel = HOMESCHOOL && family ? (isClassroom(family) ? "Classroom" : "Family") : null;

  return (
    <>
    <div hidden={localLocked || !!gate || concealed} inert={localLocked || !!gate || concealed} className={ANDROID_NATIVE ? "shell erudior-android-shell" : "shell"}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {!fullScreen && (
        <header className="topbar">
          {ROUTES ? (
            <a className="brand" href={siteUrl("/")} aria-label="Erudior home page">
              <Mark />
              Erudior
            </a>
          ) : (
            <AppSidebar key={sessionEpoch} api={api} current={view} managementLabel={managementLabel}
              showCommunity={showCommunity} blocked={localLocked || !!gate || concealed}
              preferences={{ theme, width, textSize, setTheme, setWidth, setTextSize }}
              onLock={lockWorkspace} onOpen={() => setDisplayOpen(false)} />
          )}
          <nav className="nav" aria-label="Main">
            <button
              aria-current={navCurrent === "library" ? "page" : undefined}
              onClick={() => api.go({ name: "library" })}
            >
              Library
            </button>
            {showCommunity && (
              <button
                aria-current={navCurrent === "community" ? "page" : undefined}
                onClick={() => api.go({ name: "community" })}
              >
                Community
              </button>
            )}
            <button
              aria-current={navCurrent === "progress" ? "page" : undefined}
              onClick={() => api.go({ name: "progress" })}
            >
              Courses
            </button>
            {managementLabel && (
              <button
                aria-current={view.name === "parent" ? "page" : undefined}
                onClick={() => api.go({ name: "parent" })}
              >
                {managementLabel}
              </button>
            )}
          </nav>
          <div className="spacer" />
          {ROUTES && <a className="btn sm" href={siteUrl("/download")}>Download</a>}
          {HOMESCHOOL && family && student && !ANDROID_NATIVE && (
            <div className="row family-nav">
              <button className="btn sm" onClick={lockWorkspace}>Lock device</button>
              <button className="btn sm ghost" onClick={() => api.go({ name: "who" })} aria-label={`Student: ${student.name}. Switch student`}>
                Student: {student.name}
              </button>
            </div>
          )}
          <form
            className="top-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchRef.current?.value.trim() ?? "";
              api.go({ name: "search", q });
            }}
          >
            <input
              ref={searchRef}
              className="input"
              type="search"
              placeholder="Search (Ctrl+K)"
              aria-label="Search everything"
              defaultValue={view.name === "search" ? view.q : ""}
              key={view.name === "search" ? "s" : "x"}
            />
          </form>
<div className="display-menu">
            <button
              className="btn sm"
              aria-expanded={displayOpen}
              aria-controls="display-panel"
              onClick={() => setDisplayOpen((o) => !o)}
            >
              Display
            </button>
            {displayOpen && (
              <div
                id="display-panel"
                className="display-panel"
                role="group"
                aria-label="Display settings"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setDisplayOpen(false);
                    document.querySelector<HTMLButtonElement>('[aria-controls="display-panel"]')?.focus();
                  }
                }}
              >
                <label className="field">
                  <span>Theme</span>
                  <select className="select" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
                    <option value="system">System (light or dark)</option>
                    <option value="light">Light</option>
                    <option value="sepia">Sepia (warm paper)</option>
                    <option value="dim">Dim (soft dark)</option>
                    <option value="dark">Dark</option>
                    <option value="contrast">High contrast</option>
                  </select>
                </label>
                <label className="field">
                  <span>Reading width</span>
                  <select className="select" value={width} onChange={(e) => setWidth(e.target.value as ReadingWidth)}>
                    <option value="full">Full (95% of the window)</option>
                    <option value="comfortable">Comfortable (about 80 characters)</option>
                  </select>
                </label>
                <label className="field">
                  <span>Text size</span>
                  <select className="select" value={textSize} onChange={(e) => setTextSize(e.target.value as TextSize)}>
                    <option value="100">Normal</option>
                    <option value="115">Large</option>
                    <option value="130">Larger</option>
                  </select>
                </label>
                <button className="btn sm" onClick={() => setDisplayOpen(false)}>
                  Done
                </button>
              </div>
            )}
          </div>
        </header>
      )}
      {HOMESCHOOL && family && (ANDROID_NATIVE || fullScreen) && (student || parentUnlocked) && (
        <section className="shared-device-toolbar" aria-label="Shared device controls">
          <button className="btn sm" onClick={lockWorkspace}>Lock device</button>
          {student && <button className="btn sm ghost" onClick={()=>api.go({name:"who"})} aria-label={`Student: ${student.name}. Switch student`}>Student: {student.name}</button>}
        </section>
      )}
      <main className="main" id="main" tabIndex={-1} ref={mainRef}>
        {publicLearning && !learningNoticeDismissed && <section className="public-learning-banner" aria-label="Guest learning">
          <div className="public-learning-banner-heading"><b>{TEMPORARY_GUEST ? "Temporary guest session" : "Free independent study"}</b>
            <button type="button" className="btn sm ghost public-learning-banner-close" aria-label="Close learning notice" onClick={() => { setLearningNoticeDismissed(true); mainRef.current?.focus({ preventScroll: true }); }}>Close <span aria-hidden="true">×</span></button></div>
          <div>
            <p className="small">{TEMPORARY_GUEST ? "Learning data stays in this page's memory only. Refreshing or closing loses it. Export course progress before leaving; scratch code/workbook drafts are not in that backup. Saved device progress is untouched." : "No account needed. Progress is saved only in this browser. Use a temporary session if you do not want learning data saved on this device."} Practice is not supervised credit or certification.</p></div>
          <div className="row">
            <button className="btn sm" onClick={() => api.go({name:"progress"})}>Courses and export</button>
            <button className="btn sm" onClick={() => {
              if (!requestNavigation("app")) return;
              if (TEMPORARY_GUEST && !window.confirm("Leave this temporary session? Its learning data will be lost. Export first if you want to keep it.")) return;
              const url = new URL(window.location.href); if (TEMPORARY_GUEST) url.searchParams.delete("guest"); else url.searchParams.set("guest", "1");
              window.location.assign(url.pathname + url.search);
            }}>{TEMPORARY_GUEST ? "Use saved device progress" : "Start temporary session"}</button>
          </div>
        </section>}
        {courseOpenError && <div className="notice error" role="alert">{courseOpenError.message} {courseOpenError.reload && <button className="btn sm" onClick={() => window.location.reload()}>Reload app</button>} <button className="btn sm" onClick={() => setCourseOpenError(null)}>Dismiss</button></div>}
        {!fullScreen && appUpdate && (
          <div className="resume-banner update-banner" role="region" aria-label="App update">
            <div>
              <b>Erudior {appUpdate.release.version} update</b>
              <span className="small muted" role="status">
                {appUpdate.phase === "downloading" && `Downloading signed update${appUpdate.percent == null ? "…" : " (" + appUpdate.percent + "%)…"}`}
                {appUpdate.phase === "ready" && "The signed update is saved. Install it when you’re ready to restart Erudior."}
                {appUpdate.phase === "installing" && (appUpdate.release.kind === "android"
                  ? "Preparing verified Android update… Approve installation in Android when prompted."
                  : "Installing update… If your system asks, use the administrator account shown in its prompt.")}
                {appUpdate.phase === "restarting" && "Restarting Erudior…"}
                {appUpdate.phase === "failed" && `Update failed: ${appUpdate.message}`}
                {appUpdate.phase === "opened" && "Android installer opened. Approve the update to finish."}
                {appUpdate.phase === "offered" && (appUpdate.message ?? (appUpdate.release.kind === "desktop"
                  ? "A new version is available. Download it now or choose Later." : appUpdate.release.kind === "android"
                  ? "Android asks you to approve the installation." : "Choose the installer for your system on GitHub Releases."))}
              </span>
            </div>
            <div className="row">
              {(["offered", "opened", "ready", "failed"].includes(appUpdate.phase) && appUpdate.retry !== "restart") &&
                <button className="btn sm ghost" onClick={updater.dismiss}>Later</button>}
              {appUpdate.release.kind === "external" &&
                <button className="btn sm primary" onClick={() => openReleasesPage().catch(() => toast("Couldn't open the browser."))}>Open download page</button>}
              {(appUpdate.release.kind === "android" && ["offered", "failed", "opened"].includes(appUpdate.phase)) &&
                <button className="btn sm primary" onClick={updater.act}>Verify and open installer</button>}
              {appUpdate.release.kind === "desktop" && appUpdate.phase === "offered" &&
                <button className="btn sm primary" onClick={updater.act}>Download update</button>}
              {appUpdate.release.kind === "desktop" && (appUpdate.phase === "ready" || appUpdate.phase === "failed") &&
                <button className="btn sm primary" onClick={updater.act}>{appUpdate.retry === "download" ? "Retry download" : appUpdate.retry === "restart" ? "Retry restart" : appUpdate.retry === "install" ? "Retry installation" : "Install and restart now"}</button>}
            </div>
          </div>
        )}
        {!fullScreen && courseUpdate && (view.name === "library" || view.name === "course") && (
          <div className="resume-banner update-banner" role="region" aria-label="Course update">
            <div>
              <b>An updated version of “{courseUpdate.title}” is available{view.name === "library" && courseUpdates.length > 1 ? ` (1 of ${courseUpdates.length} course updates)` : ""}</b>
              <span className="small muted">
                {courseUpdate.changelog ?? "Corrections and new material."} Your progress, notes and card schedules are kept;
                any edits you made to this course's content are replaced.
              </span>
            </div>
            <div className="row">
              <button className="btn sm ghost" onClick={dropUpdate}>
                Not now
              </button>
              <button
                className="btn sm primary"
                onClick={async () => {
                  await saveCourse(courseUpdate);
                  dropUpdate();
                  toast("Course updated");
                }}
              >
                Update course
              </button>
            </div>
          </div>
        )}
        {!fullScreen && resumable && (
          <ResumeBanner
            r={resumable}
            onResume={() => api.go({ name: "run", session: resumable.session, initial: resumable.state })}
            onDiscard={async () => {
              const s = runSummary(resumable);
              const what = resumable.session.mode === "exam" ? "exam" : "practice session";
              if (
                await store.confirmAction(
                  `Discard your unfinished ${what} (${s.answered} of ${s.total} answered)? It won't be scored or saved.`,
                  "Discard",
                )
              ) {
                try { await saveLearnerSession(null); setResumable(null); }
                catch(e) { toast((e as Error).message); }
              }
            }}
          />
        )}
        {body}
      </main>
      {ANDROID_NATIVE && !fullScreen && (
        <PhoneNavigation current={navCurrent} currentView={view.name} showCommunity={showCommunity}
          managementLabel={managementLabel} go={api.go} />
      )}
      {/* Always mounted so screen readers announce new messages. */}
      <div className={toastMsg ? "toast" : "sr-only"} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
    {(localLocked || gate || concealed) && family && <div className="local-session-lock" role="region" aria-label="Locked shared device" onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}>
      <h1>Shared device locked</h1>
      <p>Your work is kept on this screen. Ask the {isClassroom(family) ? "teacher" : "parent"} to unlock it. This local lock does not encrypt device files.</p>
      {gate ? <>
        <p role="status">{gate.kind === "learner" ? `Authorize ${family.students.find(s=>s.id===gate.id)?.name ?? "learner"} to learn on this device.` : gate.kind === "sensitive" ? "Confirm adult access for this sensitive action." : "Confirm adult access to resume your work."}</p>
        <ParentGate key={gate.kind+":"+(gate.id ?? "")} family={family} api={{...api,setFamily:persistGateFamily,go:()=>{sensitiveResolver.current?.(null);sensitiveResolver.current=null;setGate(null);if(!studentId && view.name!=="parent"){lockedRef.current=false;setLocalLocked(false);}}}} onUnlock={f=>void finishGate(f)} />
      </> : <button className="btn primary" onClick={()=>setGate({kind:"resume",id:studentId ?? undefined})}>Unlock device</button>}
      <p className="small muted">If this learner was removed or Family was restored elsewhere, reload the saved workspace. Saved records are kept; unsaved work on this screen will be discarded.</p>
      <button className="btn ghost" onClick={async()=>{ if(await store.confirmAction("Reload saved Family and discard unsaved work on this screen? Saved records are kept.","Reload locked workspace"))window.location.reload(); }}>Reload locked workspace</button>
    </div>}
    </>
  );
}

function ResumeBanner({ r, onResume, onDiscard }: { r: Resumable; onResume: () => void; onDiscard: () => void }) {
  const s = runSummary(r);
  const isExam = r.session.mode === "exam";
  return (
    <div className="resume-banner" role="region" aria-label="Unfinished session">
      <div>
        <b>
          Unfinished {isExam ? "exam" : "practice"}: {r.session.bankTitle}
        </b>
        <span className="small muted">
          {s.answered} of {s.total} answered
          {s.blockName ? `, in ${s.blockName}` : ""}
          {s.left !== undefined ? `, ${formatClock(Math.max(0, s.left))} left on the clock` : ""}
        </span>
      </div>
      <div className="row">
        <button className="btn sm ghost" onClick={onDiscard}>
          Discard
        </button>
        <button className="btn sm primary" onClick={onResume}>
          Resume
        </button>
      </div>
    </div>
  );
}
