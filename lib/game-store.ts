"use client";

// حالة اللعبة محفوظة داخل المتصفح فقط، حتى لا تضيع إذا أُعيد تحميل الصفحة:
// النقاط، والأسئلة المستعملة، ودور أي فريق، وملفات الفرق، وطريقة اللعب.
import { useSyncExternalStore } from "react";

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
};

export const AVATARS = ["🚗", "🏎️", "🚙", "🛻", "🚚", "🏍️", "🚜", "🚒", "🚓", "🚑", "🚌", "✈️"];

const DEFAULT_TEAMS: [TeamProfile, TeamProfile] = [
  { name: "الفريق الأول", avatar: "🏎️", players: [] },
  { name: "الفريق الثاني", avatar: "🚙", players: [] },
];

const EMPTY: GameState = {
  scores: [0, 0],
  used: [],
  turn: 0,
  mode: "choices",
  teams: DEFAULT_TEAMS,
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

  // لعبة جديدة: تصفير النقاط والأسئلة، مع الإبقاء على ملفات الفرق وطريقة اللعب
  function newGame() {
    const current = load();
    save({ ...current, scores: [0, 0], used: [], turn: 0 });
  }

  function saveSettings(teams: [TeamProfile, TeamProfile], mode: GameMode) {
    save({ ...load(), teams, mode });
  }

  return { game, finishQuestion, newGame, saveSettings };
}
