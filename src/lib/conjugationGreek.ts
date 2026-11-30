// Ancient Greek (Attic) inflection: nouns, adjectives and verbs generated from the dictionary
// entry (`dict`: "ἀνήρ, ἀνδρός, ὁ"; six principal parts for verbs) with full polytonic accents,
// breathings and iota subscripts, NFC. Accents follow the rules (Smyth): recessive for finite
// verbs, persistent for nouns and adjectives, with the contraction, genitive -ῶν, oxytone
// genitive/dative, monosyllabic-stem and -αι/-οι (optative) rules. When a form's accent hangs on
// a vowel of unknown length the word must say (`forms.long`/`forms.short`); anything the rules
// can't settle (-μι verbs, irregular augments, consonant-stem perfect middles) needs a table.
// Data format: docs/COURSE_FORMAT.md, "Latin and Greek inflection".

import type { VocabItem } from "./types";
import {
  GENDERS,
  GRC_CASES,
  IMP_GRC,
  PERSONS,
  adjSlots,
  applyTable,
  dictParts,
  nfc,
  nounSlots,
  type Cell,
  type ClassicalWord,
} from "./conjugationClassical";
import {
  ACUTE,
  CIRC,
  ISUB,
  MACRON,
  BREVE,
  ROUGH,
  SMOOTH,
  accentOf,
  bare,
  concat,
  contractAt,
  copy,
  isVowel,
  markLengths,
  markSyllable,
  notation,
  nuclei,
  parse,
  penult,
  persistent,
  recessive,
  render,
  stripAccents,
  type L,
} from "./greekAccent";

export const GRC_NOUN_CLASSES = ["decl1", "decl2", "decl3", "decl3-i", "decl3-eu", "decl3-s"];
export const GRC_ADJ_CLASSES = ["adj12", "adj3", "adj"];
export const GRC_VERB_CLASSES = ["omega", "contract", "irr"];

/** A form with movable ν (λύουσι(ν)): shown with (ν), typed either way. */
function nuCell(ls: L[], nu: boolean, rule: string, alts: string[] = []): Cell {
  const f = render(ls);
  if (!nu) return { forms: [f, ...alts], rule };
  return { forms: [`${f}(ν)`, ...alts], extra: [f, `${f}ν`], rule };
}

const ARTICLE: Record<string, string> = { ὁ: "m", ἡ: "f", τό: "n", "ὁ/ἡ": "c", "ὁ, ἡ": "c", "ἡ/ὁ": "c" };

// ---------------------------------------------------------------------------------------------
// Nouns

interface GNoun {
  cls: string;
  nom: L[];
  gen: L[];
  gender: string;
  hintLong?: string;
  hintShort?: string;
}

/** Endings: `|` separates cases (nom gen dat acc voc), "*" marks the 1st-declension genitive plural -ῶν. */
interface Shape {
  sg: (string | null)[];
  pl: (string | null)[];
}

function genderOfArticle(tok: string | undefined, field: string | undefined): string | undefined {
  if (tok && ARTICLE[nfc(tok)]) return ARTICLE[nfc(tok)];
  const t = (field ?? "").toLowerCase().replace(/\.$/, "");
  return ({ m: "m", masc: "m", masculine: "m", f: "f", fem: "f", feminine: "f", n: "n", neut: "n", neuter: "n", c: "c" } as Record<string, string>)[t];
}

/** Apply hints (forms.long / forms.short: the vowel letters, e.g. "ι") to a stem. */
function hinted(ls: L[], long?: string, short?: string): L[] {
  const out = copy(ls);
  for (const n of nuclei(out)) {
    if (n.diph || n.len !== "?") continue;
    const v = out[n.i].b.toLowerCase();
    if (long?.includes(v)) out[n.i].m.add(MACRON);
    else if (short?.includes(v)) out[n.i].m.add(BREVE);
  }
  return out;
}

/** "-ου" → the full genitive from the nominative (1st and 2nd declension only). */
function fullGenitive(cls: string, nom: string, gen: string): string | undefined {
  if (!gen.startsWith("-")) return gen;
  const e = bare(gen.slice(1));
  const n = bare(nom);
  if (cls === "decl2" && e === "ου" && /(ος|ον)$/.test(n)) return n.slice(0, -2) + "ου";
  if (cls === "decl1") {
    if (e === "ης" && /(η|α)$/.test(n)) return n.slice(0, -1) + "ης";
    if (e === "ας" && /α$/.test(n)) return n.slice(0, -1) + "ας";
    if (e === "ου" && /(ης|ας)$/.test(n)) return n.slice(0, -2) + "ου";
  }
  return undefined;
}

function gNounData(item: VocabItem): GNoun | string {
  const cls = item.conj ?? "";
  if (!item.dict) return `give "dict", the dictionary entry: nominative, genitive and article ("ἀνήρ, ἀνδρός, ὁ")`;
  const parts = dictParts(item);
  if (parts.length < 2) return `dict "${item.dict}" needs the nominative, genitive and article ("λόγος, λόγου, ὁ")`;
  const [nomS, genRaw, art] = parts;
  if (nfc(item.term) !== nomS) return `the term "${item.term}" should be the nominative in dict ("${nomS}")`;
  if (art && ["οἱ", "αἱ", "τά"].includes(nfc(art))) return `"${nomS}" is plural only (${nfc(art)}): give its forms as a table, with — for the singular ("sg": "—, —, —, —, —")`;
  const gender = genderOfArticle(art, item.gender);
  if (art && !ARTICLE[nfc(art)]) return `dict "${item.dict}": the third part should be the article ὁ, ἡ or τό`;
  if (!gender) return `give the article (ὁ, ἡ or τό) at the end of dict ("${nomS}, ${genRaw}, ὁ")`;
  const genS = fullGenitive(cls, nomS, genRaw);
  if (!genS) return `can't expand the genitive "${genRaw}": write it in full ("φύλαξ, φύλακος, ὁ")`;
  const f = item.forms ?? {};
  const nom = parse(nomS);
  if (!accentOf(nom) && nuclei(nom).length) return `the nominative "${nomS}" needs its accent`;
  // An abbreviated genitive carries no accent: it is placed by rule below.
  const gen = parse(genS);
  return { cls, nom, gen, gender, hintLong: f.long, hintShort: f.short };
}

/** Built-in tables: syncopated and irregular nouns (Smyth 262, 284, 285). */
const GRC_NOUN_TABLES: Record<string, { sg: string; pl: string; note: string }> = {
  πατήρ: { sg: "πατήρ, πατρός, πατρί, πατέρα, πάτερ", pl: "πατέρες, πατέρων, πατράσι(ν), πατέρας, πατέρες", note: "πατήρ is a syncopated stem (Smyth 262)" },
  μήτηρ: { sg: "μήτηρ, μητρός, μητρί, μητέρα, μῆτερ", pl: "μητέρες, μητέρων, μητράσι(ν), μητέρας, μητέρες", note: "μήτηρ is a syncopated stem (Smyth 262)" },
  θυγάτηρ: { sg: "θυγάτηρ, θυγατρός, θυγατρί, θυγατέρα, θύγατερ", pl: "θυγατέρες, θυγατέρων, θυγατράσι(ν), θυγατέρας, θυγατέρες", note: "θυγάτηρ is a syncopated stem (Smyth 262)" },
  ἀνήρ: { sg: "ἀνήρ, ἀνδρός, ἀνδρί, ἄνδρα, ἄνερ", pl: "ἄνδρες, ἀνδρῶν, ἀνδράσι(ν), ἄνδρας, ἄνδρες", note: "ἀνήρ is irregular (Smyth 262 a)" },
  γυνή: { sg: "γυνή, γυναικός, γυναικί, γυναῖκα, γύναι", pl: "γυναῖκες, γυναικῶν, γυναιξί(ν), γυναῖκας, γυναῖκες", note: "γυνή is irregular (Smyth 284)" },
  ναῦς: { sg: "ναῦς, νεώς, νηΐ, ναῦν, ναῦ", pl: "νῆες, νεῶν, ναυσί(ν), ναῦς, νῆες", note: "ναῦς is irregular (Smyth 278)" },
};
/** Built-in adjective tables (Smyth 311). */
const GRC_ADJ_TABLES: Record<string, { forms: Record<string, string>; note: string }> = {
  μέγας: {
    forms: {
      sg: "μέγας, μεγάλη, μέγα, μεγάλου, μεγάλης, μεγάλου, μεγάλῳ, μεγάλῃ, μεγάλῳ, μέγαν, μεγάλην, μέγα, μεγάλε/μέγας, μεγάλη, μέγα",
      pl: "μεγάλοι, μεγάλαι, μεγάλα, μεγάλων, μεγάλων, μεγάλων, μεγάλοις, μεγάλαις, μεγάλοις, μεγάλους, μεγάλας, μεγάλα, μεγάλοι, μεγάλαι, μεγάλα",
    },
    note: "μέγας: μεγα- in the masculine and neuter nominative and accusative singular, μεγαλ- elsewhere (Smyth 311)",
  },
  πολύς: {
    forms: {
      sg: "πολύς, πολλή, πολύ, πολλοῦ, πολλῆς, πολλοῦ, πολλῷ, πολλῇ, πολλῷ, πολύν, πολλήν, πολύ, —, —, —",
      pl: "πολλοί, πολλαί, πολλά, πολλῶν, πολλῶν, πολλῶν, πολλοῖς, πολλαῖς, πολλοῖς, πολλούς, πολλάς, πολλά, —, —, —",
    },
    note: "πολύς: πολυ- in the masculine and neuter nominative and accusative singular, πολλ- elsewhere (Smyth 311)",
  },
};

/** A 1st-declension noun's group, for class-specific unlocks: decl1-eta (τιμή), decl1-alpha (χώρα),
 *  decl1-short (θάλαττα, μοῖρα), decl1-masc (πολίτης, νεανίας). Undefined when dict doesn't parse. */
export function grcDecl1Group(item: VocabItem): string | undefined {
  const d = gNounData({ ...item, conj: "decl1" });
  if (typeof d === "string") return undefined;
  if (d.gender === "m") return "decl1-masc";
  const nb = bare(d.nom);
  if (nb.endsWith("η")) return "decl1-eta";
  if (!nb.endsWith("α")) return undefined;
  if (bare(d.gen).endsWith("ης")) return "decl1-short";
  const acc = accentOf(d.nom);
  const n = nuclei(d.nom).length;
  return acc && (acc.pos === n - 3 || (acc.pos === n - 2 && acc.accent === CIRC)) ? "decl1-short" : "decl1-alpha";
}

/** Third-declension nouns whose genitive plural doesn't accent the ending (Smyth 252 a). */
const MONO_EXCEPT = ["παῖς", "δμώς", "θώς", "Τρώς", "δᾴς", "οὖς", "φῶς"];

function gNoun(item: VocabItem): ClassicalWord | string {
  const builtin = GRC_NOUN_TABLES[nfc(item.term)];
  if (builtin && dictParts(item)[0] === nfc(item.term)) {
    const w: ClassicalWord = { kind: "noun", slots: nounSlots(GRC_CASES, false), optional: new Set(), cells: new Map(), missing: new Map() };
    applyTable(w, { sg: builtin.sg, pl: builtin.pl }, item.term);
    for (const c of w.cells.values()) c.rule = builtin.note;
    return w;
  }
  const d = gNounData(item);
  if (typeof d === "string") return d;
  const w: ClassicalWord = { kind: "noun", slots: nounSlots(GRC_CASES, false), optional: new Set(), cells: new Map(), missing: new Map() };
  const p = gNounCells(d, w, item);
  return p ?? w;
}

function lengthReason(word: string, hint?: string) {
  return `the accent of some forms depends on the length of a vowel in "${word}": give forms.long or forms.short with the vowel (α, ι or υ)${hint ? ` (${hint})` : ""}`;
}

