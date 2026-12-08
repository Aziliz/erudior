// Timed exam: take one section or both, with a question count per section and PSI-paced minutes.
import assert from "node:assert/strict";
import { attemptPassed, defaultExamOptions, drawExamQuestions, finishSession, sectionPaceMinutes, startExam } from "../src/lib/session.ts";
import { bankWarnings, normalizeBank } from "../src/lib/validate.ts";
import { emptyProgress } from "../src/lib/storage.ts";
import type { Bank, Question } from "../src/lib/types.ts";

const qs = (sec: string, n: number): Question[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${sec}${i}`, topic: "T", section: sec, stem: "?", choices: ["a", "b"], answer: [0] }) as Question);
const bank = {
  id: "b", title: "B", sections: [{ id: "nat", name: "National" }, { id: "st", name: "Colorado" }],
  questions: [...qs("nat", 100), ...qs("st", 90)],
  exam: { questionCount: 154, timeLimitMinutes: 230, passingPercent: 75, sectionQuotas: { nat: 80, st: 74 }, sectionTimeLimits: { nat: 120, st: 110 }, sectionPassing: { nat: 75, st: 71.6 } },
} as unknown as Bank;

// Pace follows the bank: 120 min / 80 national, 110 min / 74 state.
assert.equal(sectionPaceMinutes(bank, "nat", 80), 120);
assert.equal(sectionPaceMinutes(bank, "nat", 40), 60);
assert.equal(sectionPaceMinutes(bank, "st", 37), 55);

// Colorado only: 30 state questions, one clock, only the state pass mark.
const s1 = startExam(bank, { count: 30, minutes: 45, shuffleChoices: false, sectionCounts: { st: 30 }, sectionMinutes: { st: 45 } });
assert.equal(s1.items.length, 30);
assert.ok(s1.items.every((it) => it.q.section === "st"));
assert.equal(s1.blocks.length, 1);
assert.equal(s1.blocks[0].timeLimitSec, 45 * 60);
assert.equal(s1.blocks[0].name, "Colorado");
assert.deepEqual(s1.sectionPassing, { Colorado: 71.6 });
const att = (bySection: Record<string, { correct: number; total: number }>) =>
  ({ mode: "exam", correct: 0, total: 30, bySection, sectionPassing: s1.sectionPassing }) as never;
assert.equal(attemptPassed(att({ Colorado: { correct: 22, total: 30 } })), true);
assert.equal(attemptPassed(att({ Colorado: { correct: 21, total: 30 } })), false);

// Both, custom counts: two blocks in order, each on its own clock; 0 or missing sections skipped.
const s2 = startExam(bank, { count: 0, minutes: 0, shuffleChoices: false, sectionCounts: { nat: 10, st: 5 }, sectionMinutes: { nat: 15, st: 7 } });
assert.equal(s2.items.length, 15);
assert.deepEqual(s2.blocks.map((b) => [b.name, b.end - b.start, b.timeLimitSec]), [["National", 10, 900], ["Colorado", 5, 420]]);
assert.deepEqual(s2.sectionPassing, { National: 75, Colorado: 71.6 });

// More than a section holds: capped, never topped up from the other section.
assert.ok(drawExamQuestions(bank, 0, { st: 500 }).every((q) => q.section === "st"));
assert.equal(drawExamQuestions(bank, 0, { st: 500 }).length, 90);

// No choice given: the bank's quotas, as before.
const full = drawExamQuestions(bank, 154);
assert.equal(full.filter((q) => q.section === "nat").length, 80);
assert.equal(full.filter((q) => q.section === "st").length, 74);

// Mixed sections (exam.mix): quotas still hold, but questions are shuffled across sections,
// on one clock (per-section minutes ignored), and results still break down by section.
const mixed = { ...bank, exam: { ...bank.exam, mix: true } } as Bank;
let interleaved = 0;
for (let run = 0; run < 20; run++) {
  const drawn = drawExamQuestions(mixed, 154);
  assert.equal(drawn.length, 154);
  assert.equal(new Set(drawn.map((q) => q.id)).size, 154);
  assert.equal(drawn.filter((q) => q.section === "nat").length, 80);
  assert.equal(drawn.filter((q) => q.section === "st").length, 74);
  // Grouped order would switch section exactly once.
  const switches = drawn.slice(1).filter((q, i) => q.section !== drawn[i].section).length;
  if (switches > 1) interleaved++;
}
assert.equal(interleaved, 20, "mixed exams interleave sections");
const mixedOpts = defaultExamOptions(mixed);
assert.equal(mixedOpts.minutes, 230);
assert.equal(mixedOpts.sectionMinutes, undefined);
const s3 = startExam(mixed, { ...mixedOpts, shuffleChoices: false });
assert.deepEqual(s3.blocks, [{ start: 0, end: 154, timeLimitSec: 230 * 60 }]);
assert.equal(s3.timeLimitSec, 230 * 60);
// Even when per-section minutes are passed in, a mixed exam keeps one clock.
const s4 = startExam(mixed, { count: 154, minutes: 230, shuffleChoices: false, sectionMinutes: { nat: 120, st: 110 } });
assert.equal(s4.blocks.length, 1);
assert.deepEqual(s4.sectionPassing, { National: 75, Colorado: 71.6 });
const { attempt: fin } = finishSession(s4, Object.fromEntries(s4.items.map((it) => [it.q.id, [0]])), {}, emptyProgress(), mixed);
assert.deepEqual(Object.keys(fin.bySection).sort(), ["Colorado", "National"]);
assert.deepEqual(fin.bySection.National, { total: 80, correct: 80 });
assert.deepEqual(fin.bySection.Colorado, { total: 74, correct: 74 });
// Without the flag nothing changes: grouped in quota order, two clocks.
const grouped = startExam(bank, defaultExamOptions(bank));
assert.deepEqual(grouped.blocks.map((b) => [b.name, b.end - b.start, b.timeLimitSec]), [["National", 80, 7200], ["Colorado", 74, 6600]]);
assert.equal(grouped.items.slice(1).filter((it, i) => it.q.section !== grouped.items[i].q.section).length, 1);
// The bank format keeps the flag only when it is exactly true.
assert.equal(normalizeBank({ title: "M", questions: [], exam: { mix: true } }).exam.mix, true);
assert.equal(normalizeBank({ title: "M", questions: [], exam: { mix: "yes" } }).exam.mix, undefined);
assert.equal(normalizeBank({ title: "M", questions: [], exam: {} }).exam.mix, undefined);
assert.ok(bankWarnings(mixed).some((w) => w.includes("one clock")));
assert.ok(!bankWarnings(bank).some((w) => w.includes("one clock")));
console.log("exam section choice: ok");
