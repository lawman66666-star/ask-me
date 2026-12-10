"use client";

// حالة اللعبة محفوظة داخل المتصفح فقط، حتى لا تضيع إذا أُعيد تحميل الصفحة:
// ملفات الفرق، وطريقة اللعب، ومصدر الأسئلة، والجولة الحالية،
// وسجل الأسئلة التي ظهرت من قبل حتى لا تتكرر.
import { useSyncExternalStore } from "react";
import { categories } from "@/data/questions";
import { fetchLiveQuestions, newToken } from "@/lib/live-questions";

const KEY = "askme-game-v1";
export const ROUND_SIZE = 5; // عدد الأسئلة في كل لعبة

export type Team = 0 | 1;
export type GameMode = "choices" | "open";
export type Source = "mine" | "live" | "ai";

export type TeamProfile = {
  name: string;
  avatar: string;
  players: string[];
};

// سؤال واحد داخل الجولة، بصيغة موحّدة لأسئلتك وللأسئلة المباشرة
export type RoundQuestion = {
  key: string;
  label: string; // اسم الفئة
  icon: string;
  question: string;
  answer: string;
  options: [string, string, string, string]; // الأول هو الصحيح
  order: number[]; // ترتيب عرض الخيارات (يُخلط في كل لعبة)
  original?: { question: string; options: [string, string, string, string] }; // النص الإنجليزي
};

export type Round = {
  questions: RoundQuestion[];
  index: number; // رقم السؤال الحالي (من 0)
  // جواب كل سؤال: رقم الخيار المختار (0 = الصحيح)، أو -1 = خطأ في وضع "جواب مفتوح"
  picks: (number | null)[];
  first: Team; // الفريق الذي بدأ هذه الجولة
  source: Source; // المصدر الذي جاءت منه الأسئلة فعلًا
  notice: string | null; // رسالة للاعبين (مثلًا: لا يوجد اتصال)
};

export type GameState = {
  mode: GameMode;
  teams: [TeamProfile, TeamProfile];
  source: Source; // المصدر الذي اختاره اللاعب في صفحة البداية
  seen: string[]; // أسئلتك التي ظهرت من قبل
  liveToken: string | null; // مفتاح جلسة Open Trivia (يمنع تكرار الأسئلة المباشرة)
  aiSeen: string[]; // آخر أسئلة الذكاء الاصطناعي، تُرسل إليه حتى لا يكررها
  aiTopic: string; // الموضوع الذي كتبه اللاعب لأسئلة الذكاء الاصطناعي (فارغ = المركبات)
  nextFirst: Team; // من يبدأ اللعبة القادمة (يتبادل الفريقان البدء)
  round: Round | null; // null = صفحة البداية
};

export const AVATARS = ["🚗", "🏎️", "🚙", "🛻", "🚚", "🏍️", "🚜", "🚒", "🚓", "🚑", "🚌", "✈️"];

const DEFAULT_TEAMS: [TeamProfile, TeamProfile] = [
  { name: "الفريق الأول", avatar: "🏎️", players: [] },
  { name: "الفريق الثاني", avatar: "🚙", players: [] },
];

const EMPTY: GameState = {
  mode: "choices",
  teams: DEFAULT_TEAMS,
  source: "mine",
  seen: [],
  liveToken: null,
  aiSeen: [],
  aiTopic: "",
  nextFirst: 0,
  round: null,
};

// سبب فشل أسئلة الذكاء الاصطناعي، لشاشة الخطأ: رقم الخطأ (Status Code) ونوعه
export type AiFailure = { status: number | null; code: string };
export const AI_TOPIC_MAX = 60;

// ===== أدوات =====

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// صاحب الدور في سؤال معيّن: الفريقان يتناوبان
export function turnOf(round: Round, index = round.index): Team {
  return ((round.first + index) % 2) as Team;
}

// النقاط: نقطة لكل جواب صحيح
export function scoresOf(round: Round): [number, number] {
  const s: [number, number] = [0, 0];
  round.picks.forEach((p, i) => {
    if (p === 0) s[turnOf(round, i)] += 1;
  });
  return s;
}

// ===== اختيار الأسئلة =====