function gNounCells(d: GNoun, w: ClassicalWord, item: VocabItem): string | undefined {
  const { cls, nom, gender } = d;
  const nomS = render(nom);
  const nb = bare(nom);
  const set = (slot: string, ls: L[] | null, rule: string, nu = false) => {
    if (!ls) {
      w.missing.set(slot, lengthReason(nomS));
      return;
    }
    w.cells.set(slot, nuCell(ls, nu, rule));
  };
  const acc = accentOf(nom);
  if (!acc) return `the nominative "${nomS}" needs its accent`;
  const target = acc.pos;
  const oxytone = acc.pos === nuclei(nom).length - 1;
  w.cells.set("sg.nom", { forms: [nomS], rule: "the nominative, as in the dictionary entry" });

  if (cls === "decl1" || cls === "decl2") {
    const genB = bare(d.gen);
    let endN: string; // the nominative ending removed to get the stem
    let shape: Shape;
    let what: string;
    let stemLen: "L" | "S" | undefined; // 1st declension -α: long or short
    if (cls === "decl2") {
      if (!genB.endsWith("ου")) return `2nd declension nouns have the genitive in -ου ("${render(d.gen)}")`;
      if (gender === "n") {
        if (!nb.endsWith("ον")) return `2nd declension neuters end in -ον ("${nomS}")`;
        endN = "ον";
        shape = { sg: [null, "ου", "ῳ", "ον", "ον"], pl: ["α", "ων", "οις", "α", "α"] };
      } else {
        if (!nb.endsWith("ος")) return `2nd declension masculines and feminines end in -ος ("${nomS}"); contracted nouns (νοῦς) need a table`;
        endN = "ος";
        shape = { sg: [null, "ου", "ῳ", "ον", "ε"], pl: ["οι", "ων", "οις", "ους", "οι"] };
      }
      what = "2nd declension";
    } else {
      what = "1st declension";
      if (gender === "m") {
        if (!genB.endsWith("ου")) return `1st declension masculines have the genitive in -ου ("${render(d.gen)}")`;
        if (nb.endsWith("ης")) {
          endN = "ης";
          shape = { sg: [null, "ου", "ῃ", "ην", nb.endsWith("της") ? "α" : "η"], pl: ["αι", "*", "αις", "α:ς", "αι"] };
        } else if (nb.endsWith("ας")) {
          endN = "ας";
          shape = { sg: [null, "ου", "ᾳ", "α:ν", "α:"], pl: ["αι", "*", "αις", "α:ς", "αι"] };
        } else return `1st declension masculines end in -ης or -ας ("${nomS}")`;
      } else {
        if (nb.endsWith("η")) {
          if (!genB.endsWith("ης")) return `"${nomS}": a 1st declension noun in -η has the genitive in -ης`;
          endN = "η";
          shape = { sg: [null, "ης", "ῃ", "ην", "η"], pl: ["αι", "*", "αις", "α:ς", "αι"] };
        } else if (nb.endsWith("α")) {
          endN = "α";
          const n = nuclei(nom).length;
          // The length of the final α: shown by the accent where it can be (Smyth 216–219).
          const shortByAccent = acc.pos === n - 3 || (acc.pos === n - 2 && acc.accent === CIRC);
          const pen = nuclei(nom)[n - 2];
          const longByAccent = acc.pos === n - 2 && acc.accent === ACUTE && pen?.len === "L";
          if (genB.endsWith("ης")) {
            if (longByAccent) return `"${nomS}" with the genitive in -ης should have a short α, but its accent shows a long one`;
            stemLen = "S";
            shape = { sg: [null, "ης", "ῃ", "αν", "α"], pl: ["αι", "*", "αις", "α:ς", "αι"] };
          } else if (genB.endsWith("ας")) {
            if (!/[ειρ]α$/.test(nb)) return `"${nomS}": -α with the genitive -ας comes after ε, ι or ρ; check the genitive`;
            stemLen = shortByAccent ? "S" : "L";
            shape = stemLen === "L" ? { sg: [null, "α:ς", "ᾳ", "α:ν", "α:"], pl: ["αι", "*", "αις", "α:ς", "αι"] } : { sg: [null, "α:ς", "ᾳ", "αν", "α"], pl: ["αι", "*", "αις", "α:ς", "αι"] };
          } else return `"${nomS}": the genitive of a 1st declension noun in -α ends in -ας or -ης`;
        } else return `1st declension feminines end in -η or -α ("${nomS}")`;
      }
    }
    const stem = hinted(stripAccents(nom).slice(0, nom.length - [...endN].length), d.hintLong, d.hintShort);
    // A circumflex in the nominative shows a long vowel there.
    const stemMarked = acc.accent === CIRC ? markSyllable(stem, target, "L") : stem;
    const forms = (num: "sg" | "pl") => (num === "sg" ? shape.sg : shape.pl);
    for (const num of ["sg", "pl"] as const)
      GRC_CASES.forEach((c, i) => {
        let e = forms(num)[i];
        if (e === null) return;
        const slot = `${num}.${c}`;
        if (e === "*") {
          // 1st declension genitive plural: always -ῶν (Smyth 214 b).
          const ls = persistent(concat(stemMarked, notation("ων")), target, { onUltima: true, ultimaCirc: true });
          return set(slot, ls, `${what}: the genitive plural is always -ῶν`);
        }
        const gd = c === "gen" || c === "dat";
        const ls = persistent(concat(stemMarked, notation(e)), target, { ultimaCirc: oxytone && gd });
        set(slot, ls, `${what}: -${render(notation(e))}${oxytone && gd ? "; an oxytone takes a circumflex in the genitive and dative" : ""}; the accent stays on the syllable of the nominative as far as the ultima allows`);
      });
    return checkGen(w, item);
  }

  if (cls === "decl3") {
    const genB = bare(d.gen);
    if (!genB.endsWith("ος")) return `3rd declension nouns have the genitive in -ος ("${render(d.gen)}"); πόλις-type nouns are decl3-i, βασιλεύς decl3-eu, γένος decl3-s`;
    const gacc = accentOf(d.gen);
    if (!gacc) return `the genitive "${render(d.gen)}" needs its accent`;
    let stem = stripAccents(d.gen).slice(0, d.gen.length - 2);
    if (isVowel(stem[stem.length - 1])) return `"${nomS}" has a vowel stem (${render(stem)}-): use decl3-i or decl3-eu, or give a table`;
    // The genitive shows the length of its accented penult: acute = short, circumflex = long.
    const gns = nuclei(d.gen);
    if (gacc.pos === gns.length - 2) stem = markSyllable(stem, gacc.pos, gacc.accent === CIRC ? "L" : "S");
    if (acc.accent === CIRC && nuclei(stem)[target]) stem = markSyllable(stem, target, "L");
    stem = hinted(stem, d.hintLong, d.hintShort);
    const mono = nuclei(nom).length === 1;
    // The genitive adds a syllable, so an accent on the nominative's antepenult moves one place
    // along when it would otherwise stand too far back (ὄνομα, ὀνόματος; Smyth 163).
    const shifted = !mono && gacc.pos === gns.length - 3 && acc.pos === gacc.pos - 1;
    if (!mono && gacc.pos !== acc.pos && !shifted)
      return `the genitive "${render(d.gen)}" in dict doesn't match the rules for ${cls}: the accent should stay on the syllable it has in "${nomS}" (persistent accent); check the accents, or give a table`;
    // One-syllable stems keep the nominative's accent outside the genitive and dative (θήρ, θῆρα).
    const gt = mono || shifted ? acc.pos : gacc.pos;
    const neut = gender === "n";
    const rule = (e: string, extra = "") => `3rd declension: stem ${render(stem)}- + -${e}${extra}`;
    const form = (e: string, gd: boolean) => persistent(concat(stem, notation(e)), gt, mono && gd ? { onUltima: true, ultimaCirc: true } : {});
    const monoNote = (gd: boolean) => (mono && gd ? "; one-syllable stems accent the ending in the genitive and dative" : "");
    set("sg.gen", form("ος", true), rule("ος", monoNote(true)));
    set("sg.dat", form("ι", true), rule("ι", monoNote(true)));
    // Dative plural: the stem's last consonant meets σ (Smyth 250).
    const dp = datPlural(stem);
    const dls = persistent(concat(dp.stem, notation(dp.end ?? "σι")), gt, mono ? { onUltima: true, ultimaCirc: true } : {});
    set("pl.dat", dls, `3rd declension dative plural: ${dp.how} + -σι(ν)${monoNote(true)}`, true);
    const monoGenPl = mono && !MONO_EXCEPT.includes(nomS);
    set("pl.gen", persistent(concat(stem, notation("ων")), gt, monoGenPl ? { onUltima: true, ultimaCirc: true } : {}), rule("ων", monoGenPl ? monoNote(true) : mono ? `; ${nomS} is an exception: the genitive plural keeps the stem accent` : ""));
    if (neut) {
      for (const c of ["acc", "voc"]) w.cells.set(`sg.${c}`, { forms: [nomS], rule: `Neuters: the ${c === "acc" ? "accusative" : "vocative"} is the nominative` });
      for (const c of ["nom", "acc", "voc"]) set(`pl.${c}`, form("α", false), rule("α", " (neuter plural)"));
    } else {
      const dental = /[τδθ]$/.test(bare(stem));
      // Barytone -ις/-υς with a dental stem: accusative in -ν (χάριν; Smyth 247).
      if (dental && /(ις|υς)$/.test(nb) && !oxytone) w.cells.set("sg.acc", { forms: [render(nom).replace(/ς$/, "ν")], rule: `Barytone nouns in -ις/-υς with a dental stem take -ν in the accusative (χάριν)` });
      else set("sg.acc", form("α", false), rule("α"));
      for (const c of ["nom", "voc"]) set(`pl.${c}`, form("ες", false), rule("ες"));
      set("pl.acc", form("ας", false), rule("ας"));
      // Vocative singular (Smyth 248, 249).
      const sb = bare(stem);
      if (/ι[τδθ]$/.test(sb)) w.cells.set("sg.voc", { forms: [render(nom).replace(/ς$/, "")], rule: `Stems in -ιδ/-ιτ drop the dental in the vocative (${render(nom).replace(/ς$/, "")})` });
      else if (/ντ$/.test(sb)) set("sg.voc", recessive(stem.slice(0, -1)), `Stems in -ντ drop the τ in the vocative`);
      else if (/[νρλ]$/.test(sb) && !oxytone) set("sg.voc", recessive(stem), `Barytone stems in ν or ρ use the bare stem as the vocative, with recessive accent`);
      else w.cells.set("sg.voc", { forms: [nomS], rule: "the vocative is the nominative" });
    }
    return checkGen(w, item);
  }

  if (cls === "decl3-i") {
    if (!nb.endsWith("ις") || bare(d.gen) !== nb.slice(0, -2) + "εως") return `decl3-i is for nouns like πόλις, πόλεως ("${nomS}, ${render(d.gen)}")`;
    const stem = stripAccents(nom).slice(0, nom.length - 2);
    const e = (x: string, o: { shortUltima?: boolean } = {}) => persistent(concat(stem, notation(x)), target, o);
    const r = "3rd declension ι-stem (πόλις): the accent stays on the syllable of the nominative; -εως and -εων count as short (Smyth 163 a, 268)";
    set("sg.gen", e("εως", { shortUltima: true }), r);
    set("sg.dat", e("ει"), r);
    set("sg.acc", e("ιν"), r);
    set("sg.voc", e("ι"), r);
    for (const c of ["nom", "acc", "voc"]) set(`pl.${c}`, e("εις"), r);
    set("pl.gen", e("εων", { shortUltima: true }), r);
    set("pl.dat", e("εσι"), r, true);
    return;
  }

  if (cls === "decl3-eu") {
    if (!nb.endsWith("ευς") || !oxytone) return `decl3-eu is for nouns like βασιλεύς, βασιλέως ("${nomS}")`;
    const stem = stripAccents(nom).slice(0, nom.length - 3);
    const r = "3rd declension ευ-stem (βασιλεύς), Smyth 275";
    const fx = (x: string) => concat(stem, notation(x));
    set("sg.gen", fx("έως"), r);
    set("sg.dat", fx("εῖ"), r);
    set("sg.acc", fx("έα:"), r);
    set("sg.voc", fx("εῦ"), r);
    for (const c of ["nom", "voc"]) w.cells.set(`pl.${c}`, { forms: [render(fx("ῆς")), render(fx("εῖς"))], rule: `${r}: -ῆς, later -εῖς` });
    set("pl.gen", fx("έων"), r);
    set("pl.dat", fx("εῦσι"), r, true);
    set("pl.acc", fx("έα:ς"), r);
    return;
  }

  if (cls === "decl3-s") {
    if (gender !== "n" || !nb.endsWith("ος") || bare(d.gen) !== nb.slice(0, -2) + "ους") return `decl3-s is for neuters like γένος, γένους ("${nomS}"); masculine sigma stems (Σωκράτης) need a table`;
    let stem = stripAccents(nom).slice(0, nom.length - 2);
    if (acc.accent === CIRC) stem = markSyllable(stem, target, "L");
    stem = hinted(stem, d.hintLong, d.hintShort);
    const e = (x: string, o = {}) => persistent(concat(stem, notation(x)), target, o);
    const r = "3rd declension σ-stem neuter (γένος < γενεσ-): ε contracts with the ending";
    set("sg.gen", e("ους"), r);
    set("sg.dat", e("ει"), r);
    for (const c of ["acc", "voc"]) w.cells.set(`sg.${c}`, { forms: [nomS], rule: `Neuters: the ${c === "acc" ? "accusative" : "vocative"} is the nominative` });
    for (const c of ["nom", "acc", "voc"]) set(`pl.${c}`, e("η"), `${r} (-εα → -η)`);
    set("pl.gen", e("ων", { onUltima: true, ultimaCirc: true }), `${r}: -έων → -ῶν`);
    set("pl.dat", e("εσι"), r, true);
    return;
  }
  return `"${cls}" isn't a Greek noun class`;
}

