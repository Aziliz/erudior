import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { imeFor, imeForAnswer } from "../lib/ime";
import { bankOrder, buildPool, tilePlain } from "../lib/sentenceBuild";
import { LanguageToggles } from "../components/Ruby";
import MathText from "../components/MathText";
import ExplainDiagram from "../components/ExplainDiagram";
import QuestionBody, { QuestionAudio, QuestionImage, QuestionStem } from "../components/QuestionBody";
import type { AppApi, View } from "../App";
import type { Bank, Chosen, Lesson } from "../lib/types";
import { isAnswered, isChoice, isComplete, qtype, typeLabel } from "../lib/questions";
import { finishSession, isCorrect, isQuiz, serializeRun, type RunState, type Session } from "../lib/session";
import { confirmAction, saveSessionState } from "../lib/storage";
import { recordSession } from "../lib/quiz";
import { createRunPersistence } from "../lib/runPersistence";
import { adaptAfterCheck, topicMastery } from "../lib/mastery";
import type { Confidence } from "../lib/review";
import { LETTERS, formatClock } from "../lib/util";
import { CalcDock } from "../components/Calculator";
import { calcKind } from "../lib/calcKind";
import { PhonicsPrompt, SayButton, useCanSpeak } from "../components/ReadAloud";
import { audioLibrary, mathTextSpeech, READ_LANG, sayItem } from "../lib/readAloud";
import { speaker, type SayItem } from "../lib/speech";

interface Props {
  api: AppApi;
  session: Session;
  bank: Bank | undefined;
  /** Present when resuming a saved session. */
  initial?: RunState;
}

const CONFIDENCE: { id: Confidence; label: string }[] = [
  { id: "sure", label: "Sure" },
  { id: "unsure", label: "Unsure" },
  { id: "guess", label: "Guess" },
];

export const metaKey = (bankId: string, qid: string) => `${bankId}/${qid}`;

