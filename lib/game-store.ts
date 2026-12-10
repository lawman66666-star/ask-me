"use client";

// حالة اللعبة (النقاط والأسئلة المستعملة) محفوظة داخل المتصفح،
// حتى لا تضيع إذا أُعيد تحميل الصفحة.
import { useSyncExternalStore } from "react";

const KEY = "askme-game-v1";

export type Team = 0 | 1;

export type GameState = {
  scores: [number, number];
  used: string[];
};

const EMPTY: GameState = { scores: [0, 0], used: [] };

let state: GameState | null = null;
const listeners = new Set<() => void>();

function load(): GameState {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as GameState) : null;
    state =
      parsed && Array.isArray(parsed.scores) && Array.isArray(parsed.used)
        ? parsed
        : EMPTY;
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

  // يسجّل السؤال كمستعمل، ويضيف النقاط للفريق الفائز (أو لا أحد)
  function finishQuestion(id: string, points: number, winner: Team | null) {
    const current = load();
    if (current.used.includes(id)) return;
    const scores: [number, number] = [...current.scores];
    if (winner !== null) scores[winner] += points;
    save({ scores, used: [...current.used, id] });
  }

  function newGame() {
    save(EMPTY);
  }

  return { game, finishQuestion, newGame };
}