/** A dictionary genitive that the rules don't reproduce is reported (wrong accent or class). */
function checkGen(w: ClassicalWord, item: VocabItem): string | undefined {
  const made = w.cells.get("sg.gen")?.forms[0];
  const given = nfc(dictParts(item)[1] ?? "");
  if (made && !given.startsWith("-") && made !== given) return `the genitive "${given}" in dict doesn't match the rules for ${item.conj} (${made}): check its accent and the class, or give a table`;
  return undefined;
}

/** Dative plural stems (Smyth 250, 209). */
function datPlural(stem: L[]): { stem: L[]; how: string; end?: string } {
  const b = bare(stem);
  let s = copy(stem);
  const last = b.slice(-1);
  if (/ντ$/.test(b)) {
    s = s.slice(0, -2);
    const v = s[s.length - 1];
    const lv = v.b.toLowerCase();
    if (lv === "ο") s.push({ b: "υ", m: new Set() });
    else if (lv === "ε") s.push({ b: "ι", m: new Set() });
    else if (lv === "α" || lv === "ι" || lv === "υ") (v.m.delete(BREVE), v.m.add(MACRON));
    return { stem: s, how: "ντ drops before σ and the vowel lengthens" };
  }
  if (/[τδθ]$/.test(b)) {
    s = s.slice(0, -1);
    const b2 = bare(s);
    if (/[κγχ]$/.test(b2)) return { stem: [...s.slice(0, -1), { b: "ξ", m: new Set() }], how: "the dental drops and κ, γ, χ + σ → ξ", end: "ι" };
    return { stem: s, how: "τ, δ, θ drop before σ" };
  }
  if (last === "ν") return { stem: s.slice(0, -1), how: "ν drops before σ" };
  if (/[κγχ]/.test(last)) return { stem: [...s.slice(0, -1), { b: "ξ", m: new Set() }], how: "κ, γ, χ + σ → ξ", end: "ι" };
  if (/[πβφ]/.test(last)) return { stem: [...s.slice(0, -1), { b: "ψ", m: new Set() }], how: "π, β, φ + σ → ψ", end: "ι" };
  if (last === "σ") return { stem: s.slice(0, -1), how: "σσ → σ" };
  return { stem: s, how: `the stem ${render(stem)}-` };
}

// ---------------------------------------------------------------------------------------------
// Adjectives

function gAdj(item: VocabItem): ClassicalWord | string {
  const cls = item.conj ?? "";
  const w: ClassicalWord = { kind: "adj", slots: adjSlots(GRC_CASES), optional: new Set(), cells: new Map(), missing: new Map() };
  if (!item.dict) return cls === "adj12" ? `give "dict", the dictionary entry ("ἀγαθός, -ή, -όν"; "ἄξιος, -α, -ον"; "ἄδικος, -ον")` : `give "dict", the dictionary entry ("ἀληθής, -ές"; "σώφρων, -ον")`;
  const parts = dictParts(item);
  const m = parts[0];
  if (nfc(item.term) !== m) return `the term "${item.term}" should be the masculine nominative in dict ("${m}")`;
  const builtin = GRC_ADJ_TABLES[m];
  if (builtin) {
    applyTable(w, builtin.forms, item.term);
    for (const c of w.cells.values()) c.rule = builtin.note;
    return w;
  }
  if (cls === "adj") {
    // Table-only adjectives (πᾶς, ἡδύς, numerals with genders…).
    for (const s of w.slots) w.missing.set(s, `"adj" adjectives come from their table: give forms ("sg": the 15 forms, nominative to vocative, each masculine, feminine, neuter; "pl": the same)`);
    if (!item.forms) return `"adj" adjectives come from their table: give forms ("sg", "pl"; see docs/COURSE_FORMAT.md)`;
    return w;
  }
  const mL = parse(m);
  const acc = accentOf(mL);
  if (!acc) return `"${m}" needs its accent`;
  const target = acc.pos;
  const oxy = acc.pos === nuclei(mL).length - 1;
  const f = item.forms ?? {};
  const set = (slot: string, ls: L[] | null, rule: string, nu = false) => {
    if (!ls) return void w.missing.set(slot, lengthReason(m));
    w.cells.set(slot, nuCell(ls, nu, rule));
  };
  if (cls === "adj12") {
    if (!bare(m).endsWith("ος")) return `1st/2nd declension adjectives end in -ος ("${m}")`;
    let fem: "η" | "α:" | null;
    if (parts.length === 2) fem = null;
    else if (parts.length === 3) {
      const fb = bare(parts[1].replace(/^-/, ""));
      fem = fb.endsWith("η") ? "η" : fb.endsWith("α") ? "α:" : (undefined as never);
      if (fem === undefined) return `the feminine "${parts[1]}" should end in -η or -α`;
    } else return `dict "${item.dict}" needs the nominatives ("ἀγαθός, -ή, -όν"; two endings: "ἄδικος, -ον")`;
    let stem = hinted(stripAccents(mL).slice(0, mL.length - 2), f.long, f.short);
    if (acc.accent === CIRC) stem = markSyllable(stem, target, "L");
    // The letter before the ending, without breathings or accents (οἷος: ι, so οἵα).
    const last = bare(stem).normalize("NFD").replace(/\p{M}/gu, "").slice(-1);
    if (fem === "α:" && !/[ειρ]$/.test(last)) return `"${m}": a feminine in -α comes after ε, ι or ρ; otherwise it's -η`;
    // Forms written in full must be this stem's (τοιοῦτος, τοιαύτη, τοιοῦτο is not: Smyth 333).
    const plain = (x: string) => bare(x).normalize("NFD").replace(/\p{M}/gu, "");
    const given: [string | undefined, string][] = parts.length === 3 ? [[parts[1], fem!], [parts[2], "ον"]] : [[parts[1], "ον"]];
    for (const [x, e] of given)
      if (x && !x.startsWith("-") && plain(x) !== plain(render(stem)) + plain(render(notation(e))))
        return `"${x}" isn't ${render(stem)}- + -${render(notation(e))}: an adjective whose stem changes (τοιοῦτος, τοιαύτη, τοιοῦτο) needs a table (conj "adj")`;
    const masc = { sg: ["ος", "ου", "ῳ", "ον", "ε"], pl: ["οι", "ων", "οις", "ους", "οι"] };
    const neut = { sg: ["ον", "ου", "ῳ", "ον", "ον"], pl: ["α", "ων", "οις", "α", "α"] };
    const feminine = fem && { sg: [fem, fem + "ς", fem === "η" ? "ῃ" : "ᾳ", fem + "ν", fem], pl: ["αι", "ων", "αις", "α:ς", "αι"] };
    for (const num of ["sg", "pl"] as const)
      GRC_CASES.forEach((c, i) => {
        const gd = c === "gen" || c === "dat";
        for (const g of GENDERS) {
          const tab = g === "m" ? masc : g === "n" ? neut : feminine ?? masc;
          const e = tab[num][i];
          const rule = `${fem ? "1st/2nd" : "2nd"} declension adjective${!fem && g === "f" ? " of two endings (the feminine is like the masculine)" : ""}: -${render(notation(e))}${oxy && gd ? "; an oxytone takes a circumflex in the genitive and dative" : ""}${g === "f" && c === "gen" && num === "pl" && fem ? "; the feminine genitive plural is accented like the masculine" : ""}`;
          set(`${num}.${c}.${g}`, persistent(concat(stem, notation(e)), target, { ultimaCirc: oxy && gd }), rule);
        }
      });
    w.cells.set("sg.nom.m", { forms: [m], rule: "the masculine nominative, as in the dictionary entry" });
    return w;
  }
  if (cls === "adj3") {
    const mb = bare(m);
    if (mb.endsWith("ης")) {
      if (!oxy) return `"${m}": only oxytone adjectives in -ης (ἀληθής) are generated; give a table`;
      const stem = stripAccents(mL).slice(0, mL.length - 2);
      const r = "3rd declension σ-stem adjective (ἀληθής < ἀληθεσ-): ε contracts with the ending (Smyth 292)";
      const mf = { sg: ["ής", "οῦς", "εῖ", "ῆ", "ές"], pl: ["εῖς", "ῶν", "έσι", "εῖς", "εῖς"] };
      const n = { sg: ["ές", "οῦς", "εῖ", "ές", "ές"], pl: ["ῆ", "ῶν", "έσι", "ῆ", "ῆ"] };
      for (const num of ["sg", "pl"] as const)
        GRC_CASES.forEach((c, i) => {
          for (const g of GENDERS) {
            const e = (g === "n" ? n : mf)[num][i];
            set(`${num}.${c}.${g}`, concat(stem, notation(e)), r, e === "έσι");
          }
        });
      return w;
    }
    if (mb.endsWith("ων")) {
      const stem = hinted(stripAccents(mL).slice(0, mL.length - 2), f.long, f.short);
      const r = "3rd declension ν-stem adjective (σώφρων, σῶφρον): recessive accent (Smyth 290)";
      const mf = { sg: ["ων", "ονος", "ονι", "ονα", "ον"], pl: ["ονες", "ονων", "οσι", "ονας", "ονες"] };
      const n = { sg: ["ον", "ονος", "ονι", "ον", "ον"], pl: ["ονα", "ονων", "οσι", "ονα", "ονα"] };
      for (const num of ["sg", "pl"] as const)
        GRC_CASES.forEach((c, i) => {
          for (const g of GENDERS) {
            const e = (g === "n" ? n : mf)[num][i];
            set(`${num}.${c}.${g}`, recessive(concat(stem, notation(e))), r, e === "οσι");
          }
        });
      return w;
    }
    return `generated 3rd declension adjectives end in -ης (ἀληθής) or -ων (σώφρων); "${m}" needs a table`;
  }
  return `"${cls}" isn't a Greek adjective class`;
}

// ---------------------------------------------------------------------------------------------
// Verbs