export default function Runner({ api, session: started, bank, initial }: Props) {
  // Smart practice can swap upcoming questions, so the session lives in state.
  const [session, setSession] = useState<Session>(started);
  const [adaptNote, setAdaptNote] = useState<{ qid: string; text: string } | null>(null);
  const isExam = session.mode === "exam";
  const isBankPractice = !isExam && !isQuiz(session) && !session.kind && !session.reading && !session.intervention;
  const enterAdvances = isExam || isBankPractice;
  const items = session.items;
  // Lesson quizzes return to their lesson, module quizzes to the lesson list, everything else to the bank.
  const backLesson = session.lesson ?? session.pretestLesson;
  const exitView: View = backLesson
    ? { name: "lesson", courseId: backLesson.courseId, lessonId: backLesson.lessonId }
    : session.reading
      ? { name: "read", courseId: session.reading.courseId, textId: session.reading.textId }
      : session.module
      ? { name: "course", courseId: session.module.courseId, tab: "lessons" }
      : { name: "bank", bankId: session.bankId };
  const blocks = session.blocks?.length ? session.blocks : [{ start: 0, end: items.length, timeLimitSec: session.timeLimitSec }];
  const qmeta = api.progress.qmeta ?? {};

  const [index, setIndex] = useState(initial?.index ?? 0);
  const [answers, setAnswers] = useState<Record<string, Chosen>>(initial?.answers ?? {});
  // Flags persist across sessions: start from the saved ones for these questions.
  const [flags, setFlags] = useState<Record<string, boolean>>(
    () =>
      initial?.flags ??
      Object.fromEntries(items.filter((it) => qmeta[metaKey(session.bankId, it.q.id)]?.flag).map((it) => [it.q.id, true])),
  );
  const [checked, setChecked] = useState<Record<string, boolean>>(initial?.checked ?? {});
  const [confidence, setConfidence] = useState<Record<string, Confidence>>(initial?.confidence ?? {});
  // Confidence is asked in practice and quizzes, not exams or warm-ups (those are guesses by design).
  // Early readers (read-aloud courses) skip the reading-heavy extras: confidence ratings,
  // explain-it-yourself and covered choices.
  const earlyReader = !!(bank?.courseId && api.courses.find((c) => c.id === bank.courseId)?.readAloud);
  const askConfidence = !isExam && session.kind !== "pretest" && !earlyReader;
  // Study habits (BankHome): explain it yourself before reading the explanation; recall before seeing choices.
  const study = api.progress.study ?? {};
  const explainFirst = !isExam && session.kind !== "pretest" && study.explainFirst !== false && !earlyReader;
  const recallFirst = !isExam && !!study.recallFirst && !earlyReader;
  const [shownExpl, setShownExpl] = useState<Record<string, boolean>>({});
  const [shownChoices, setShownChoices] = useState<Record<string, boolean>>({});
  const [ownWords, setOwnWords] = useState<Record<string, string>>({});
  const [blockIdx, setBlockIdx] = useState(initial?.blockIdx ?? 0);
  const [blockUsed, setBlockUsed] = useState<number[]>(initial?.blockUsed ?? blocks.map(() => 0));
  const [now, setNow] = useState(Date.now());
  const [noteOpen, setNoteOpen] = useState(false);
  // The clock only runs while this screen is open; time away isn't counted.
  const activeSince = useRef(Date.now());
  const finishing = useRef(false);
  const persistence = useRef(createRunPersistence());
  const [operationPending, setOperationPending] = useState(false);
  const [submissionCommitted, setSubmissionCommitted] = useState(false);
  const [failedOperation, setFailedOperation] = useState<"finish" | "leave" | null>(null);
  const timedOutBlocks = useRef(new Set<number>());
  const pendingSubmit = useRef<symbol | null>(null);
  const [saveError,setSaveError]=useState("");
  // Locking keeps this draft mounted. A fresh authorization may replace its writer,
  // but never its original learner; older callbacks retain their original API lease.
  const sessionScope = useRef({profile:api.student?.id ?? null,family:!!api.family});
  const saveScopedSession = useCallback(async (content: string | null) => {
    if(sessionScope.current.profile !== (api.student?.id ?? null) || sessionScope.current.family !== !!api.family)
      throw Error("Learner changed. Reopen this session for its original learner.");
    if(api.saveLearnerSession) return api.saveLearnerSession(content);
    if(sessionScope.current.family) throw Error("Learner session authorization is unavailable. Reopen the app.");
    return saveSessionState(content);
  }, [api.saveLearnerSession, api.student?.id, !!api.family]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<HTMLDivElement>(null);

  const block = blocks[blockIdx];
  const item = items[index];
  const q = item.q;
  const chosen = answers[q.id] ?? [];
  const choiceQ = isChoice(q);
  const multi = choiceQ && q.answer.length > 1;
  const answeredNow = isAnswered(q, chosen);
  const isChecked = !isExam && !!checked[q.id];
  const choicesHidden = recallFirst && choiceQ && !shownChoices[q.id] && !isChecked && !isAnswered(q, answers[q.id]);
  const explHidden = explainFirst && isChecked && !!(q.explanation || q.explainDiagram) && !shownExpl[q.id];
  const answeredCount = items.filter((it) => isAnswered(it.q, answers[it.q.id])).length;
  const inBlock = (i: number) => i >= block.start && i < block.end;
  const blockItems = items.slice(block.start, block.end);
  const blockAnswered = blockItems.filter((it) => isAnswered(it.q, answers[it.q.id])).length;
  const blockFlagged = blockItems.filter((it) => flags[it.q.id]).length;
  const lastBlock = blockIdx === blocks.length - 1;
  const atBlockEnd = index === block.end - 1;

  const usedNow = Math.max(0, (now - activeSince.current) / 1000);
  const blockElapsed = Math.floor((blockUsed[blockIdx] ?? 0) + usedNow);
  const remaining = block.timeLimitSec !== undefined ? block.timeLimitSec - blockElapsed : undefined;
  const expired = remaining !== undefined && remaining <= 0;
  const totalUsed = () =>
    Math.round(blockUsed.reduce((s, x) => s + x, 0) + Math.max(0, (Date.now() - activeSince.current) / 1000));

  // Lessons covering this question's topic, for "review this" links.
  const course = bank?.courseId ? api.courses.find((c) => c.id === bank.courseId) : undefined;
  const quizLesson = session.lesson ? course?.lessons.find((l) => l.id === session.lesson!.lessonId) : undefined;
  const quizModule = session.module ? course?.modules.find((m) => m.id === session.module!.moduleId) : undefined;
  const relatedLessons = (topic: string): Lesson[] =>
    course ? course.lessons.filter((l) => l.topics?.includes(topic)).slice(0, 3) : [];

  // Read-aloud: any question can be read aloud; early-reader courses add a read button on
  // every choice and read each new question (and the feedback) by themselves unless the
  // learner turned that off.
  const readAloud = !!course?.readAloud;
  const lib = useMemo(() => audioLibrary(course), [course]);
  const autoRead = readAloud && study.autoRead !== false;
  const tts = useCanSpeak();

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    setNoteOpen(!!qmeta[metaKey(session.bankId, q.id)]?.note);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // ---- Autosave -----------------------------------------------------------
  const snapshot = useCallback((): RunState => {
    const used = blockUsed.slice();
    used[blockIdx] = (used[blockIdx] ?? 0) + Math.max(0, (Date.now() - activeSince.current) / 1000);
    return { index, answers, flags, checked, blockIdx, blockUsed: used, confidence };
  }, [index, answers, flags, checked, blockIdx, blockUsed, confidence]);

  const save = useCallback(() => {
    if (persistence.current.locked) return;
    persistence.current.save(saveScopedSession, serializeRun(session, snapshot()))
      .then(() => { if (!persistence.current.locked) setSaveError(""); })
      .catch(e => { if (!persistence.current.locked) setSaveError((e as Error).message); });
  }, [session, snapshot, saveScopedSession]);

  // Save on every change, and every 15 seconds so the clock is kept.
  useEffect(() => {
    save();
  }, [save]);
  useEffect(() => {
    const t = window.setInterval(save, 15000);
    return () => window.clearInterval(t);
  }, [save]);
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => () => saveRef.current(), []);

  // ---- Finishing ----------------------------------------------------------
  const finish = useCallback(async (finalAnswers = answers) => {
    if (persistence.current.busy || persistence.current.closed) return;
    finishing.current = true;
    setOperationPending(true);
    setSaveError("");
    setFailedOperation(null);
    try {
      const used = totalUsed();
      const preview = finishSession(session, finalAnswers, flags, api.progress, bank, used, confidence);
      const empty = preview.attempt.total === 0 || (isQuiz(session) && preview.attempt.answered === 0);
      const finished = await persistence.current.finish(saveScopedSession, serializeRun(session, { ...snapshot(), answers: finalAnswers }), async () => {
        // Use latest progress; recordSession makes a recovered committed attempt idempotent.
        if (!empty) await api.updateProgress(p => recordSession(p, session, finalAnswers, flags, bank, used, confidence).progress);
      });
      if (!finished) return;
      if (empty) {
        api.toast("Session ended. No questions were answered, so nothing was recorded.");
        api.go(exitView);
      } else if (session.kind === "pretest") {
        api.toast("Now read the lesson. The answers to the warm-up are in it.");
        api.go(exitView);
      } else {
        api.go({ name: "results", attemptId: preview.attempt.id, back: exitView });
      }
    } catch(e) {
      setFailedOperation("finish");
      setSaveError((e as Error).message);
      api.toast(persistence.current.committed ? "Your result is saved. Retry finishing to clear the recovery draft." : `Session was not finished: ${(e as Error).message}`);
    } finally {
      finishing.current = persistence.current.locked;
      setSubmissionCommitted(persistence.current.committed);
      setOperationPending(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, answers, flags, api, bank, blockUsed, blockIdx, confidence, saveScopedSession, snapshot]);

  const nextBlock = useCallback((finalAnswers?: Record<string, Chosen>) => {
    pendingSubmit.current = null;
    if (lastBlock) return finish(finalAnswers);
    setBlockUsed((u) => {
      const next = u.slice();
      next[blockIdx] = (next[blockIdx] ?? 0) + Math.max(0, (Date.now() - activeSince.current) / 1000);
      return next;
    });
    activeSince.current = Date.now();
    setBlockIdx(blockIdx + 1);
    setIndex(blocks[blockIdx + 1].start);
  }, [lastBlock, finish, blockIdx, blocks]);

  // Time's up for this block: move on, or submit if it was the last one.
  useEffect(() => {
    if (remaining !== undefined && remaining <= 0 && !finishing.current && !timedOutBlocks.current.has(blockIdx)) {
      timedOutBlocks.current.add(blockIdx);
      if (lastBlock) {
        api.toast("Time's up. Saving your exam.");
        nextBlock();
      } else {
        api.toast(`Time's up for ${block.name ?? "this section"}. On to ${blocks[blockIdx + 1].name ?? "the next section"}.`);
        nextBlock();
      }
    }
  }, [remaining, lastBlock, nextBlock, api, block, blocks, blockIdx]);

  useEffect(() => () => { pendingSubmit.current = null; }, []);

  // ---- Answering ----------------------------------------------------------
  const choose = useCallback(
    (original: number) => {
      if (isChecked || finishing.current || expired) return;
      setAnswers((prev) => {
        const cur = (prev[q.id] ?? []) as number[];
        let next: number[];
        if (multi) next = cur.includes(original) ? cur.filter((x) => x !== original) : [...cur, original];
        else next = cur[0] === original ? (isExam ? [] : cur) : [original];
        return { ...prev, [q.id]: next };
      });
    },
    [q.id, multi, isChecked, isExam, expired],
  );

  const go = useCallback(
    (i: number) => { if (!finishing.current && !expired) setIndex(Math.max(block.start, Math.min(block.end - 1, i))); },
    [block.start, block.end, expired],
  );

  const setAnswer = useCallback(
    (next: Chosen) => {
      if (isChecked || finishing.current || expired) return;
      setAnswers((prev) => ({ ...prev, [q.id]: next }));
    },
    [q.id, isChecked, expired],
  );

  const check = useCallback(async () => {
    if (!answeredNow || finishing.current || expired) return;
    if (!isComplete(q, chosen) && !(await confirmAction("Some parts are still empty and will count as wrong. Check your answer anyway?", "Check answer")))
      return;
    const nowChecked = { ...checked, [q.id]: true };
    setChecked(nowChecked);
    if (session.adaptive && bank) {
      const prior = topicMastery(api.progress, [bank]);
      const r = adaptAfterCheck(session, bank, index, answers, nowChecked, prior, confidence);
      if (r) {
        setSession((s) => ({ ...s, items: r.items, adaptive: { ...s.adaptive!, reserve: r.reserve } }));
        setAdaptNote({ qid: q.id, text: r.note });
      }
    }
  }, [answeredNow, q, chosen, checked, session, bank, index, answers, api.progress, confidence, expired]);

  const toggleFlag = useCallback(() => {
    if (finishing.current || expired) return;
    const on = !flags[q.id];
    setFlags((f) => ({ ...f, [q.id]: on }));
    const key = metaKey(session.bankId, q.id);
    api.updateProgress((p) => ({ ...p, qmeta: { ...(p.qmeta ?? {}), [key]: { ...(p.qmeta?.[key] ?? {}), flag: on || undefined } } }));
  }, [flags, q.id, session.bankId, api, expired]);

  const setNote = (text: string) => {
    if (finishing.current || expired) return;
    const key = metaKey(session.bankId, q.id);
    api.updateProgress((p) => ({
      ...p,
      qmeta: { ...(p.qmeta ?? {}), [key]: { ...(p.qmeta?.[key] ?? {}), note: text.trim() ? text : undefined } },
    }));
  };

  async function submitBlock(finalAnswers = answers) {
    if (finishing.current || pendingSubmit.current) return;
    const unanswered = blockItems.filter(({ q }) => !isAnswered(q, finalAnswers[q.id])).length;
    const parts = [];
    if (unanswered) parts.push(`${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered and will be marked wrong.`);
    if (blockFlagged) parts.push(`${blockFlagged} question${blockFlagged === 1 ? " is" : "s are"} flagged.`);
    const what = lastBlock
      ? "Submit your exam now?"
      : `Finish ${block.name ?? "this section"}? You can't come back to it after you move on.`;
    const request = Symbol();
    pendingSubmit.current = request;
    try {
      const ok = await confirmAction([...parts, what].join("\n\n"), lastBlock ? "Submit exam" : "Finish section");
      if (ok && pendingSubmit.current === request) await nextBlock(finalAnswers);
    } finally {
      if (pendingSubmit.current === request) pendingSubmit.current = null;
    }
  }

  function advance(finalChoice?: Chosen) {
    if (finishing.current || pendingSubmit.current) return;
    if (!atBlockEnd) {
      go(index + 1);
      return;
    }
    const finalAnswers = finalChoice ? { ...answers, [q.id]: finalChoice } : answers;
    if (isExam) void submitBlock(finalAnswers);
    else void finish(finalAnswers);
  }

  async function endPractice() {
    const n = isQuiz(session) || isBankPractice ? answeredCount : Object.keys(checked).length;
    if (n < items.length) {
      const ok = await confirmAction(
        isQuiz(session)
          ? `You've answered ${n} of ${items.length} questions. Unanswered questions count as wrong. Finish the quiz?`
          : `You've ${isBankPractice ? "answered" : "checked"} ${n} of ${items.length} questions. End the session and see your results?`,
        isQuiz(session) ? "Finish quiz" : "End practice",
      );
      if (!ok) return;
    }
    finish();
  }

  async function saveAndExit() {
    if (persistence.current.locked) return;
    finishing.current = true;
    setOperationPending(true);
    setSaveError("");
    setFailedOperation(null);
    try {
      if (!await persistence.current.leave(saveScopedSession, serializeRun(session, snapshot()))) return;
      api.toast(isExam ? "Exam saved. Resume it from the banner when you're ready." : "Session saved.");
      api.go(exitView);
    } catch(e) {
      setFailedOperation("leave");
      setSaveError((e as Error).message);
      api.toast(`Session was not saved: ${(e as Error).message}`);
    } finally {
      finishing.current = persistence.current.locked;
      setOperationPending(false);
    }
  }

  // ---- Reading aloud -------------------------------------------------------
  const questionItems = useCallback((): SayItem[] => {
    const root = scrollRef.current;
    const stemEl = root?.querySelector<HTMLElement>(".q-stem") ?? null;
    const out: SayItem[] = [sayItem(lib, mathTextSpeech(q.stem), { key: q.stem, el: stemEl })];
    if (q.listen) out.push(sayItem(lib, q.listen, { pause: 300, el: root?.querySelector<HTMLElement>(".listen-btn") }));
    const kind = qtype(q);
    if (kind === "choice" && !choicesHidden)
      item.order.forEach((orig, pos) => {
        const el = root?.querySelector<HTMLElement>(`[data-choice="${orig}"]`) ?? null;
        const a = sayItem(lib, mathTextSpeech(q.choices[orig]), { key: q.choices[orig], el, pause: 150 });
        out.push(a.clip ? a : { ...a, text: `${LETTERS[pos]}: ${a.text}` });
      });
    if (kind === "match") (q.left ?? []).forEach((l) => out.push(sayItem(lib, mathTextSpeech(l), { key: l, pause: 150 })));
    if (kind === "match" || kind === "label") out.push({ text: `Choices: ${item.order.map((o) => mathTextSpeech(q.choices[o])).join(", ")}.`, pause: 150 });
    if (kind === "order") item.order.forEach((o) => out.push(sayItem(lib, mathTextSpeech(q.choices[o]), { key: q.choices[o], pause: 150 })));
    if (kind === "build") {
      if (q.prompt) out.push(sayItem(lib, mathTextSpeech(q.prompt), { key: q.prompt, pause: 150 }));
      // The tiles are in the course language; the reader skips the readings of furigana.
      out.push({ text: `Tiles: ${bankOrder(q, session.id).map((i) => tilePlain(buildPool(q)[i])).join(", ")}.`, pause: 150 });
    }
    return out;
  }, [q, item.order, lib, choicesHidden, session.id]);

  const feedbackItems = useCallback((): SayItem[] => {
    const box = scrollRef.current?.querySelector<HTMLElement>(".feedback");
    const verdict = box?.querySelector<HTMLElement>(".verdict");
    const out: SayItem[] = [];
    if (verdict) out.push({ text: verdict.textContent ?? "", el: verdict });
    const expl = box?.querySelector<HTMLElement>(".expl");
    if (expl && q.explanation) out.push(sayItem(lib, mathTextSpeech(q.explanation), { key: q.explanation, el: expl }));
    return out;
  }, [q, lib]);

  // Each new question is read by itself (read-aloud courses); so is the feedback after checking.
  useEffect(() => {
    if (!autoRead) return;
    const t = window.setTimeout(() => speaker.play(questionItems(), { lang: READ_LANG, owner: `q-${q.id}` }), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, autoRead, q.id]);
  useEffect(() => {
    if (!autoRead || !isChecked) return;
    const t = window.setTimeout(() => speaker.play(feedbackItems(), { lang: READ_LANG, owner: `fb-${q.id}` }), 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isChecked, autoRead, q.id]);
  useEffect(() => () => speaker.stop(), []);

  const toggleAutoRead = () =>
    api.updateProgress((p) => ({ ...p, study: { ...(p.study ?? {}), autoRead: p.study?.autoRead === false } }));

  // Keep typing and interactive widgets local. Answer choices use Space to activate
  // a focused option, so Enter can advance even after clicking a choice.
  const onRunnerKey = useEffectEvent((e: KeyboardEvent) => {
    if (finishing.current || expired) return;
    const target = e.target instanceof Element ? e.target : null;
    if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const runner = runnerRef.current;
    if (target && runner && !runner.contains(target) && !target.contains(runner)) return;
    if (target?.closest("input, textarea, select, [contenteditable], .mp, .code-ex, .map-canvas")) return;
    const k = e.key.toLowerCase();
    if (e.repeat && k !== "arrowright" && k !== "arrowleft") {
      if (k === "enter") e.preventDefault();
      return;
    }
    if (choicesHidden && (k === " " || (k === "enter" && !enterAdvances))) {
      e.preventDefault();
      setShownChoices((m) => ({ ...m, [q.id]: true }));
      return;
    }
    if (k === "f" && e.shiftKey) {
      e.preventDefault();
      toggleFlag();
      return;
    }
    const pos = /^[1-9]$/.test(k) ? Number(k) - 1 : k.length === 1 ? LETTERS.toLowerCase().indexOf(k) : -1;
    if (choiceQ && pos >= 0 && pos < item.order.length && !choicesHidden && !isChecked) {
      e.preventDefault();
      choose(item.order[pos]);
    } else if (k === "arrowright" || k === "arrowleft") {
      e.preventDefault();
      go(index + (k === "arrowright" ? 1 : -1));
    } else if (k === "enter") {
      const control = target?.closest("button, a[href], summary, [role=button]");
      if (control && !control.hasAttribute("data-choice")) return;
      e.preventDefault();
      if (enterAdvances) advance();
      else if (!isChecked) void check();
      else if (explHidden) setShownExpl((m) => ({ ...m, [q.id]: true }));
      else advance();
    }
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => onRunnerKey(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const advanceLabel = !atBlockEnd ? "Next" : !isExam ? "See results" : lastBlock ? "Submit exam" : "Finish section";
  const enterLabel = enterAdvances ? advanceLabel : choicesHidden ? "Show choices"
    : !isExam && !isChecked ? "Check answer"
      : explHidden ? "Show explanation" : advanceLabel;

  const sectionName = q.section ? (bank?.sections.find((s) => s.id === q.section)?.name ?? q.section) : undefined;
  const clockClass =
    remaining === undefined ? "clock" : remaining <= 60 ? "clock crit" : remaining <= 300 ? "clock warn" : "clock";
  const correctNow = isChecked && isCorrect(q, chosen);
  const note = qmeta[metaKey(session.bankId, q.id)]?.note ?? "";
  const lessons = isChecked ? relatedLessons(q.topic) : [];

  return (
    <div className={`runner${readAloud ? " ra-course" : ""}`} ref={runnerRef} aria-busy={operationPending}>
      <div className="runner-main">
      <CalcDock kind={calcKind(course, api.progress.courseCalculators)} />
      {(saveError || failedOperation) && <div className="notice error" role="alert">
        {submissionCommitted ? "Your result is saved, but the recovery draft could not be cleared. " : "Session could not be saved. Your quiz is still here. "}
        {saveError}
        {failedOperation && <button className="btn" onClick={() => void (failedOperation === "finish" ? finish() : saveAndExit())} disabled={operationPending} style={{ marginLeft: 12 }}>
          {submissionCommitted ? "Finish saving" : failedOperation === "finish" ? "Retry submission" : "Retry save and exit"}
        </button>}
      </div>}
      <div style={{ display: "contents" }} inert={operationPending || submissionCommitted || expired}>
        <div className="runner-bar">
          <button className="btn ghost sm" onClick={saveAndExit} title="Your place and time are saved">
            Save &amp; exit
          </button>
          <h1 className="title">{quizLesson?.title ?? quizModule?.title ?? session.bankTitle}</h1>
          <span className="pill neutral">{isExam ? "Exam" : quizLesson ? "Lesson quiz" : quizModule ? "Module quiz" : session.kind === "pretest" ? "Warm-up" : session.kind === "weekly" ? "Weekly review" : session.reading ? "Reading questions" : session.adaptive ? "Smart practice" : "Practice"}</span>
          {blocks.length > 1 && (
            <span className="small muted">
              Part {blockIdx + 1} of {blocks.length}: {block.name}
            </span>
          )}
          <div className="spacer" />
          <LanguageToggles code={course?.language?.code} script={!!course?.language?.traditional} pron={course?.language?.pronunciations} />
          {readAloud && tts && (
            <button type="button" className="btn ghost sm auto-read" aria-pressed={autoRead} onClick={toggleAutoRead}>
              Read questions to me: {autoRead ? "on" : "off"}
            </button>
          )}
          <span className="small muted num">
            {blocks.length > 1 ? `${blockAnswered}/${blockItems.length}` : `${answeredCount}/${items.length}`} answered
          </span>
          <span className={clockClass} aria-label={remaining !== undefined ? "Time remaining" : "Time elapsed"}>
            {formatClock(remaining ?? blockElapsed)}
          </span>
        </div>
        <div className="progress-line">
          <i style={{ width: `${((index - block.start + 1) / blockItems.length) * 100}%` }} />
        </div>

        <div className="q-scroll" ref={scrollRef}>
          <div className="q-wrap">
            <div className="q-meta">
              <span className="qnum">
                Question {index - block.start + 1} of {blockItems.length}
              </span>
              {sectionName && blocks.length === 1 && <span>{sectionName}</span>}
              {!isExam && <span>{q.topic}</span>}
            </div>
            <div className="q-stem-row">
              <QuestionStem q={q} />
              <SayButton
                owner={`q-${q.id}`}
                className={readAloud ? "btn read-q" : "btn ghost sm read-q"}
                label="Read the question aloud"
                text={readAloud ? "Read to me" : undefined}
                hasClip={!!sayItem(lib, q.stem).clip}
                items={questionItems}
              />
            </div>
            <PhonicsPrompt q={q} lib={lib} />
            {qtype(q) !== "label" && <QuestionImage q={q} />}
            <QuestionAudio q={q} revealed={isChecked} fallbackLang={course?.language?.tts ?? course?.language?.code} />
            {multi && <p className="q-hint">Select {q.answer.length} answers.</p>}
            {!choiceQ && <p className="q-type small muted">{typeLabel(q)}</p>}

            {choicesHidden ? (
              <div className="recall-cover">
                <p>Think of the answer before you look at the choices.</p>
                <button className="btn primary" autoFocus onClick={() => setShownChoices((m) => ({ ...m, [q.id]: true }))}>
                  Show choices
                </button>
              </div>
            ) : (
            <QuestionBody
              key={q.id}
              q={q}
              order={item.order}
              chosen={chosen}
              onChoose={choose}
              onChange={setAnswer}
              onEnter={enterAdvances ? advance : () => { if (!isChecked) void check(); }}
              reveal={isChecked}
              read={readAloud ? { lib } : undefined}
              ime={imeFor(course?.language)}
              lang={course?.language?.code}
              tts={course?.language?.tts}
              keys={course?.language?.keys}
              imeFor={(answers) => imeForAnswer(course?.language, answers)}
              seed={session.id}
              exam={isExam}
              draftKey={metaKey(session.bankId, q.id)}
            />
            )}

            {askConfidence && !isChecked && answeredNow && (
              <div className="confidence" role="group" aria-label="How sure are you? (optional)">
                <span className="small muted">How sure are you?</span>
                {CONFIDENCE.map((c) => (
                  <button
                    key={c.id}
                    className="btn sm ghost"
                    aria-pressed={confidence[q.id] === c.id}
                    onClick={() =>
                      setConfidence((m) => {
                        const next = { ...m };
                        if (next[q.id] === c.id) delete next[q.id];
                        else next[q.id] = c.id;
                        return next;
                      })
                    }
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {isChecked && (
              <div className="feedback" role="status">
                <SayButton owner={`fb-${q.id}`} className="btn ghost sm read-fb" label="Read this aloud" items={feedbackItems} />
                <p className={`verdict ${correctNow ? "ok" : "bad"}`}>
                  {correctNow
                    ? "Correct"
                    : choiceQ
                      ? `Incorrect. The answer is ${item.order
                          .map((o, p) => (q.answer.includes(o) ? LETTERS[p] : null))
                          .filter(Boolean)
                          .join(" and ")}.`
                      : qtype(q) === "code"
                        ? "Not quite: some tests didn't pass. The results above show which."
                        : "Not quite. The marks above show which parts were right."}
                </p>
                {!correctNow && confidence[q.id] === "sure" && (
                  <p className="conf-note sure-miss">You were sure about this one, so it&rsquo;s worth a careful read. It&rsquo;ll come back tomorrow.</p>
                )}
                {correctNow && confidence[q.id] === "guess" && (
                  <p className="conf-note small muted">Right, but you guessed, so it doesn&rsquo;t count as learned yet. It&rsquo;ll come back tomorrow.</p>
                )}
                {explHidden ? (
                  <div className="explain-first">
                    <label className="field">
                      <span>Why is the answer what it is? Explain it in your own words first (optional).</span>
                      <textarea
                        className="input"
                        rows={2}
                        value={ownWords[q.id] ?? ""}
                        onChange={(e) => setOwnWords((m) => ({ ...m, [q.id]: e.target.value }))}
                      />
                    </label>
                    <button className="btn sm" onClick={() => setShownExpl((m) => ({ ...m, [q.id]: true }))}>
                      Show explanation
                    </button>
                  </div>
                ) : q.explanation || q.explainDiagram ? (
                  <>
                    {q.explanation && <MathText as="p" className="expl" text={q.explanation} />}
                    {/* Only here: after checking, with the explanation showing (never in exams). */}
                    <ExplainDiagram source={q.explainDiagram} />
                  </>
                ) : (
                  <p className="small muted">No explanation for this question.</p>
                )}
                {lessons.length > 0 && (
                  <p className="review-links small">
                    Review:{" "}
                    {lessons.map((l, i) => (
                      <span key={l.id}>
                        {i > 0 && ", "}
                        <button
                          className="linkish"
                          onClick={() => {
                            save();
                            api.go({ name: "lesson", courseId: course!.id, lessonId: l.id });
                          }}
                        >
                          {l.title}
                        </button>
                      </span>
                    ))}
                  </p>
                )}
                {adaptNote?.qid === q.id && <p className="adapt-note small muted">{adaptNote.text}.</p>}
              </div>
            )}

            {noteOpen && (
              <label className="field note-field">
                <span>Your note on this question</span>
                <textarea
                  className="textarea"
                  rows={3}
                  defaultValue={note}
                  key={q.id}
                  placeholder="Saved with the question and shown whenever it comes up again"
                  onBlur={(e) => setNote(e.target.value)}
                />
              </label>
            )}
          </div>
        </div>

        <div className="runner-foot">
          <button className="btn" onClick={() => go(index - 1)} disabled={index === block.start}>
            Previous
          </button>
          <button className="btn flag-btn" aria-pressed={!!flags[q.id]} onClick={toggleFlag}>
            {flags[q.id] ? "Flagged" : "Flag"}
          </button>
          <button className="btn ghost" aria-pressed={noteOpen} onClick={() => setNoteOpen((o) => !o)}>
            {note ? "Note ✎" : "Add note"}
          </button>
          <div className="spacer" />
          <span className="kbd">
            {choiceQ && !choicesHidden && !isChecked && (
              <>A–{LETTERS[Math.min(item.order.length, LETTERS.length) - 1]} or 1–{Math.min(item.order.length, 9)} choose, </>
            )}
            ← → move, Shift+F flag, Enter {enterLabel.toLowerCase()}
          </span>
          {!isExam && !isChecked && !choicesHidden && (
            <button className={isBankPractice ? "btn" : "btn primary"} onClick={check} disabled={!answeredNow}>
              Check answer
            </button>
          )}
          {(enterAdvances || isChecked) && (
            <button className="btn primary" onClick={() => advance()}>
              {advanceLabel}
            </button>
          )}
        </div>
      </div>

      </div>
      <aside className="sheet-side" aria-label="Answer sheet" inert={operationPending || submissionCommitted || expired}>
        <div className="sheet-head">
          <h2 className="sheet-title">{blocks.length > 1 ? block.name : "Answer sheet"}</h2>
          <div className="legend">
            {isExam ? (
              <>
                <span>
                  <i className="f" /> Answered
                </span>
                <span>
                  <i /> Blank
                </span>
              </>
            ) : (
              <>
                <span>
                  <i className="ok" /> Right
                </span>
                <span>
                  <i className="no" /> Wrong
                </span>
              </>
            )}
            <span>
              <i className="fl" /> Flagged
            </span>
          </div>
          {blocks.length > 1 && (
            <p className="small muted" style={{ marginTop: 8 }}>
              {blocks.map((b, i) => (
                <span key={i} className={i === blockIdx ? "" : "faint"}>
                  {i > 0 && " → "}
                  {b.name} {b.timeLimitSec ? `(${Math.round(b.timeLimitSec / 60)} min)` : ""}
                  {i < blockIdx && " ✓"}
                </span>
              ))}
            </p>
          )}
        </div>
        <div className="sheet-grid">
          {blockItems.map((it, k) => {
            const i = block.start + k;
            const a = answers[it.q.id] ?? [];
            const did = isAnswered(it.q, a);
            let cls = "cell";
            if (!isExam && checked[it.q.id]) cls += isCorrect(it.q, a) ? " right" : " wrong";
            else if (did) cls += " answered";
            if (flags[it.q.id]) cls += " flagged";
            if (i === index) cls += " current";
            return (
              <button
                key={it.q.id}
                className={cls}
                onClick={() => inBlock(i) && go(i)}
                aria-label={`Question ${k + 1}${did ? ", answered" : ""}${flags[it.q.id] ? ", flagged" : ""}`}
              >
                <span className="oval" />
                <small>{k + 1}</small>
              </button>
            );
          })}
        </div>
        <div className="sheet-foot">
          {isExam ? (
            <button className="btn primary" onClick={() => void submitBlock()}>
              {lastBlock ? "Submit exam" : `Finish ${block.name ?? "section"}`}
            </button>
          ) : (
            <button className="btn" onClick={endPractice}>
              {isQuiz(session) ? "Finish quiz" : "End session"}
            </button>
          )}
          {blockFlagged > 0 && (
            <button
              className="btn sm ghost"
              onClick={() => {
                const rel = blockItems.findIndex((it, k) => block.start + k > index && flags[it.q.id]);
                const k = rel >= 0 ? rel : blockItems.findIndex((it) => flags[it.q.id]);
                go(block.start + k);
              }}
            >
              Next flagged ({blockFlagged})
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