// كل أسئلتك في قائمة واحدة
const MY_QUESTIONS = categories.flatMap((c) =>
  c.questions.map((q) => ({ key: `${c.id}|${q.question}`, label: c.title, icon: c.icon, ...q }))
);
export const MY_QUESTIONS_COUNT = MY_QUESTIONS.length;

// يختار 5 أسئلة عشوائية لم تظهر من قبل. إذا نفدت، يبدأ السجل من جديد.
function pickMine(seen: string[]) {
  let fresh = MY_QUESTIONS.filter((q) => !seen.includes(q.key));
  let nextSeen = seen;
  if (fresh.length < ROUND_SIZE) {
    fresh = MY_QUESTIONS;
    nextSeen = [];
  }
  const chosen = shuffle(fresh).slice(0, ROUND_SIZE);
  return {
    questions: chosen.map<RoundQuestion>((q) => ({
      key: q.key,
      label: q.label,
      icon: q.icon,
      question: q.question,
      answer: q.answer,
      options: q.options,
      order: shuffle([0, 1, 2, 3]),
    })),
    seen: [...nextSeen, ...chosen.map((q) => q.key)],
  };
}

const LEVELS: Record<string, string> = { easy: "سهل", medium: "متوسط", hard: "صعب" };

// ===== الحفظ والقراءة =====

let state: GameState | null = null;
const listeners = new Set<() => void>();

function validRound(r: unknown): r is Round {
  const x = r as Round | null;
  return !!x && Array.isArray(x.questions) && x.questions.length > 0 && Array.isArray(x.picks);
}