const SIX = (s: string) => s.split(" ");
const T = {
  act: { ind: SIX("ω εις ει ομεν ετε ουσι(ν)"), subj: SIX("ω ῃς ῃ ωμεν ητε ωσι(ν)"), opt: SIX("οιμι οις οι^ οιμεν οιτε οιεν"), imp: SIX("ε ετω ετε οντων"), inf: "ειν", ptc: SIX("ων ουσα ον") },
  mp: { ind: SIX("ομαι ῃ/ει εται ομεθα εσθε ονται"), subj: SIX("ωμαι ῃ ηται ωμεθα ησθε ωνται"), opt: SIX("οιμην οιο οιτο οιμεθα οισθε οιντο"), imp: SIX("ου εσθω εσθε εσθων"), inf: "εσθαι", ptc: SIX("ομενος ομενη ομενον") },
  impfAct: SIX("ον ες ε(ν) ομεν ετε ον"),
  impfMp: SIX("ομην ου ετο ομεθα εσθε οντο"),
  aor1: { ind: SIX("α ας ε(ν) αμεν ατε αν"), opt: SIX("αιμι αις/ειας αι^/ειε(ν) αιμεν αιτε αιεν/ειαν"), imp: SIX("ον ατω ατε αντων"), ptc: SIX("α:ς α:σα αν") },
  aor1Mid: { ind: SIX("αμην ω ατο αμεθα ασθε αντο"), opt: SIX("αιμην αιο αιτο αιμεθα αισθε αιντο"), imp: SIX("αι ασθω ασθε ασθων"), inf: "ασθαι", ptc: SIX("αμενος αμενη αμενον") },
  pass: { ind: SIX("ην ης η ημεν ητε ησαν"), subj: SIX("ῶ ῇς ῇ ῶμεν ῆτε ῶσι(ν)"), opt: SIX("είην είης είη εῖμεν/είημεν εῖτε/είητε εῖεν/είησαν"), imp: SIX("ητι ητω ητε εντων"), inf: "ῆναι", ptc: SIX("είς εῖσα έν") },
  perfAct: { ind: SIX("α ας ε(ν) αμεν ατε α:σι(ν)"), inf: "έναι", ptc: SIX("ώς υῖα ός") },
  plpfAct: SIX("η/ειν ης/εις ει(ν) εμεν ετε εσαν"),
  perfMp: { ind: SIX("μαι σαι ται μεθα σθε νται"), inf: "σθαι", ptc: SIX("μένος μένη μένον") },
  plpfMp: SIX("μην σο το μεθα σθε ντο"),
  /** Attic contract optative, active singular (τιμῴην, ποιοίην, δηλοίην; Smyth 393). */
  contractOpt: SIX("οιην/οιμι οιης/οις οιη/οι^ οιμεν οιτε οιεν"),
};

const FINITE_MOODS = ["ind", "subj", "opt"];
export const GRC_VERB_FORMS: string[] = [
  ...["act", "mp"].flatMap((v) => ["ind", "subj", "opt", "imp", "inf", "ptc"].map((m) => `pres-${v}-${m}`)),
  "impf-act-ind",
  "impf-mp-ind",
  ...["act", "mid", "pass"].flatMap((v) => ["ind", "opt", "inf", "ptc"].map((m) => `fut-${v}-${m}`)),
  ...["act", "mid", "pass"].flatMap((v) => ["ind", "subj", "opt", "imp", "inf", "ptc"].map((m) => `aor-${v}-${m}`)),
  ...["act", "mp"].flatMap((v) => ["ind", "inf", "ptc"].map((m) => `perf-${v}-${m}`)),
  "plpf-act-ind",
  "plpf-mp-ind",
];
export const GRC_VERB_SLOTS: string[] = GRC_VERB_FORMS.flatMap((f) => {
  const m = f.split("-")[2];
  if (FINITE_MOODS.includes(m)) return PERSONS.map((p) => `${f}.${p}`);
  if (m === "imp") return IMP_GRC.map((p) => `${f}.${p}`);
  if (m === "ptc") return GENDERS.map((g) => `${f}.${g}`);
  return [f];
});

/** Verbs whose imperfect augment is ει- (Smyth 431). */
const EI_AUGMENT = ["ἔχω", "ἕπομαι", "ἐργάζομαι", "ἐάω", "ἐθίζω", "ἕλκω", "ἕρπω", "ἑστιάω", "ἑλίσσω", "ἕλκω"];
/** Verbs that also take ἠ- (Smyth 430). */
const ETA_AUGMENT = ["βούλομαι", "δύναμαι", "μέλλω"];
/** Second aorist imperatives accented on the ending (Smyth 424 b). */
const OXYTONE_IMP: Record<string, true> = { εὑρίσκω: true, λαμβάνω: true, λέγω: true, ἔρχομαι: true, ὁράω: true };
/** 2nd singular middle in -ει only (Smyth 628). */
const EI_ONLY = ["βούλομαι", "οἴομαι", "ὄψομαι"];

const TEMPORAL: Record<string, string> = { α: "η", ε: "η", ο: "ω", ι: "ι:", υ: "υ:", αι: "ῃ", ει: "ῃ", οι: "ῳ", αυ: "ηυ", ευ: "ηυ", ου: "ου", η: "η", ω: "ω", ᾳ: "ᾳ", ῃ: "ῃ", ῳ: "ῳ" };

/** The augmented forms of a stem (no accents), the usual first (Smyth 428–437). */
function augments(stem: L[], term: string): L[][] {
  const st = stripAccents(stem);
  const first = st[0];
  if (!first) return [];
  if (!isVowel(first)) {
    if (first.b === "ρ") {
      const rest = copy(st.slice(1));
      return [[{ b: "ἐ".normalize("NFD")[0], m: new Set([SMOOTH]) }, { b: "ρ", m: new Set() }, { b: "ρ", m: new Set() }, ...rest]];
    }
    const out = [[{ b: "ε", m: new Set([SMOOTH]) }, ...copy(st)]];
    if (ETA_AUGMENT.includes(term)) out.push([{ b: "η", m: new Set([SMOOTH]) }, ...copy(st)]);
    return out;
  }
  const n0 = nuclei(st)[0];
  const init = render(stripAccents(st.slice(n0.i, n0.j + 1)).map((l) => ({ b: l.b, m: new Set([...l.m].filter((x) => x === ISUB)) })));
  const breathing = [SMOOTH, ROUGH].find((x) => st.slice(n0.i, n0.j + 1).some((l) => l.m.has(x))) ?? SMOOTH;
  const rest = copy(st.slice(n0.j + 1));
  const make = (v: string) => {
    const ls = notation(v);
    ls[ls.length - 1].m.add(breathing);
    return [...ls, ...rest];
  };
  const alts: string[] = [];
  // These verbs augment ε to ει only (εἶχον, not *ἦχον: Smyth 431).
  if (EI_AUGMENT.includes(term) && init === "ε") alts.push("ει");
  else if (TEMPORAL[init]) alts.push(TEMPORAL[init]);
  if (init === "ει" || init === "ευ") alts.push(init);
  return [...new Set(alts)].map(make);
}

/** Remove the augment of a principal part, given the unaugmented present stem. */
function unaugment(part: L[], present: L[], term: string): L[] | null {
  const pres = stripAccents(present);
  const p = bare(part);
  const vowel = isVowel(pres[0]);
  const presInit = vowel ? pres.slice(0, nuclei(pres)[0].j + 1) : pres[0].b === "ρ" ? [{ b: "ρ", m: new Set([ROUGH]) }] : [];
  for (const a of augments(pres, term)) {
    const n = vowel ? nuclei(a)[0].j + 1 : pres[0].b === "ρ" ? 3 : 1;
    const augInit = bare(a.slice(0, n));
    const next = vowel ? "" : pres[0].b === "ρ" ? "" : bare(pres.slice(0, 1));
    if (p.startsWith(augInit + next)) return [...copy(presInit), ...stripAccents(part).slice(n)];
  }
  // ἑα- for ἁ- (ἑάλων, ἑάλωκα from ϝαλ-: Smyth 431).
  if (bare(pres.slice(0, 1)) === "ἁ" && p.startsWith("ἑα")) return [...copy(presInit), ...stripAccents(part).slice(2)];
  // A syllabic augment on another stem (ἔσχον for ἔχω, ἔφαγον for ἐσθίω, ὑπ-εσχόμην): ἐ + a
  // consonant is always the augment, since a stem in ε- augments to η- or ει-.
  if (part[0] && bare(part.slice(0, 1)) === "ἐ" && part[1] && !isVowel(part[1]) && part[1].b !== "ρ") return stripAccents(part).slice(1);
  return null;
}

// --- Compound verbs: forms.prefix ("προσ" for προσβάλλω). The simplex is generated and the
// prefix attached: augment after the prefix, a final vowel elided before a vowel (not περί,
// πρό), aspirated before a rough breathing (ἀφ-, καθ-), ἐκ → ἐξ, assimilated συλ-/συμ-/ἐμ- → συν-,
// ἐν- before a vowel. The accent doesn't go back past the augment or the prefix's last syllable.

const NO_ELISION = ["περι", "προ"];
/** Verbs that start like a compound (the checker asks for forms.prefix). */
const COMPOUND_LOOK = /^(ἀπο|ἀπ|ἀφ|ἐπι|ἐπ|ἐφ|κατα|κατ|καθ|μετα|μετ|μεθ|παρα|παρ|ἀνα|δια|ὑπο|ὑπ|ὑφ|ἀντι|ἀμφι|περι|προσ|προ|συν|συλ|συμ|συγ|ἐκ|ἐξ|εἰσ|ὑπερ|ἐμ|ἐγ)/;
/** Elided or aspirated prefixes, as written before a vowel, and their full form before a consonant. */
const FULL_PREFIX: Record<string, string> = { ἀπ: "ἀπο", ἀφ: "ἀπο", ἐπ: "ἐπι", ἐφ: "ἐπι", κατ: "κατα", καθ: "κατα", μετ: "μετα", μεθ: "μετα", παρ: "παρα", ὑπ: "ὑπο", ὑφ: "ὑπο", ἀντ: "ἀντι", ἀνθ: "ἀντι", ἀμφ: "ἀμφι", δι: "δια", ἀν: "ἀνα", ἐξ: "ἐκ" };
/** The prefix before a consonant (ὑπ- of ὑπισχνέομαι is ὑπο- in ὑπόσχωμαι). */
const fullPrefix = (p: string) => FULL_PREFIX[bare(p)] ?? bare(p);
const ASSIMILATED: Record<string, string> = { συλ: "συν", συμ: "συν", συγ: "συν", συρ: "συν", συσ: "συν", συ: "συν", ἐμ: "ἐν", ἐγ: "ἐν", ἐλ: "ἐν", ἐρ: "ἐν" };
const ASPIRATE: Record<string, string> = { π: "φ", τ: "θ", κ: "χ" };

/** The prefix as it stands before a vowel (with a rough breathing or not). */
function prefixBeforeVowel(p: string, rough: boolean): string {
  let b = bare(p);
  if (ASSIMILATED[b]) return ASSIMILATED[b];
  if (b === "ἐκ") return "ἐξ";
  if (/[αεηιουω]$/.test(b) && !NO_ELISION.includes(b)) b = b.slice(0, -1);
  if (rough && ASPIRATE[b.slice(-1)]) b = b.slice(0, -1) + ASPIRATE[b.slice(-1)];
  return b;
}

/**
 * Strip the prefix from a principal part: the simplex form, or null. A prefix given as written
 * before a vowel (ὑπ- of ὑπ-ισχνέομαι) is full before a consonant (ὑπο-σχήσομαι), but ὑπ-οσχ… and
 * ὑπο-σχ… look alike: `initials` (the letters the simplex's parts may start with: the present's
 * first vowel, its augments and ε-) decide. Without them the prefix as given wins.
 */
