"use client";

// حالة اللعبة محفوظة داخل المتصفح فقط، حتى لا تضيع إذا أُعيد تحميل الصفحة:
// النقاط، والأسئلة المستعملة، ودور أي فريق، وملفات الفرق، وطريقة اللعب،
// وأسئلة الجولة الحالية، وسجل الأسئلة التي لُعبت من قبل حتى لا تتكرر.
import { useSyncExternalStore } from "react";
import { categories, POINTS, type Category, type Question } from "@/data/questions";

const KEY = "askme-game-v1";

export type Team = 0 | 1;
export type GameMode = "choices" | "open";

export type TeamProfile = {
  name: string;
  avatar: string;
  players: string[];
};

export type GameState = {
  scores: [number, number];
  used: string[];
  turn: Team;
  mode: GameMode;
  teams: [TeamProfile, TeamProfile];
  // أسئلة هذه الجولة: لكل خانة (فئة + نقاط) نص السؤال المختار لها
  round: Record<string, string>;
  // الأسئلة التي لُعبت في الجولات السابقة (لا تُختار مرة أخرى حتى تنفد البدائل)
  seen: string[];
};

export const AVATARS = ["🚗", "🏎️", "🚙", "🛻", "🚚", "🏍️", "🚜", "🚒", "🚓", "🚑", "🚌", "✈️"];

const DEFAULT_TEAMS: [TeamProfile, TeamProfile] = [
  { name: "الفريق الأول", avatar: "🏎️", players: [] },
  { name: "الفريق الثاني", avatar: "🚙", players: [] },
];

// ===== بنك الأسئلة وتدويرها =====

// كل الأسئلة المكتوبة لخانة واحدة (مثلًا: فئة الشاحنات، 300 نقطة)
function slotQuestions(c: Category, points: number) {
  return c.questions.filter((q) => q.points === points);
}

// مفتاح ثابت لكل سؤال، يُحفظ في سجل الأسئلة التي لُعبت
function seenKey(c: Category, q: Question) {
  return `${c.id}|${q.question}`;
}

// الجولة الأولى: أول سؤال مكتوب في كل خانة
function defaultRound(): Record<string, string> {
  const round: Record<string, string> = {};
  for (const c of categories)
    for (const p of POINTS) {
      const first = slotQuestions(c, p)[0];
      if (first) round[questionId(c.id, p)] = first.question;
    }
  return round;
}

// يختار لكل خانة سؤالًا لم يُلعب من قبل. إذا لُعبت كل أسئلة الخانة،
// يُمسح سجلها ويبدأ التدوير من جديد (مع تجنّب سؤال الجولة السابقة إن أمكن).
function pickRound(seen: string[], previous: Record<string, string>) {
  let nextSeen = [...seen];
  const round: Record<string, string> = {};
  for (const c of categories)
    for (const p of POINTS) {
      const all = slotQuestions(c, p);
      if (all.length === 0) continue;
      let fresh = all.filter((q) => !nextSeen.includes(seenKey(c, q)));
      if (fresh.length === 0) {
        const keys = all.map((q) => seenKey(c, q));
        nextSeen = nextSeen.filter((k) => !keys.includes(k));
        const notLast = all.filter((q) => q.question !== previous[questionId(c.id, p)]);
        fresh = notLast.length > 0 ? notLast : all;
      }
      round[questionId(c.id, p)] = fresh[Math.floor(Math.random() * fresh.length)].question;
    }
  return { round, seen: nextSeen };
}

// سؤال هذه الجولة في خانة معيّنة
export function roundQuestion(game: GameState, c: Category, points: number): Question | undefined {
  const all = slotQuestions(c, points);
  const text = game.round[questionId(c.id, points)];
  return all.find((q) => q.question === text) ?? all[0];
}

const EMPTY: GameState = {
  scores: [0, 0],
  used: [],
  turn: 0,
  mode: "choices",
  teams: DEFAULT_TEAMS,
  round: defaultRound(),
  seen: [],
};

let state: GameState | null = null;
const listeners = new Set<() => void>();

// يقرأ الحالة المحفوظة ويكمل أي جزء ناقص بالقيم الافتراضية
function load(): GameState {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Partial<GameState>) : {};
    state = {
      scores: Array.isArray(p.scores) && p.scores.length === 2 ? p.scores : EMPTY.scores,
      used: Array.isArray(p.used) ? p.used : [],
      turn: p.turn === 1 ? 1 : 0,
      mode: p.mode === "open" ? "open" : "choices",
      teams:
        Array.isArray(p.teams) && p.teams.length === 2
          ? [{ ...DEFAULT_TEAMS[0], ...p.teams[0] }, { ...DEFAULT_TEAMS[1], ...p.teams[1] }]
          : DEFAULT_TEAMS,
      round: p.round && typeof p.round === "object" ? { ...defaultRound(), ...p.round } : defaultRound(),
      seen: Array.isArray(p.seen) ? p.seen : [],
    };
  } catch {
    state = EMPTY;
  }
  return state;
}

function save(next: GameState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // إذا منع المتصفح الحفظ، تستمر اللعبة بدون حفظ
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function questionId(categoryId: string, points: number) {
  return `${categoryId}-${points}`;
}

export function useGame() {
  const game = useSyncExternalStore(subscribe, load, () => EMPTY);

  // يسجّل السؤال كمستعمل، ويضيف النقاط للفائز (أو لا أحد)، وينقل الدور للفريق الآخر
  function finishQuestion(id: string, points: number, winner: Team | null) {
    const current = load();
    if (current.used.includes(id)) return;
    const scores: [number, number] = [...current.scores];
    if (winner !== null) scores[winner] += points;
    save({
      ...current,
      scores,
      used: [...current.used, id],
      turn: current.turn === 0 ? 1 : 0,
    });
  }

  // لعبة جديدة: تصفير النقاط، وتسجيل أسئلة الجولة المنتهية كأسئلة لُعبت،
  // ثم اختيار أسئلة جديدة لم تظهر من قبل. ملفات الفرق وطريقة اللعب تبقى.
  function newGame() {
    const current = load();
    const played = new Set(current.seen);
    for (const c of categories)
      for (const p of POINTS) {
        if (!current.used.includes(questionId(c.id, p))) continue;
        const q = roundQuestion(current, c, p);
        if (q) played.add(seenKey(c, q));
      }
    const { round, seen } = pickRound([...played], current.round);
    save({ ...current, scores: [0, 0], used: [], turn: 0, round, seen });
  }

  function saveSettings(teams: [TeamProfile, TeamProfile], mode: GameMode) {
    save({ ...load(), teams, mode });
  }

  return { game, finishQuestion, newGame, saveSettings };
}