// يقرأ الحالة المحفوظة ويكمل أي جزء ناقص بالقيم الافتراضية.
// الحفظ القديم (لوحة الفئات) يُقرأ أيضًا: تبقى الفرق وطريقة اللعب، وتبدأ من صفحة البداية.
function load(): GameState {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Partial<GameState>) : {};
    state = {
      mode: p.mode === "open" ? "open" : "choices",
      teams:
        Array.isArray(p.teams) && p.teams.length === 2
          ? [{ ...DEFAULT_TEAMS[0], ...p.teams[0] }, { ...DEFAULT_TEAMS[1], ...p.teams[1] }]
          : DEFAULT_TEAMS,
      source: p.source === "live" || p.source === "ai" ? p.source : "mine",
      seen: Array.isArray(p.seen) ? p.seen : [],
      liveToken: typeof p.liveToken === "string" ? p.liveToken : null,
      aiSeen: Array.isArray(p.aiSeen) ? p.aiSeen : [],
      aiTopic: typeof p.aiTopic === "string" ? p.aiTopic.slice(0, AI_TOPIC_MAX) : "",
      nextFirst: p.nextFirst === 1 ? 1 : 0,
      round: validRound(p.round) ? p.round : null,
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

export function useGame() {
  const game = useSyncExternalStore(subscribe, load, () => EMPTY);

  // يبدأ لعبة جديدة من 5 أسئلة من المصدر المختار.
  // إذا تعذّر الوصول إلى الأسئلة المباشرة، تُستعمل أسئلتك ويُخبَر اللاعبون.
  // أما أسئلة الذكاء الاصطناعي فإذا فشلت لا تبدأ اللعبة، ويرجع سبب الفشل لشاشة الخطأ.
  async function startGame(source: Source): Promise<AiFailure | null> {
    const first = load().nextFirst;
    let liveToken = load().liveToken;
    let roundSource: Source = "mine";
    let notice: string | null = null;
    let questions: RoundQuestion[] | null = null;

    if (source === "live") {
      try {
        const live = await fetchLiveQuestions(ROUND_SIZE, liveToken);
        liveToken = live.token;
        questions = live.questions.list.map((q) => ({
          key: `live|${q.original?.question ?? q.question}`,
          label: `سؤال مباشر · ${LEVELS[q.difficulty] ?? q.difficulty}`,
          icon: "🌐",
          question: q.question,
          answer: `الجواب الصحيح: ${q.options[0]}`,
          options: q.options,
          order: shuffle([0, 1, 2, 3]),
          original: q.original,
        }));
        roundSource = "live";
        if (!live.questions.translated)
          notice = "تعذّرت الترجمة الآلية الآن، لذلك تظهر الأسئلة المباشرة بالإنجليزية.";
      } catch (err) {
        console.warn("الأسئلة المباشرة غير متاحة:", err);
        notice = "تعذّر الوصول إلى الأسئلة المباشرة (تأكد من الإنترنت)، فبدأنا اللعبة بأسئلتك.";
      }
    }

    let aiSeen = load().aiSeen;
    if (source === "ai") {
      let res: Response;
      try {
        res = await fetch("/api/ai-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avoid: aiSeen, topic: load().aiTopic.trim() }),
          signal: AbortSignal.timeout(75000),
        });
      } catch (err) {
        console.warn("أسئلة الذكاء الاصطناعي غير متاحة:", err);
        const timeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
        return { status: null, code: timeout ? "timeout" : "network" };
      }
      // الرد قد يكون مكسورًا: لا ننهار أبدًا، بل نرجع رقم الخطأ لشاشة الخطأ
      const data = await res.json().catch(() => null);
      const list: unknown = data?.questions;
      const valid =
        Array.isArray(list) &&
        list.length >= ROUND_SIZE &&
        list.every(
          (q) =>
            typeof q?.question === "string" &&
            Array.isArray(q?.options) &&
            q.options.length === 4 &&
            q.options.every((o: unknown) => typeof o === "string")
        );
      if (!res.ok || !valid) {
        console.warn("أسئلة الذكاء الاصطناعي غير متاحة:", res.status, data);
        return { status: res.status, code: typeof data?.error === "string" ? data.error : "bad-output" };
      }
      questions = (list as { question: string; options: RoundQuestion["options"]; answer?: string; topic?: string }[])
        .slice(0, ROUND_SIZE)
        .map((q) => ({
          key: `ai|${q.question}`,
          label: `ذكاء اصطناعي · ${q.topic || "أسئلة"}`,
          icon: "🤖",
          question: q.question,
          answer: typeof q.answer === "string" ? q.answer : `الجواب الصحيح: ${q.options[0]}`,
          options: q.options,
          // مكان الجواب الصحيح يتغير في كل سؤال
          order: shuffle([0, 1, 2, 3]),
        }));
      roundSource = "ai";
      aiSeen = [...aiSeen, ...questions.map((q) => q.question)].slice(-60);
    }

    let seen = load().seen;
    if (!questions) {
      const mine = pickMine(seen);
      questions = mine.questions;
      seen = mine.seen;
    }

    save({
      ...load(),
      source,
      seen,
      liveToken,
      aiSeen,
      nextFirst: first === 0 ? 1 : 0,
      round: {
        questions,
        index: 0,
        picks: questions.map(() => null),
        first,
        source: roundSource,
        notice,
      },
    });
    return null;
  }

  // يسجّل جواب السؤال الحالي (0 = صحيح، -1 = خطأ في الجواب المفتوح)
  function answer(pick: number) {
    const current = load();
    const r = current.round;
    if (!r || r.picks[r.index] !== null) return;
    const picks = [...r.picks];
    picks[r.index] = pick;
    save({ ...current, round: { ...r, picks } });
  }

  // ينتقل إلى السؤال التالي (وبعد الأخير تظهر النتيجة)
  function next() {
    const current = load();
    const r = current.round;
    if (!r || r.picks[r.index] === null) return;
    save({ ...current, round: { ...r, index: r.index + 1 } });
  }

  function goHome() {
    save({ ...load(), round: null });
  }

  // عند اختيار "أسئلة مباشرة" نجهّز مفتاح الجلسة مسبقًا، حتى تبدأ اللعبة أسرع
  function setSource(source: Source) {
    save({ ...load(), source });
    if (source === "live" && !load().liveToken)
      newToken()
        .then((liveToken) => {
          if (!load().liveToken) save({ ...load(), liveToken });
        })
        .catch(() => {});
  }

  function saveSettings(teams: [TeamProfile, TeamProfile], mode: GameMode) {
    save({ ...load(), teams, mode });
  }

  function setAiTopic(aiTopic: string) {
    save({ ...load(), aiTopic: aiTopic.slice(0, AI_TOPIC_MAX) });
  }

  return { game, startGame, answer, next, goHome, setSource, saveSettings, setAiTopic };
}