function stripPrefix(part: string, p: string, initials?: string[]): string | null {
  const full = fullPrefix(p);
  const elided = stripAs(part, p, false);
  if (full === bare(p) || !bare(part).startsWith(full)) return elided;
  const first = elided ? bare(elided).normalize("NFD").replace(/\p{M}/gu, "")[0] : undefined;
  if (elided && !(initials && first && /[αεηιουω]/.test(first) && !initials.includes(first))) return elided;
  return stripAs(part, full, true) ?? elided;
}

/** The letters a compound's simplex parts may start with after an elided prefix (see stripPrefix). */
function simplexInitials(present: string, term: string): string[] {
  const first = (ls: L[]) => bare(ls).normalize("NFD").replace(/\p{M}/gu, "")[0];
  const pres = parse(present);
  return [...new Set([first(pres), "ε", ...augments(stripAccents(pres), term).map(first)].filter(Boolean))];
}

function stripAs(part: string, p: string, consonantOnly: boolean): string | null {
  const word = bare(part);
  const ls = parse(part);
  const tries: [string, boolean][] = consonantOnly ? [[bare(p), false]] : [[bare(p), false], [prefixBeforeVowel(p, false), false], [prefixBeforeVowel(p, true), true]];
  if (!consonantOnly && bare(p) === "ἐξ") tries.push(["ἐκ", false]);
  for (const [cand, rough] of tries.sort((a, b) => b[0].length - a[0].length)) {
    if (!word.startsWith(cand)) continue;
    const n = [...cand.normalize("NFD")].filter((c) => !/\p{M}/u.test(c)).length;
    const rest = copy(ls.slice(n));
    if (!rest.length) continue;
    if (consonantOnly && isVowel(rest[0])) continue;
    if (isVowel(rest[0])) {
      const n0 = nuclei(rest)[0];
      const has = rest.slice(n0.i, n0.j + 1).some((l) => l.m.has(SMOOTH) || l.m.has(ROUGH));
      if (!has) rest[n0.j].m.add(rough ? ROUGH : SMOOTH);
    }
    return render(rest);
  }
  return null;
}

/** Put the prefix back on a (simplex) stem. */
function attach(p: string, stem: L[]): L[] {
  // The prepositions' α, ι, υ are short (κατά, ἀμφί, σύν), which the accent may need (κατάβα).
  if (!stem.length || !isVowel(stem[0])) return [...markLengths(parse(fullPrefix(p)), "S"), ...copy(stem)];
  const out = copy(stem);
  const n0 = nuclei(out)[0];
  const rough = out.slice(n0.i, n0.j + 1).some((l) => l.m.has(ROUGH));
  for (let k = n0.i; k <= n0.j; k++) out[k].m.delete(SMOOTH), out[k].m.delete(ROUGH);
  return [...markLengths(parse(prefixBeforeVowel(p, rough)), "S"), ...out];
}

interface Stem {
  ls: L[];
  /** Name for hints and messages. */
  name: "present" | "future" | "aorist" | "perfect";
}

interface GVerb {
  term: string;
  deponent: boolean;
  contract?: "α" | "ε" | "ο";
  pres: L[];
  impf?: L[][];
  impfWhy?: string;
  fut?: { ls: L[]; contract: boolean; middle: boolean };
  aor?: { ls: L[]; aug: L[]; second: boolean; middle: boolean; root?: RootVowel; augAlts?: L[][] };
  aorWhy?: string;
  /** Why the aorists' forms without the augment aren't made (an augment that can't be seen). */
  unaugWhy?: string;
  /** The aorist voices the refused aorist has (the others don't exist). */
  aorWhyVoices?: ("act" | "mid")[];
  perfAct?: { ls: L[]; alts?: L[][] };
  perfMp?: { ls: L[] };
  perfMpWhy?: string;
  aorPass?: { ls: L[]; aug: L[]; second: boolean };
  aorPassWhy?: string;
  long: string[];
  short: string[];
  dash: Set<number>;
  /** Compound verbs: the prefix (forms.prefix); the stems above are the simplex's. */
  prefix?: string;
  /** Compound verbs: see stripPrefix. */
  initials?: string[];
}

const isDash = (s: string | undefined) => !!s && /^[—–-]+$/.test(s.trim());

function gVerbData(item: VocabItem): GVerb | string {
  const cls = item.conj ?? "";
  const term = nfc(item.term);
  if (!item.dict) return `give "dict", the six principal parts ("λύω, λύσω, ἔλυσα, λέλυκα, λέλυμαι, ἐλύθην"; — for a missing part)`;
  const parts = dictParts(item);
  if (parts.length !== 6) return `dict "${item.dict}" needs all six principal parts, with — for a part the verb lacks (it has ${parts.length})`;
  if (parts[0] !== term) return `the term "${item.term}" should be the first principal part in dict ("${parts[0]}")`;
  const f = item.forms ?? {};
  // forms.prefix "—": not a compound (silences the checker's "may be a compound" warning).
  let prefix = f.prefix && !isDash(f.prefix) ? nfc(f.prefix).replace(/-$/, "") : undefined;
  // συν before σ + consonant is συ- (συ-σκευάζω, συ-στρατεύω; Smyth 91): "συσ" there means συ + σ-.
  if (prefix && bare(prefix) === "συσ" && /^συσ[^σαεηιουω]/.test(bare(term))) prefix = "συ";
  let others = dictAlts(item);
  if (prefix) {
    const present = stripPrefix(parts[0], prefix);
    const initials = present ? simplexInitials(present, present) : undefined;
    for (let i = 0; i < parts.length; i++) {
      if (isDash(parts[i])) continue;
      const simple = stripPrefix(parts[i], prefix, initials);
      if (!simple) return `forms.prefix "${prefix}": the principal part "${parts[i]}" doesn't start with it (or its elided form)`;
      parts[i] = simple;
    }
    others = others.map((a) => a.map((x) => stripPrefix(x, prefix, initials)).filter((x): x is string => !!x));
    const v = gVerbSimplex(cls, parts, f, prefix, others);
    if (typeof v !== "string") v.initials = initials;
    return v;
  }
  return gVerbSimplex(cls, parts, f, undefined, others);
}

/** Each principal part's alternatives after the first ("ἑάλων or ἥλων" → ["ἥλων"]), aligned with dictParts. */
function dictAlts(item: VocabItem): string[][] {
  return (item.dict ?? "")
    .replace(/\([^)]*\)/g, " ")
    .split(",")
    .map((p) => p.split(/\s+or\s+/).map((x) => nfc(x).trim()))
    .filter((a) => a[0])
    .map((a) => a.slice(1).filter(Boolean));
}

/** Root aorists (Smyth 682–687): ἔβην, ἀπέδρᾱν, ἔγνων, ἔδῡν; the long vowel the indicative ends in. */
type RootVowel = "η" | "α" | "ω" | "υ";

function gVerbSimplex(cls: string, parts: string[], f: NonNullable<VocabItem["forms"]>, prefix: string | undefined, others: string[][] = []): GVerb | string {
  const term = parts[0];
  const words = (s: string | undefined) => (s ?? "").split(/[\s,]+/).filter(Boolean);
  const long = words(f.long);
  const short = words(f.short);
  for (const k of [...long, ...short]) if (!["present", "future", "aorist", "perfect"].includes(k)) return `forms.long and forms.short name verb stems: present, future, aorist or perfect ("${k}")`;
  const p1 = parse(term);
  const b1 = bare(p1);
  const deponent = b1.endsWith("ομαι");
  if (!deponent && !b1.endsWith("ω")) return `"${term}" should end in -ω or -ομαι; -μι verbs need a table (conj "irr")`;
  let pres = stripAccents(p1).slice(0, p1.length - (deponent ? 4 : 1));
  let contract: GVerb["contract"];
  if (cls === "contract") {
    const v = bare(pres).slice(-1);
    if (!["α", "ε", "ο"].includes(v)) return `contract verbs are written uncontracted, ending in -άω, -έω or -όω ("${term}")`;
    contract = v as GVerb["contract"];
    pres = [...pres.slice(0, -1), { ...pres[pres.length - 1], m: new Set([...pres[pres.length - 1].m, ...(v === "α" ? [BREVE] : [])]) }];
  } else if (/[αεο]$/.test(bare(pres)) && cls === "omega") return `"${term}" ends in -${bare(pres).slice(-1)}ω: use conj "contract"`;
  const mark = (ls: L[], name: Stem["name"]) => (long.includes(name) ? markLengths(ls, "L") : short.includes(name) ? markLengths(ls, "S") : ls);
  pres = mark(pres, "present");
  const v: GVerb = { term, deponent, contract, pres, long, short, dash: new Set(), prefix };
  // ὑπ-ισχνέομαι without forms.prefix: ὑπεσχόμην looks like ῡ- + ὑπεσχ- (the augment of ι, υ doesn't
  // show), which would make *ὑπέσχωμαι. The aorist outside the indicative (which is dict's own form)
  // is refused until forms.prefix (or "—") says.
  const looksCompound = !prefix && !isDash(f.prefix) && COMPOUND_LOOK.test(bare(term));
  const compoundWhy = (part: string) => `"${term}" starts like a compound and its aorist ${part} shows no augment at the start: give forms.prefix (the prefix as written in the present, e.g. "ὑπ"), or "prefix": "—" if it isn't a compound`;
  parts.forEach((p, i) => isDash(p) && v.dash.add(i + 1));
  // Future.
  if (!isDash(parts[1])) {
    const p = parse(parts[1]);
    const b = bare(p);
    const circ = accentOf(p)?.accent === CIRC;
    if (b.endsWith("ομαι") || b.endsWith("ουμαι")) {
      const c = b.endsWith("ουμαι") && circ;
      v.fut = { ls: mark(stripAccents(p).slice(0, p.length - (c ? 5 : 4)), "future"), contract: c, middle: true };
      if (c) v.fut.ls.push({ b: "ε", m: new Set() });
    } else if (b.endsWith("ω")) {
      v.fut = { ls: mark(stripAccents(p).slice(0, p.length - 1), "future"), contract: circ, middle: false };
      if (circ) v.fut.ls.push({ b: "ε", m: new Set() });
    } else return `the future "${parts[1]}" should end in -ω or -ομαι`;
  }
  // Aorist.
  if (!isDash(parts[2])) {
    const shape = (b: string): { end: number; second: boolean; middle: boolean; root?: RootVowel } | undefined => {
      if (b.endsWith("αμην")) return { end: 4, second: false, middle: true };
      if (b.endsWith("ομην")) return { end: 4, second: true, middle: true };
      if (b.endsWith("ον")) return { end: 2, second: true, middle: false };
      if (b.endsWith("α")) return { end: 1, second: false, middle: false };
      // A root aorist: -ν straight after the long root vowel (ἔβην, ἔγνων, ἀπέδρᾱν, ἔδῡν).
      const r = /([ηωαυ])ν$/.exec(b);
      if (r) return { end: 1, second: false, middle: false, root: r[1] as RootVowel };
      return undefined;
    };
    /** The augmented stem of an aorist (a root aorist's final α, υ is long), and the unaugmented one. */
    const stems = (s: string) => {
      const p = parse(s);
      const sh = shape(bare(p))!;
      const aug = stripAccents(p).slice(0, p.length - sh.end);
      if (sh.root === "α" || sh.root === "υ") aug[aug.length - 1].m.add(MACRON);
      const un = unaugment(aug, stripAccents(p1), term);
      return { aug, un };
    };
    const sh = shape(bare(parts[2]));
    if (!sh) return `the aorist "${parts[2]}" should end in -α, -ον, -άμην, -όμην, or a long vowel + -ν for a root aorist (ἔβην, ἔγνων); -μι aorists need a table`;
    const { aug, un } = stems(parts[2]);
    if (looksCompound && un && bare(un) === bare(aug)) v.unaugWhy = compoundWhy(parts[2]);
    if (!un) (v.aorWhy = `the aorist ${parts[2]} isn't the augmented stem of ${term}: give the aorist forms (and the imperfect)`), (v.aorWhyVoices = sh.root ? ["act"] : sh.middle || deponent ? ["mid"] : ["act", "mid"]);
    else {
      // Another augment given with "or" (ἑάλων or ἥλων): the same stem, both accepted in the indicative.
      const augAlts: L[][] = [];
      for (const o of others[2] ?? []) {
        const s2 = shape(bare(o));
        if (!s2 || s2.end !== sh.end || s2.root !== sh.root || s2.second !== sh.second || s2.middle !== sh.middle) continue;
        const x = stems(o);
        if (x.un && bare(x.un) === bare(un)) augAlts.push(mark(x.aug, "aorist"));
      }
      v.aor = { ls: mark(un, "aorist"), aug: mark(aug, "aorist"), second: sh.second, middle: sh.middle, ...(sh.root ? { root: sh.root } : {}), ...(augAlts.length ? { augAlts } : {}) };
    }
  }
  if (!isDash(parts[3])) {
    const p = parse(parts[3]);
    if (!bare(p).endsWith("α")) return `the perfect "${parts[3]}" should end in -α`;
    // Another augment or reduplication given with "or" (ἑάλωκα or ἥλωκα): both accepted. Another
    // perfect (πέπεικα or πέποιθα) is only a note.
    const core = (x: string) => bare(x).normalize("NFD").replace(/\p{M}/gu, "").replace(/^[αεηιουω]+/, "");
    const alts = (others[3] ?? []).filter((x) => core(x) === core(parts[3])).map(parse).map((x) => stripAccents(x).slice(0, x.length - 1));
    v.perfAct = { ls: stripAccents(p).slice(0, p.length - 1), ...(alts.length ? { alts } : {}) };
  }
  if (!isDash(parts[4])) {
    const p = parse(parts[4]);
    const b = bare(p);
    if (!b.endsWith("μαι")) return `the perfect middle "${parts[4]}" should end in -μαι`;
    const st = stripAccents(p).slice(0, p.length - 3);
    if (!isVowel(st[st.length - 1])) v.perfMpWhy = `${parts[4]} has a consonant stem (assimilation, periphrastic 3rd plural): give the perfect and pluperfect middle forms`;
    else v.perfMp = { ls: mark(st, "perfect") };
  }
  if (!isDash(parts[5])) {
    const p = parse(parts[5]);
    if (!bare(p).endsWith("ην")) return `the aorist passive "${parts[5]}" should end in -ην`;
    const aug = stripAccents(p).slice(0, p.length - 2);
    const un = unaugment(aug, stripAccents(p1), term);
    if (looksCompound && un && bare(un) === bare(aug)) v.unaugWhy ??= compoundWhy(parts[5]);
    if (!un) v.aorPassWhy = `the aorist passive ${parts[5]} isn't the augmented stem of ${term}: give its forms`;
    else v.aorPass = { ls: un, aug, second: !bare(un).endsWith("θ") };
  }
  // The imperfect's augment: checked against the aorist's where there is one (ει-verbs are known).
  if ((v.aorWhy || v.aorPassWhy) && !EI_AUGMENT.includes(term)) v.impfWhy = `the aorist's augment isn't regular, so the imperfect isn't guessed: give forms.${deponent ? "impf-mp-ind" : "impf-act-ind / impf-mp-ind"}`;
  else v.impf = augments(pres, term).map((a) => (long.includes("present") ? markLengths(a, "L") : short.includes("present") ? markLengths(a, "S") : a));
  return v;
}

