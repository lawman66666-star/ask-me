"use client";

import { useEffect, useState } from "react";
import { Check, Eye, Globe, Home, Loader2, Play, RotateCcw, Settings, Sparkles, Trophy, TriangleAlert, X, BookOpen } from "lucide-react";
import {
  AI_TOPIC_MAX,
  MY_QUESTIONS_COUNT,
  type AiFailure,
  ROUND_SIZE,
  scoresOf,
  turnOf,
  useGame,
  type Round,
  type Source,
  type TeamProfile,
} from "@/lib/game-store";
import { SettingsDialog, TEAM_STYLES } from "@/components/settings-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

const LETTERS = ["أ", "ب", "ج", "د"];

export function QuizGame() {
  const { game, startGame, answer, next, goHome, setSource, saveSettings, setAiTopic } = useGame();
  const [loading, setLoading] = useState(false);
  // سبب فشل أسئلة الذكاء الاصطناعي (يُظهر شاشة الخطأ)، أو null
  const [aiFailure, setAiFailure] = useState<AiFailure | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);
  // هل أسئلة الذكاء الاصطناعي مفعّلة على هذا الخادم؟ (null = لم نعرف بعد)
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/ai-questions", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAiEnabled(d?.enabled === true))
      .catch(() => setAiEnabled(false));
  }, []);

  // إذا كان المصدر المحفوظ "ذكاء اصطناعي" وهو غير مفعّل هنا، نلعب بأسئلتك
  const source: Source = game.source === "ai" && aiEnabled === false ? "mine" : game.source;
  const round = game.round;
  const done = round !== null && round.index >= round.questions.length;

  async function start(source: Source) {
    setLoading(true);
    setAiFailure(null);
    try {
      const failure = await startGame(source);
      if (failure) {
        goHome();
        setAiFailure(failure);
      }
    } catch (err) {
      // احتياط أخير: أي خطأ غير متوقع يُظهر شاشة الخطأ بدل أن تنهار اللعبة
      console.error(err);
      if (source === "ai") setAiFailure({ status: null, code: "unexpected" });
    } finally {
      setLoading(false);
    }
  }

  function playMine() {
    setSource("mine");
    start("mine");
  }

  const aiLoading = loading && source === "ai";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 p-4 sm:p-6">
      {/* الشريط العلوي */}
      <header className="flex items-center justify-between gap-3">
        {round ? (
          <button
            className="text-xl font-black text-primary"
            onClick={() => (done ? goHome() : setConfirmHome(true))}
          >
            اسألني 🚘
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          {round && (
            <Button
              variant="outline"
              size="lg"
              className="h-10 rounded-xl"
              onClick={() => (done ? goHome() : setConfirmHome(true))}
            >
              <Home />
              <span className="hidden sm:inline">الرئيسية</span>
            </Button>
          )}
          <Button variant="outline" size="lg" className="h-10 rounded-xl" onClick={() => setSettingsOpen(true)}>
            <Settings />
            الإعدادات
          </Button>
        </div>
      </header>

      {aiLoading ? (
        <AiLoadingScreen topic={game.aiTopic.trim()} />
      ) : aiFailure && !round ? (
        <AiErrorScreen
          failure={aiFailure}
          onRetry={() => start("ai")}
          onMine={playMine}
          onBack={() => setAiFailure(null)}
        />
      ) : !round ? (
        <StartScreen
          teams={game.teams}
          source={source}
          aiEnabled={aiEnabled}
          aiTopic={game.aiTopic}
          firstTeam={game.teams[game.nextFirst]}
          loading={loading}
          onSource={(s) => {
            setAiFailure(null);
            setSource(s);
          }}
          onTopic={setAiTopic}
          onStart={() => start(source)}
        />
      ) : (
        <>
          <Scoreboard teams={game.teams} round={round} done={done} />
          {done ? (
            <ResultScreen
              teams={game.teams}
              round={round}
              loading={loading}
              onAgain={() => start(source)}
              onHome={goHome}
            />
          ) : (
            <QuestionScreen
              key={round.index}
              teams={game.teams}
              round={round}
              open={game.mode === "open"}
              onAnswer={answer}
              onNext={next}
            />
          )}
        </>
      )}

      {/* الإعدادات: ملفات الفرق وطريقة اللعب */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        teams={game.teams}
        mode={game.mode}
        onSave={saveSettings}
      />

      {/* تأكيد الخروج من لعبة لم تنتهِ */}
      <AlertDialog open={confirmHome} onOpenChange={setConfirmHome}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>الخروج من اللعبة؟</AlertDialogTitle>
            <AlertDialogDescription>
              اللعبة لم تنتهِ بعد، وستضيع نقاط هذه الجولة. ملفات الفرق وطريقة اللعب تبقى كما هي.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إكمال اللعب</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                goHome();
                setConfirmHome(false);
              }}
            >
              نعم، اخرج
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ===== شاشة التحميل: الذكاء الاصطناعي يكتب الأسئلة =====

function AiLoadingScreen({ topic }: { topic: string }) {
  return (
    <section role="status" className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center">
      <span className="relative flex size-24 items-center justify-center rounded-full bg-[#DDF3F7]">
        <Sparkles className="size-10 animate-pulse text-[#0B4F8A]" />
        <Loader2 className="absolute inset-0 size-24 animate-spin text-[#19B5C9]" strokeWidth={1.2} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-black text-primary">جارٍ كتابة أسئلتك…</h2>
        <p className="text-lg font-bold">{topic ? `الموضوع: ${topic}` : "الموضوع: المركبات"}</p>
        <p className="text-muted-foreground">الذكاء الاصطناعي المجاني أبطأ من الأسئلة الأخرى، وقد يحتاج حتى دقيقة.</p>
      </div>
    </section>
  );
}

// ===== شاشة الخطأ: رسالة لطيفة، وحاول مرة أخرى، ورقم الخطأ بخط صغير =====

function aiFailureText({ status, code }: AiFailure): string {
  if (code === "no-key") return "أسئلة الذكاء الاصطناعي غير مفعّلة على هذا الموقع.";
  if (code === "too-fast") return "طلبات كثيرة بسرعة. انتظر بضع ثوانٍ ثم حاول مرة أخرى.";
  if (code === "daily-limit")
    return "انتهى الحد المجاني اليومي لأسئلة الذكاء الاصطناعي (نحو 50 طلبًا في اليوم). يتجدد الحد غدًا، ويمكنكم اللعب بأسئلتي الآن.";
  if (code === "bad-output") return "كتب الذكاء الاصطناعي ردًا لم نستطع قراءته. هذا يحدث أحيانًا مع النماذج المجانية، وغالبًا تنجح المحاولة الثانية.";
  if (code === "timeout") return "تأخر الذكاء الاصطناعي في الرد هذه المرة.";
  if (code === "network") return "تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى.";
  if (code === "upstream") return "خدمة الذكاء الاصطناعي مزدحمة الآن، أو وصلنا إلى الحد المجاني اليومي.";
  if (status && status >= 500) return "حدث خطأ في الخادم أثناء تجهيز الأسئلة.";
  return "حدث خطأ غير متوقع أثناء تجهيز الأسئلة.";
}

function AiErrorScreen({
  failure,
  onRetry,
  onMine,
  onBack,
}: {
  failure: AiFailure;
  onRetry: () => void;
  onMine: () => void;
  onBack: () => void;
}) {
  return (
    <section role="alert" className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-[#FFF2CC] text-4xl">😕</span>
      <div className="flex max-w-md flex-col gap-2">
        <h2 className="text-3xl font-black text-primary">لم نستطع تجهيز الأسئلة</h2>
        <p className="text-lg">{aiFailureText(failure)}</p>
      </div>
      <div className="flex w-full max-w-sm flex-col gap-2">
        {failure.code !== "no-key" && (
          <Button size="lg" className="h-12 text-base" onClick={onRetry}>
            <RotateCcw />
            حاول مرة أخرى
          </Button>
        )}
        <Button size="lg" variant="outline" className="h-12 text-base" onClick={onMine}>
          <BookOpen />
          العب بأسئلتي بدلًا منها
        </Button>
        <Button variant="ghost" onClick={onBack}>
          تغيير الموضوع
        </Button>
      </div>
      <p dir="ltr" className="text-xs text-muted-foreground">
        رمز الخطأ: {failure.status ?? "—"} · {failure.code}
      </p>
    </section>
  );
}

// ===== صفحة البداية: اسم اللعبة، ومصدر الأسئلة، وزر ابدأ =====

function StartScreen({
  teams,
  source,
  aiEnabled,
  aiTopic,
  firstTeam,
  loading,
  onSource,
  onTopic,
  onStart,
}: {
  teams: [TeamProfile, TeamProfile];
  source: Source;
  aiEnabled: boolean | null;
  aiTopic: string;
  firstTeam: TeamProfile;
  loading: boolean;
  onSource: (s: Source) => void;
  onTopic: (t: string) => void;
  onStart: () => void;
}) {
  const sources = [
    {
      value: "mine" as const,
      icon: BookOpen,
      title: "أسئلتي",
      text: `${MY_QUESTIONS_COUNT} سؤال بالعربية كتبناها في اللعبة. تعمل بدون إنترنت.`,
    },
    {
      value: "live" as const,
      icon: Globe,
      title: "أسئلة مباشرة",
      text: "أسئلة جديدة من موقع Open Trivia، مترجمة آليًا إلى العربية. تحتاج إنترنت.",
    },
    {
      value: "ai" as const,
      icon: Sparkles,
      title: "أسئلة الذكاء الاصطناعي",
      text: "اكتب أي موضوع، فيكتب الذكاء الاصطناعي (نماذج مجانية) 5 أسئلة عنه بالعربية. يحتاج إنترنت.",
    },
  ];
  const aiOn = source === "ai" && aiEnabled !== false;

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-7 py-6 text-center">
      <div className="flex flex-col items-center gap-2">
        <span className="text-7xl">🚘</span>
        <h1 className="text-5xl font-black text-primary sm:text-6xl">اسألني</h1>
        <p className="text-lg text-muted-foreground">
          مسابقة المركبات بين فريقين: {ROUND_SIZE} أسئلة في كل لعبة، والفريقان يتناوبان.
        </p>
      </div>

      {/* الفريقان */}
      <div className="flex items-center gap-3">
        {teams.map((t, i) => (
          <div key={i} className="flex items-center gap-2 rounded-full bg-card py-1 ps-1 pe-4 shadow-[0_1px_3px_rgba(14,42,63,0.15)]">
            <span className={cn("flex size-9 items-center justify-center rounded-full text-xl", TEAM_STYLES[i].solid)}>
              {t.avatar}
            </span>
            <span className="font-bold">{t.name}</span>
          </div>
        ))}
      </div>

      {/* مبدّل مصدر الأسئلة */}
      <div className="flex w-full flex-col gap-2">
        <p className="text-sm font-bold text-muted-foreground">مصدر الأسئلة</p>
        <div role="radiogroup" aria-label="مصدر الأسئلة" className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
          {sources.map((s) => {
            const on = source === s.value;
            const off = s.value === "ai" && aiEnabled === false; // معطّل على هذا الموقع
            return (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={on}
                aria-disabled={off}
                disabled={loading || off}
                onClick={() => onSource(s.value)}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border bg-card p-4 text-start transition",
                  off
                    ? "cursor-not-allowed border-border bg-muted opacity-60"
                    : on
                      ? "border-transparent ring-2 ring-[#19B5C9]"
                      : "border-border hover:border-[#19B5C9]"
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl",
                    on ? "bg-[#19B5C9] text-[#04262C]" : "bg-muted text-muted-foreground"
                  )}
                >
                  <s.icon className="size-5" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-extrabold">{s.title}</span>
                  <span className="text-sm text-muted-foreground">{s.text}</span>
                  {off && (
                    <span className="text-xs font-bold text-[#7A4B00]">متاح عند تشغيل اللعبة على جهازك فقط</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* خانة الموضوع: تظهر فقط عند اختيار أسئلة الذكاء الاصطناعي */}
      {aiOn && (
        <form
          className="flex w-full max-w-md flex-col gap-2 text-start"
          onSubmit={(e) => {
            e.preventDefault();
            if (!loading) onStart();
          }}
        >
          <label htmlFor="ai-topic" className="text-sm font-bold">
            عن ماذا نسألكم؟
          </label>
          <Input
            id="ai-topic"
            value={aiTopic}
            maxLength={AI_TOPIC_MAX}
            disabled={loading}
            onChange={(e) => onTopic(e.target.value)}
            placeholder="مثلًا: كرة القدم، تاريخ الكويت، الفضاء…"
            className="h-12 rounded-xl bg-card text-base"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">اكتب أي موضوع. إذا تركته فارغًا تأتي أسئلة عن المركبات.</p>
        </form>
      )}

      <div className="flex w-full flex-col items-center gap-2">
        <Button size="lg" className="h-14 w-full max-w-xs rounded-2xl text-xl font-extrabold" disabled={loading} onClick={onStart}>
          {loading ? <Loader2 className="size-5 animate-spin" /> : aiOn ? <Sparkles className="size-5" /> : <Play className="size-5" />}
          {loading ? "جارٍ تجهيز الأسئلة…" : aiOn ? "اسألني!" : "ابدأ"}
        </Button>
        <p className="text-sm text-muted-foreground">
          يبدأ: {firstTeam.avatar} {firstTeam.name}
        </p>
      </div>
    </section>
  );
}

// ===== لوحة النقاط =====

function Scoreboard({ teams, round, done }: { teams: [TeamProfile, TeamProfile]; round: Round; done: boolean }) {
  const scores = scoresOf(round);
  const turn = turnOf(round);
  return (
    <div className="grid grid-cols-2 gap-3">
      {teams.map((t, i) => {
        const isTurn = !done && turn === i;
        return (
          <div
            key={i}
            className={cn(
              "relative flex items-center gap-3 rounded-2xl bg-card p-3 shadow-[0_1px_3px_rgba(14,42,63,0.15)] ring-2 transition",
              isTurn ? TEAM_STYLES[i].ring : "ring-transparent"
            )}
          >
            <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-2xl", TEAM_STYLES[i].solid)}>
              {t.avatar}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-bold">{t.name}</span>
              {t.players.length > 0 && (
                <span className="truncate text-xs text-muted-foreground">{t.players.join("، ")}</span>
              )}
              <span className="text-2xl font-black tabular-nums">{scores[i]}</span>
            </div>
            {isTurn && (
              <span className="absolute -top-2.5 start-3 rounded-full bg-[#19B5C9] px-2 py-0.5 text-xs font-bold text-[#04262C]">
                دوره الآن
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ===== شاشة السؤال =====

function QuestionScreen({
  teams,
  round,
  open,
  onAnswer,
  onNext,
}: {
  teams: [TeamProfile, TeamProfile];
  round: Round;
  open: boolean;
  onAnswer: (pick: number) => void;
  onNext: () => void;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  const q = round.questions[round.index];
  const turn = turnOf(round);
  const team = teams[turn];
  const picked = round.picks[round.index];
  const revealed = picked !== null;
  const last = round.index === round.questions.length - 1;

  function goNext() {
    setShowAnswer(false);
    onNext();
  }

  return (
    <section className="flex flex-col gap-4">
      {round.notice && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-[#FFF2CC] p-3 text-sm font-semibold text-[#7A4B00]">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {round.notice}
        </div>
      )}

      {/* أين نحن: السؤال 2 من 5 */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm font-bold">
          <span>
            السؤال {round.index + 1} من {round.questions.length}
          </span>
          <Badge className={cn("gap-1", TEAM_STYLES[turn].solid)}>
            {team.avatar} دور: {team.name}
          </Badge>
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {round.questions.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-2 flex-1 rounded-full",
                i < round.index ? "bg-primary" : i === round.index ? "bg-[#19B5C9]" : "bg-muted"
              )}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5 rounded-2xl bg-card p-5 shadow-[0_1px_3px_rgba(14,42,63,0.15)] sm:p-6">
        <Badge variant="secondary" className="self-start">
          {q.icon} {q.label}
        </Badge>
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl leading-relaxed font-extrabold sm:text-3xl">{q.question}</h2>
          {q.original && (
            <p dir="ltr" className="text-start text-sm text-muted-foreground">
              {q.original.question}
            </p>
          )}
        </div>

        {!open ? (
          /* 4 خيارات */
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {q.order.map((idx, n) => {
              const isCorrect = idx === 0;
              const isPicked = picked === idx;
              return (
                <button
                  key={idx}
                  disabled={revealed}
                  onClick={() => onAnswer(idx)}
                  className={cn(
                    "flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-start text-base font-bold transition",
                    !revealed && "border-border bg-white hover:border-transparent hover:ring-2 hover:ring-[#19B5C9]",
                    revealed && isCorrect && "border-transparent bg-[#D7F2E4] text-[#0F7B4F] ring-2 ring-[#0F7B4F]",
                    revealed && isPicked && !isCorrect && "border-transparent bg-[#B3261E]/10 text-[#B3261E] ring-2 ring-[#B3261E]",
                    revealed && !isCorrect && !isPicked && "border-border bg-white opacity-50"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-sm",
                      revealed && isCorrect
                        ? "bg-[#0F7B4F] text-white"
                        : revealed && isPicked
                          ? "bg-[#B3261E] text-white"
                          : "bg-[#DDF3F7] text-[#04262C]"
                    )}
                  >
                    {revealed && isCorrect ? <Check className="size-4" /> : revealed && isPicked ? <X className="size-4" /> : LETTERS[n]}
                  </span>
                  <span className="flex flex-col">
                    {q.options[idx]}
                    {q.original && q.original.options[idx] !== q.options[idx] && (
                      <span dir="ltr" className="text-start text-xs font-normal opacity-70">
                        {q.original.options[idx]}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ) : !revealed && !showAnswer ? (
          /* جواب مفتوح: يجيب الفريق بصوت عالٍ ثم يظهر الجواب */
          <Button size="lg" className="h-12 text-base" onClick={() => setShowAnswer(true)}>
            <Eye />
            أظهر الجواب
          </Button>
        ) : (
          <>
            <div className="rounded-xl bg-[#D7F2E4] p-4 text-lg leading-relaxed font-semibold text-[#0F7B4F]">
              {q.options[0]}
            </div>
            {!revealed && (
              <>
                <p className="text-center text-sm text-muted-foreground">هل أجاب {team.name} إجابة صحيحة؟</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="lg" className="h-12 bg-[#0F7B4F] text-base text-white hover:bg-[#0F7B4F]/90" onClick={() => onAnswer(0)}>
                    <Check /> نعم، صحيحة
                  </Button>
                  <Button size="lg" variant="outline" className="h-12 text-base" onClick={() => onAnswer(-1)}>
                    <X /> لا، خاطئة
                  </Button>
                </div>
              </>
            )}
          </>
        )}

        {revealed && (
          <>
            <div
              role="status"
              className={cn(
                "rounded-xl p-4 text-base leading-relaxed font-semibold",
                picked === 0 ? "bg-[#D7F2E4] text-[#0F7B4F]" : "bg-[#B3261E]/10 text-[#B3261E]"
              )}
            >
              {picked === 0 ? `إجابة صحيحة! +1 لـ ${team.name}. ` : `إجابة خاطئة. الصحيح: ${q.options[0]}. `}
              <span className="text-[#0E2A3F]">{q.answer}</span>
            </div>
            <Button size="lg" className="h-12 text-base" onClick={goNext}>
              {last ? "عرض النتيجة" : `السؤال التالي: دور ${teams[turn === 0 ? 1 : 0].name}`}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

// ===== شاشة النتيجة =====

function ResultScreen({
  teams,
  round,
  loading,
  onAgain,
  onHome,
}: {
  teams: [TeamProfile, TeamProfile];
  round: Round;
  loading: boolean;
  onAgain: () => void;
  onHome: () => void;
}) {
  const [s1, s2] = scoresOf(round);
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#FFF2CC] p-5 text-xl font-black text-[#7A4B00]">
        <Trophy className="size-7" />
        {s1 === s2 ? "انتهت اللعبة بالتعادل!" : `الفائز: ${teams[s1 > s2 ? 0 : 1].name}!`}
      </div>

      <ol className="flex flex-col gap-2">
        {round.questions.map((q, i) => {
          const ok = round.picks[i] === 0;
          const t = teams[turnOf(round, i)];
          return (
            <li key={q.key} className="flex items-start gap-3 rounded-xl bg-card p-3 shadow-[0_1px_3px_rgba(14,42,63,0.15)]">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-white",
                  ok ? "bg-[#0F7B4F]" : "bg-[#B3261E]"
                )}
              >
                {ok ? <Check className="size-4" /> : <X className="size-4" />}
              </span>
              <span className="flex flex-col text-sm">
                <span className="font-bold">{q.question}</span>
                <span className="text-muted-foreground">
                  {t.avatar} {t.name} · الصحيح: {q.options[0]}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button size="lg" className="h-12 text-base" disabled={loading} onClick={onAgain}>
          {loading ? <Loader2 className="animate-spin" /> : <RotateCcw />}
          {loading ? "جارٍ تجهيز الأسئلة…" : "العب مرة أخرى"}
        </Button>
        <Button size="lg" variant="outline" className="h-12 text-base" disabled={loading} onClick={onHome}>
          <Home />
          الصفحة الرئيسية
        </Button>
      </div>
    </section>
  );
}