/** The kinds of accent an ending takes. */
type Acc = "rec" | "pen" | "fixed";
const hasAccent = (s: string) => /[́͂̀]/.test(s.normalize("NFD"));

interface Made {
  ls: L[] | null;
  nu: boolean;
}

/** Stem + ending with its accent; contract verbs contract at the stem's last vowel. */
function make(stem: L[], ending: string, acc: Acc, o: { contract?: boolean; min?: number; spurious?: boolean } = {}): Made {
  // A contracted -ε(ν) has no movable ν (ἐτίμαε → ἐτίμα).
  const nu = ending.endsWith("(ν)") && !(o.contract && ending === "ε(ν)");
  const e = notation(ending.replace("(ν)", ""));
  let ls = concat(stem, e);
  const fixed = hasAccent(ending);
  if (fixed) ls = concat(stripAccents(stem), e);
  else if (acc === "rec") ls = recessive(ls, o.min) as L[];
  else if (acc === "pen") ls = penult(ls) as L[];
  if (!ls) return { ls: null, nu };
  if (o.contract) ls = contractAt(ls, stem.length - 1, o.spurious) as L[];
  return { ls, nu };
}

function gVerb(item: VocabItem): ClassicalWord | string {
  const v = gVerbData(item);
  if (typeof v === "string") return v;
  // A compound: put the prefix on every stem; the accent stays at or after the prefix's last
  // syllable, and at or after the augment in augmented forms (Smyth 426).
  // Syllables before the simplex: the accent may go back to the last of them, or (augmented) not past the augment.
  const pre0 = v.prefix;
  const pn = (stem: L[]) => (pre0 ? nuclei(stem).length - nuclei(parse(stripPrefix(render(stem), pre0, v.initials) ?? render(stem))).length : 0);
  const minFor = (stem: L[], augmented: boolean) => (pre0 ? Math.max(0, augmented ? pn(stem) : pn(stem) - 1) : 0);
  if (v.prefix) {
    const pre = v.prefix;
    const at = (ls: L[]) => attach(pre, ls);
    v.pres = at(v.pres);
    if (v.impf) v.impf = v.impf.map(at);
    if (v.fut) v.fut.ls = at(v.fut.ls);
    if (v.aor) (v.aor.ls = at(v.aor.ls)), (v.aor.aug = at(v.aor.aug)), v.aor.augAlts && (v.aor.augAlts = v.aor.augAlts.map(at));
    if (v.aorPass) (v.aorPass.ls = at(v.aorPass.ls)), (v.aorPass.aug = at(v.aorPass.aug));
    if (v.perfAct) (v.perfAct.ls = at(v.perfAct.ls)), v.perfAct.alts && (v.perfAct.alts = v.perfAct.alts.map(at));
    if (v.perfMp) v.perfMp.ls = at(v.perfMp.ls);
  }
  const w: ClassicalWord = { kind: "verb", slots: GRC_VERB_SLOTS, optional: new Set(), cells: new Map(), missing: new Map() };
  const why = (stem: string) => `the accent of some ${stem} forms depends on the length of the ${stem} stem's vowel (α, ι or υ): give forms.long or forms.short "${stem}"`;
  const put = (slot: string, m: Made | Made[], rule: string, stemName: string) => {
    const ms = Array.isArray(m) ? m : [m];
    if (ms.some((x) => !x.ls)) return void w.missing.set(slot, why(stemName));
    const forms: string[] = [];
    const extra: string[] = [];
    for (const x of ms) {
      const r = render(x.ls!);
      if (x.nu) forms.push(`${r}(ν)`), extra.push(r, `${r}ν`);
      else forms.push(r);
    }
    w.cells.set(slot, { forms: [...new Set(forms)], ...(extra.length ? { extra } : {}), rule });
  };
  const alts = (cellEnd: string) => cellEnd.split("/");
  const absent = (prefix: string) => w.slots.filter((s) => s.startsWith(prefix)).forEach((s) => w.optional.add(s));
  /** One stem, or several (alternative augments or reduplications: ἑάλων/ἥλων), the usual first. */
  const stemList = (s: L[] | L[][]): L[][] => (s.length && Array.isArray(s[0]) ? (s as L[][]) : [s as L[]]);
  const row = (form: string, stem: L[] | L[][], ends: string[], persons: readonly string[], rule: string, stemName: string, o: { contract?: boolean; acc?: Acc; min?: number } = {}) =>
    persons.forEach((p, i) => put(`${form}.${p}`, stemList(stem).flatMap((st) => alts(ends[i]).map((e) => make(st, e, o.acc ?? "rec", { min: minFor(st, /^(impf|plpf|perf|futp)|^aor-(act|mid|pass)-ind/.test(form)), ...o }))), rule, stemName));
  const ptc = (form: string, stems: L[] | L[][], ends: string[], rule: string, stemName: string, o: { contract?: boolean } = {}) => {
    const per: Made[][] = GENDERS.map(() => []);
    for (const stem of stemList(stems)) {
      // The masculine is recessive (or fixed); the feminine and neuter keep its syllable (Smyth 425).
      let target = 0;
      if (!hasAccent(ends[0])) {
        const m = recessive(concat(stem, notation(ends[0])));
        if (!m) return GENDERS.forEach((g) => w.missing.set(`${form}.${g}`, why(stemName)));
        target = accentOf(m)!.pos;
      }
      GENDERS.forEach((_, i) => {
        let ls: L[] | null = hasAccent(ends[i]) ? concat(stripAccents(stem), notation(ends[i])) : persistent(concat(stem, notation(ends[i])), target);
        if (ls && o.contract) ls = contractAt(ls, stem.length - 1);
        per[i].push({ ls, nu: false });
      });
    }
    GENDERS.forEach((g, i) => put(`${form}.${g}`, per[i], rule, stemName));
  };
  const c = !!v.contract;
  const cname = v.contract ? `-${v.contract}ω contract verb` : "";
  // --- Present system.
  const P = v.pres;
  const voices: ("act" | "mp")[] = v.deponent ? ["mp"] : ["act", "mp"];
  if (v.deponent) absent("pres-act"), absent("impf-act");
  for (const vo of voices) {
    const t = T[vo];
    const what = `${c ? cname + ": " : "Thematic verb: "}present stem ${render(P)}- + ${vo === "act" ? "active" : "middle/passive"} endings${c ? ", then contraction (the accent follows the contracted syllable)" : ", recessive accent"}`;
    const ind = vo === "mp" && EI_ONLY.includes(v.term) ? t.ind.map((e, i) => (i === 1 ? "ει" : e)) : t.ind;
    row(`pres-${vo}-ind`, P, ind, PERSONS, what, "present", { contract: c });
    row(`pres-${vo}-subj`, P, t.subj, PERSONS, what, "present", { contract: c });
    row(`pres-${vo}-opt`, P, vo === "act" && c ? T.contractOpt : t.opt, PERSONS, `${what}${vo === "act" && c ? "; Attic -οίην in the singular" : "; final -οι counts as long in the optative"}`, "present", { contract: c });
    row(`pres-${vo}-imp`, P, t.imp, IMP_GRC, what, "present", { contract: c });
    put(`pres-${vo}-inf`, make(P, t.inf, "rec", { contract: c, spurious: vo === "act" }), `${what}${c && vo === "act" ? " (-ειν is a spurious diphthong: -άειν → -ᾶν, -όειν → -οῦν)" : ""}`, "present");
    ptc(`pres-${vo}-ptc`, P, t.ptc, `${what}; participles keep the accent of the masculine`, "present", { contract: c });
    if (v.impf) {
      const ends = vo === "act" ? T.impfAct : T.impfMp;
      const augRule = `Imperfect: augment + present stem (${v.impf.map((a) => render(a)).join(" or ")}-) + secondary endings${c ? ", contracted" : ""}`;
      PERSONS.forEach((p, i) => put(`impf-${vo}-ind.${p}`, v.impf!.flatMap((a) => alts(ends[i]).map((e) => make(a, e, "rec", { contract: c, min: minFor(a, true) }))), augRule, "present"));
    } else for (const s of w.slots.filter((x) => x.startsWith(`impf-${vo}`))) w.missing.set(s, v.impfWhy!);
  }
  // --- Future.
  if (v.fut) {
    const F = v.fut.ls;
    const fc = v.fut.contract;
    const fv: ("act" | "mid")[] = v.fut.middle ? ["mid"] : ["act", "mid"];
    if (v.fut.middle) absent("fut-act");
    for (const vo of fv) {
      const t = T[vo === "act" ? "act" : "mp"];
      const what = `Future: ${render(F)}- (from the second principal part) + ${vo === "act" ? "active" : "middle"} endings${fc ? ", contracted like -έω" : ""}`;
      row(`fut-${vo}-ind`, F, t.ind, PERSONS, what, "future", { contract: fc });
      row(`fut-${vo}-opt`, F, fc && vo === "act" ? T.contractOpt : t.opt, PERSONS, what, "future", { contract: fc });
      put(`fut-${vo}-inf`, make(F, t.inf, "rec", { contract: fc, spurious: vo === "act" }), what, "future");
      ptc(`fut-${vo}-ptc`, F, t.ptc, `${what}; participles keep the accent of the masculine`, "future", { contract: fc });
    }
  } else if (v.dash.has(2)) absent("fut-act"), absent("fut-mid");
  // --- Aorist active and middle.
  if (v.aor?.root) {
    // Root aorist (Smyth 682–687): the endings go straight onto the root. Its long vowel (βη-,
    // δρᾱ-, γνω-, δῡ-) is in the indicative, imperative and infinitive; the short one (βα-, γνο-)
    // in the optative, the participle and the 3rd plural imperative. The subjunctive contracts
    // (βῶ, γνῶ; δύω, φύω are thematic). υ-roots have no Attic optative. No middle.
    const r = v.aor.root;
    const A = v.aor.ls;
    const C = A.slice(0, -1);
    const AGs = [v.aor.aug, ...(v.aor.augAlts ?? [])];
    absent("aor-mid");
    const what = `Root aorist: ${render(A)}-, no σ and no thematic vowel`;
    row("aor-act-ind", AGs, ["ν", "ς", "", "μεν", "τε", "σαν"], PERSONS, `${what}; augmented ${AGs.map((a) => render(a)).join(" or ")}- + -ν, -ς, –, -μεν, -τε, -σαν`, "aorist");
    const SUBJ: Record<string, string> = { η: "ῶ ῇς ῇ ῶμεν ῆτε ῶσι(ν)", α: "ῶ ᾷς ᾷ ῶμεν ᾶτε ῶσι(ν)", ω: "ῶ ῷς ῷ ῶμεν ῶτε ῶσι(ν)" };
    if (r === "υ") row("aor-act-subj", A, T.act.subj, PERSONS, `${what} + subjunctive endings`, "aorist");
    else row("aor-act-subj", C, SIX(SUBJ[r]), PERSONS, `${what}: the root vowel contracts with the subjunctive endings (${render(C)}ῶ, ${render(C)}${SIX(SUBJ[r])[1]})`, "aorist");
    // βιόω: βιῴην (Smyth 687), not *βιοίην.
    const OPT = r === "ω" ? (v.term === "βιόω" ? "ῴην ῴης ῴη ῷμεν/ῴημεν ῷτε/ῴητε ῷεν/ῴησαν" : "οίην οίης οίη οῖμεν/οίημεν οῖτε/οίητε οῖεν/οίησαν") : "αίην αίης αίη αῖμεν/αίημεν αῖτε/αίητε αῖεν/αίησαν";
    if (r === "υ") absent("aor-act-opt");
    else row("aor-act-opt", C, SIX(OPT), PERSONS, `${what}: the optative has the short vowel + -ιη- (${render(C)}${SIX(OPT)[0]})`, "aorist");
    // In compounds of βαίνω the 2nd singular is also -βα (κατάβα: Smyth 687).
    const IMP: Record<RootVowel, string[]> = { η: [v.prefix ? "ηθι/α" : "ηθι", "ητω", "ητε", "άντων"], α: ["α:θι", "α:τω", "α:τε", "άντων"], ω: ["ωθι", "ωτω", "ωτε", "όντων"], υ: ["υ:θι", "υ:τω", "υ:τε", "υ:ντων"] };
    // A longer root (ἁλω-, βιω-) has no imperative in Attic prose: the writer gives it or drops it.
    const simplexA = v.prefix ? parse(stripPrefix(render(A), v.prefix, v.initials) ?? render(A)) : A;
    if (nuclei(simplexA).length > 1) IMP_GRC.forEach((p) => w.missing.set(`aor-act-imp.${p}`, `the root aorist ${render(A)}- has no regular imperative in Attic prose: give forms.aor-act-imp, or leave it out with noForms`));
    else row("aor-act-imp", C, IMP[r], IMP_GRC, `${what}: 2nd singular -θι; the 3rd plural has the short vowel`, "aorist");
    put("aor-act-inf", make(A, "ναι", "pen"), `${what}: the infinitive -ναι is accented on the penult`, "aorist");
    const PTC: Record<RootVowel, string[]> = { η: ["άς", "ᾶσα", "άν"], α: ["άς", "ᾶσα", "άν"], ω: ["ούς", "οῦσα", "όν"], υ: ["ύς", "ῦσα", "ύν"] };
    ptc("aor-act-ptc", C, PTC[r], `${what}: the participle is oxytone, with the short vowel (${PTC[r].join(", ")})`, "aorist");
  } else if (v.aor) {
    const A = v.aor.ls;
    const AG = v.aor.aug;
    const two = v.aor.second;
    const name = two ? "Second aorist" : "First aorist";
    const avs: ("act" | "mid")[] = v.aor.middle ? ["mid"] : v.deponent ? ["mid"] : ["act", "mid"];
    if (v.aor.middle || v.deponent) absent("aor-act");
    const AGs = [AG, ...(v.aor.augAlts ?? [])];
    // ἔσχον (ἔχω and its compounds, ὑπεσχόμην): the active optative σχοίην and imperative σχές are
    // irregular; in compounds the middle imperative is recessive (παράσχου, ὑπόσχου).
    const sch = two && bare(v.prefix ? stripPrefix(render(A), v.prefix, v.initials) ?? render(A) : A) === "σχ";
    for (const vo of avs) {
      const what = `${name} ${vo === "act" ? "active" : "middle"}: ${render(A)}-`;
      if (two) {
        const t = T[vo === "act" ? "act" : "mp"];
        row(`aor-${vo}-ind`, AGs, vo === "act" ? T.impfAct : T.impfMp, PERSONS, `${what}, augmented ${AGs.map((a) => render(a)).join(" or ")}-, with the imperfect's endings`, "aorist");
        row(`aor-${vo}-subj`, A, t.subj, PERSONS, `${what} + subjunctive endings`, "aorist");
        const schWhy = `ἔσχον has the optative σχοίην and the imperative σχές (παράσχοιμι, παράσχες in compounds): give forms.aor-act-opt and aor-act-imp, or noForms`;
        if (sch && vo === "act") [...PERSONS.map((p) => `aor-act-opt.${p}`), ...IMP_GRC.map((p) => `aor-act-imp.${p}`)].forEach((x) => w.missing.set(x, schWhy));
        else {
          row(`aor-${vo}-opt`, A, t.opt, PERSONS, `${what} + optative endings`, "aorist");
          const midRec = sch && !!v.prefix;
          const imp = vo === "act" ? [OXYTONE_IMP[v.term] && !v.prefix ? "έ" : "ε", "ετω", "ετε", "οντων"] : [midRec ? "ου" : "οῦ", "εσθω", "εσθε", "εσθων"];
          row(`aor-${vo}-imp`, A, imp, IMP_GRC, `${what} + imperative endings${vo === "mid" ? (midRec ? " (compounds of σχοῦ are recessive: ὑπόσχου)" : " (2nd singular -οῦ)") : OXYTONE_IMP[v.term] && !v.prefix ? " (this verb's 2nd singular is oxytone)" : ""}`, "aorist");
        }
        put(`aor-${vo}-inf`, make(A, vo === "act" ? "εῖν" : "έσθαι", "fixed"), `${what}: the second aorist infinitive is accented ${vo === "act" ? "-εῖν" : "-έσθαι"}`, "aorist");
        ptc(`aor-${vo}-ptc`, A, vo === "act" ? ["ών", "οῦσα", "όν"] : T.mp.ptc, `${what}${vo === "act" ? ": the participle is oxytone (-ών, -οῦσα, -όν)" : ""}`, "aorist");
      } else {
        const t = vo === "act" ? T.aor1 : T.aor1Mid;
        row(`aor-${vo}-ind`, AGs, t.ind, PERSONS, `${what}, augmented ${AGs.map((a) => render(a)).join(" or ")}-`, "aorist");
        row(`aor-${vo}-subj`, A, vo === "act" ? T.act.subj : T.mp.subj, PERSONS, `${what} + subjunctive endings`, "aorist");
        row(`aor-${vo}-opt`, A, t.opt, PERSONS, `${what} + optative endings (final -αι counts as long in the optative)`, "aorist");
        row(`aor-${vo}-imp`, A, t.imp, IMP_GRC, `${what} + imperative endings${vo === "mid" ? " (2nd singular -αι, short for the accent)" : ""}`, "aorist");
        put(`aor-${vo}-inf`, vo === "act" ? make(A, "αι", "pen") : make(A, T.aor1Mid.inf, "rec"), vo === "act" ? `${what}: the infinitive -αι is accented on the penult` : `${what} + -ασθαι`, "aorist");
        ptc(`aor-${vo}-ptc`, A, t.ptc, `${what}; participles keep the accent of the masculine`, "aorist");
      }
    }
  } else if (v.aorWhy) {
    for (const vo of ["act", "mid"] as const) {
      if (v.aorWhyVoices?.includes(vo)) for (const s of w.slots.filter((x) => x.startsWith(`aor-${vo}-`))) w.missing.set(s, v.aorWhy);
      else absent(`aor-${vo}-`);
    }
  }
  else if (v.dash.has(3)) absent("aor-act"), absent("aor-mid");
  // --- Perfect and pluperfect active.
  // A deponent's perfect in -α is active in form (γέγονα, ἑάλωκα).
  if (v.perfAct) {
    const K = v.perfAct.ls;
    const Ks = [K, ...(v.perfAct.alts ?? [])];
    const what = `Perfect active: the reduplicated stem ${Ks.map((k) => render(k)).join(" or ")}- (fourth principal part)`;
    row("perf-act-ind", Ks, T.perfAct.ind, PERSONS, what, "perfect");
    put("perf-act-inf", Ks.map((k) => make(k, T.perfAct.inf, "fixed")), `${what}: the infinitive is accented -έναι`, "perfect");
    ptc("perf-act-ptc", Ks, T.perfAct.ptc, `${what}: the participle is oxytone (-ώς, -υῖα, -ός)`, "perfect");
    const augs = Ks.map((k) => plpfStem(k, v.prefix, v.initials));
    row("plpf-act-ind", augs, T.plpfAct, PERSONS, `Pluperfect active: ${isVowel(K[0]) ? "" : "augment + "}the perfect stem ${augs.map((a) => render(a)).join(" or ")}-`, "perfect");
  } else if (v.dash.has(4) || v.deponent) absent("perf-act"), absent("plpf-act");
  // --- Perfect and pluperfect middle/passive.
  if (v.perfMp) {
    const M = v.perfMp.ls;
    const what = `Perfect middle/passive: ${render(M)}- (fifth principal part) + endings without a thematic vowel`;
    row("perf-mp-ind", M, T.perfMp.ind, PERSONS, what, "perfect");
    put("perf-mp-inf", make(M, T.perfMp.inf, "pen"), `${what}: the infinitive -σθαι is accented on the penult`, "perfect");
    ptc("perf-mp-ptc", M, T.perfMp.ptc, `${what}: the participle is accented -μένος`, "perfect");
    const aug = plpfStem(M, v.prefix, v.initials);
    row("plpf-mp-ind", aug, T.plpfMp, PERSONS, `Pluperfect middle/passive: ${isVowel(M[0]) ? "" : "augment + "}${render(aug)}-`, "perfect");
  } else if (v.perfMpWhy) for (const s of w.slots.filter((x) => /^(perf|plpf)-mp/.test(x))) w.missing.set(s, v.perfMpWhy);
  else if (v.dash.has(5)) absent("perf-mp"), absent("plpf-mp");
  // --- Aorist and future passive.
  if (v.aorPass) {
    const Q = v.aorPass.ls;
    const name = v.aorPass.second ? "Second aorist passive" : "Aorist passive";
    const what = `${name}: ${render(Q)}- (sixth principal part)`;
    row("aor-pass-ind", v.aorPass.aug, T.pass.ind, PERSONS, `${what}, augmented ${render(v.aorPass.aug)}-`, "aorist");
    row("aor-pass-subj", Q, T.pass.subj, PERSONS, `${what}: the subjunctive is contracted (-ῶ, -ῇς…)`, "aorist");
    row("aor-pass-opt", Q, T.pass.opt, PERSONS, `${what}: optative -είην…`, "aorist");
    const imp = [v.aorPass.second ? "ηθι" : "ητι", ...T.pass.imp.slice(1)];
    row("aor-pass-imp", Q, imp, IMP_GRC, `${what}${v.aorPass.second ? "" : ": 2nd singular -ητι (θ…θ → θ…τ)"}`, "aorist");
    put("aor-pass-inf", make(Q, T.pass.inf, "fixed"), `${what}: the infinitive is accented -ῆναι`, "aorist");
    ptc("aor-pass-ptc", Q, T.pass.ptc, `${what}: the participle is oxytone (-είς, -εῖσα, -έν)`, "aorist");
    // Future passive: aorist passive stem + -ησ- + middle endings; deponents whose future is middle have none.
    if (v.deponent && v.fut?.middle) absent("fut-pass");
    else {
      const FP = concat(Q, notation("ησ"));
      const wf = `Future passive: the aorist passive stem ${render(Q)}- + -ησ- + middle endings`;
      row("fut-pass-ind", FP, T.mp.ind, PERSONS, wf, "aorist");
      row("fut-pass-opt", FP, T.mp.opt, PERSONS, wf, "aorist");
      put("fut-pass-inf", make(FP, T.mp.inf, "rec"), wf, "aorist");
      ptc("fut-pass-ptc", FP, T.mp.ptc, wf, "aorist");
    }
  } else if (v.aorPassWhy) for (const s of w.slots.filter((x) => /^(aor|fut)-pass/.test(x))) w.missing.set(s, v.aorPassWhy);
  else if (v.dash.has(6)) absent("aor-pass"), absent("fut-pass");
  if (v.unaugWhy)
    for (const s of w.slots.filter((x) => /^aor-(act|mid|pass)-(subj|opt|imp|inf|ptc)|^fut-pass/.test(x)))
      if (w.cells.has(s)) w.cells.delete(s), w.missing.set(s, v.unaugWhy);
  return w;
}

/** Built-in irregular verbs (Smyth 768). Slots they don't give don't exist. */
const GRC_IRREGULAR: Record<string, { forms: Record<string, string>; note: string }> = {
  εἰμί: {
    forms: {
      "pres-act-ind": "εἰμί, εἶ, ἐστί(ν), ἐσμέν, ἐστέ, εἰσί(ν)",
      "pres-act-subj": "ὦ, ᾖς, ᾖ, ὦμεν, ἦτε, ὦσι(ν)",
      "pres-act-opt": "εἴην, εἴης, εἴη, εἶμεν/εἴημεν, εἶτε/εἴητε, εἶεν/εἴησαν",
      "pres-act-imp": "ἴσθι, ἔστω, ἔστε, ἔστων/ὄντων",
      "pres-act-inf": "εἶναι",
      "pres-act-ptc": "ὤν, οὖσα, ὄν",
      "impf-act-ind": "ἦ/ἦν, ἦσθα, ἦν, ἦμεν, ἦτε, ἦσαν",
      "fut-mid-ind": "ἔσομαι, ἔσει/ἔσῃ, ἔσται, ἐσόμεθα, ἔσεσθε, ἔσονται",
      "fut-mid-opt": "ἐσοίμην, ἔσοιο, ἔσοιτο, ἐσοίμεθα, ἔσοισθε, ἔσοιντο",
      "fut-mid-inf": "ἔσεσθαι",
      "fut-mid-ptc": "ἐσόμενος, ἐσομένη, ἐσόμενον",
    },
    note: "εἰμί is irregular (Smyth 768); the present indicative is enclitic except εἶ",
  },
};

/** The pluperfect stem: ἐ- before a consonant-reduplicated perfect, after the prefix of a compound. */
function plpfStem(perf: L[], prefix?: string, initials?: string[]): L[] {
  if (!prefix) return isVowel(perf[0]) ? perf : [{ b: "ε", m: new Set([SMOOTH]) }, ...copy(perf)];
  const simplex = parse(stripPrefix(render(perf), prefix, initials) ?? render(perf));
  return attach(prefix, isVowel(simplex[0]) ? simplex : [{ b: "ε", m: new Set([SMOOTH]) }, ...simplex]);
}

// ---------------------------------------------------------------------------------------------
// The article and pronouns: tables.

const ARTICLE_TABLE: Record<string, string> = {
  sg: "ὁ, ἡ, τό, τοῦ, τῆς, τοῦ, τῷ, τῇ, τῷ, τόν, τήν, τό, —, —, —",
  pl: "οἱ, αἱ, τά, τῶν, τῶν, τῶν, τοῖς, ταῖς, τοῖς, τούς, τάς, τά, —, —, —",
};

function gPron(item: VocabItem): ClassicalWord | string {
  const term = nfc(item.term);
  const f: Record<string, string | undefined> = term === "ὁ" && !item.forms ? ARTICLE_TABLE : (item.forms ?? {});
  if (!Object.keys(f).length) return `pronouns come from their table: give forms ("sg": "ἐγώ, ἐμοῦ/μου, ἐμοί/μοι, ἐμέ/με, —", "pl": …; see docs/COURSE_FORMAT.md)`;
  const gendered = Object.keys(f).some((k) => k.split(".").length === 3) || ["sg", "pl"].some((k) => typeof f[k] === "string" && [12, 15].includes(f[k]!.split(",").length)) || (typeof f["sg.nom"] === "string" && f["sg.nom"]!.split(",").length === 3);
  const slots = gendered ? adjSlots(GRC_CASES) : nounSlots(GRC_CASES, false);
  return { kind: "pron", slots, optional: new Set(slots.filter((s) => s.split(".")[1] === "voc")), cells: new Map(), missing: new Map(slots.map((s) => [s, `pronouns come from their table: give forms.${s.split(".")[0]}`])) };
}

// ---------------------------------------------------------------------------------------------
// Entry points

const cache = new WeakMap<VocabItem, ClassicalWord | string>();

/** A Greek word's forms, or why it can't be inflected. */
export function grcWord(item: VocabItem): ClassicalWord | string {
  const hit = cache.get(item);
  if (hit) return hit;
  const cls = item.conj ?? "";
  let w: ClassicalWord | string;
  if (GRC_NOUN_CLASSES.includes(cls)) {
    w = gNoun(item);
    // A noun the rules can't make (masculine σ-stems like Σωκράτης, ἰχθύς, βοῦς…) can still be
    // drilled from a full table: every slot the table doesn't give stays missing, with the reason.
    if (typeof w === "string" && item.forms && Object.keys(item.forms).some((k) => !["long", "short", "prefix"].includes(k))) {
      const why = w;
      const ww: ClassicalWord = { kind: "noun", slots: nounSlots(GRC_CASES, false), optional: new Set(), cells: new Map(), missing: new Map() };
      for (const sl of ww.slots) ww.missing.set(sl, why);
      w = ww;
    }
  }
  else if (GRC_ADJ_CLASSES.includes(cls)) {
    w = gAdj(item);
    if (typeof w === "string" && item.forms && Object.keys(item.forms).some((k) => !["long", "short", "prefix"].includes(k))) {
      const why = w;
      const ww: ClassicalWord = { kind: "adj", slots: adjSlots(GRC_CASES), optional: new Set(), cells: new Map(), missing: new Map() };
      for (const sl of ww.slots) ww.missing.set(sl, why);
      w = ww;
    }
  }
  else if (cls === "omega" || cls === "contract") w = gVerb(item);
  else if (cls === "irr" && GRC_IRREGULAR[nfc(item.term)]) {
    const b = GRC_IRREGULAR[nfc(item.term)];
    const ww: ClassicalWord = { kind: "verb", slots: GRC_VERB_SLOTS, optional: new Set(GRC_VERB_SLOTS), cells: new Map(), missing: new Map() };
    applyTable(ww, b.forms, item.term);
    for (const c of ww.cells.values()) c.rule = b.note;
    w = ww;
  } else if (cls === "irr") {
    if (!item.forms || !Object.keys(item.forms).length) w = `irregular verbs come from their table: give forms ("pres-act-ind": "δίδωμι, δίδως, δίδωσι(ν), δίδομεν, δίδοτε, διδόᾱσι(ν)", …)`;
    else {
      const ww: ClassicalWord = { kind: "verb", slots: GRC_VERB_SLOTS, optional: new Set(), cells: new Map(), missing: new Map() };
      for (const s of GRC_VERB_SLOTS) ww.missing.set(s, `irregular verbs come from their table: give forms.${s.split(".")[0]}`);
      w = ww;
    }
  } else if (cls === "pron") w = gPron(item);
  else w = `"${cls}" isn't a Greek class (${[...GRC_NOUN_CLASSES, ...GRC_ADJ_CLASSES, "pron", ...GRC_VERB_CLASSES].join(", ")})`;
  if (typeof w !== "string") {
    const table = cls === "pron" && nfc(item.term) === "ὁ" && !item.forms ? ARTICLE_TABLE : item.forms;
    if (table) {
      const problems = applyTable(w, table, item.term);
      if (problems.length) w = problems[0];
    }
  }
  if (typeof w !== "string") for (const c of w.cells.values()) c.forms = c.forms.map(nfc);
  cache.set(item, w);
  return w;
}

/** Warnings for a Greek word to look at again (not errors). */
export function grcWordWarnings(item: VocabItem): string[] {
  const out: string[] = [];
  const term = nfc(item.term);
  const cls = item.conj ?? "";
  // A compound's aorist keeps the prefix's letters in front (ἀπ-έλυσα); an augment at the start
  // (ἀπατάω, ἠπάτησα; παιδεύω, ἐπαίδευσα) shows the verb isn't one. forms.prefix "—" says so too.
  const letters = (x: string) => bare(x).normalize("NFD").replace(/\p{M}/gu, "");
  const augmentedParts = dictParts(item).filter((p, i) => (i === 2 || i === 5) && !isDash(p));
  const augmentFirst = augmentedParts.some((p) => letters(p).slice(0, 2) !== letters(term).slice(0, 2));
  if ((cls === "omega" || cls === "contract") && !item.forms?.prefix && !augmentFirst && COMPOUND_LOOK.test(bare(term)))
    out.push(`"${term}" may be a compound: the augment goes after the prefix (ἀπέλυον). Give forms.prefix (the augmented forms are refused or wrong without it), or "prefix": "—" if it isn't one`);
  if (cls === "decl1" && term === "δεσπότης" && !item.forms?.["sg.voc"] && !item.forms?.sg) out.push(`δεσπότης has the vocative δέσποτα: give forms "sg.voc"`);
  if (cls === "decl2" && term === "ἀδελφός" && !item.forms?.["sg.voc"] && !item.forms?.sg) out.push(`ἀδελφός has the vocative ἄδελφε: give forms "sg.voc"`);
  // πατήρ, μήτηρ, θυγάτηρ, ἀνήρ, γυνή and ναῦς are built in (GRC_NOUN_TABLES).
  if (cls === "decl3" && ["κύων", "βοῦς", "Ζεύς"].includes(term) && !item.forms) out.push(`${term} is irregular: give its table`);
  return out;
}
