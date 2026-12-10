"use client";

import { useState } from "react";
import { ArrowRight, Check, Eye, RotateCcw, Settings, Trophy, X } from "lucide-react";
import { categories, POINTS, type Category, type Question } from "@/data/questions";
import { questionId, roundQuestion, useGame, type Team } from "@/lib/game-store";
import { SettingsDialog, TEAM_STYLES } from "@/components/settings-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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

const TOTAL = categories.length * POINTS.length;

// يخلط ترتيب الخيارات الأربعة حتى لا يكون الصحيح في نفس المكان دائمًا
function shuffledOrder() {
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

type Active = { category: Category; q: Question; order: number[] };

export function QuizGame() {
  const { game, finishQuestion, newGame, saveSettings } = useGame();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [active, setActive] = useState<Active | null>(null);
  const [picked, setPicked] = useState<number | null>(null); // رقم الخيار المختار (0 = الصحيح)
  const [showAnswer, setShowAnswer] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const category = categories.find((c) => c.id === categoryId) ?? null;
  const finished = game.used.length >= TOTAL;
  const [s1, s2] = game.scores;
  const choices = game.mode === "choices";
  const turnTeam = game.teams[game.turn];

  function openQuestion(c: Category, q: Question) {
    setShowAnswer(false);
    setPicked(null);
    setActive({ category: c, q, order: shuffledOrder() });
  }

  function finish(winner: Team | null) {
    if (!active) return;
    finishQuestion(questionId(active.category.id, active.q.points), active.q.points, winner);
    setActive(null);
  }

  // بعد الاختيار: الصحيح يعطي النقاط لصاحب الدور، والخطأ لا يعطي أحدًا
  function nextAfterPick() {
    finish(picked === 0 ? game.turn : null);
  }

  function closeQuestion() {
    // إذا اختار الفريق جوابًا ثم أغلق النافذة، تُحسب النتيجة كما هي
    if (choices && picked !== null) nextAfterPick();
    else setActive(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 sm:p-6">
      {/* العنوان والأزرار */}
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-primary sm:text-3xl">اسألني 🚘</h1>
            <p className="text-sm text-muted-foreground">مسابقة المركبات بين فريقين</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="lg" className="h-10 rounded-xl" onClick={() => setSettingsOpen(true)}>
              <Settings />
              الإعدادات
            </Button>
            <Button variant="outline" size="lg" className="h-10 rounded-xl" onClick={() => setConfirmReset(true)}>
              <RotateCcw />
              <span className="hidden sm:inline">لعبة جديدة</span>
            </Button>
          </div>
        </div>

        {/* لوحة النقاط مع ملفات الفرق */}
        <div className="grid grid-cols-2 gap-3">
          {game.teams.map((t, i) => {
            const isTurn = choices && game.turn === i && !finished;
            return (
              <div
                key={i}
                className={cn(
                  "relative flex items-center gap-3 rounded-2xl bg-card p-3 shadow-[0_1px_3px_rgba(14,42,63,0.15)] ring-2 transition sm:p-4",
                  isTurn ? TEAM_STYLES[i].ring : "ring-transparent"
                )}
              >
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-full text-2xl sm:size-14 sm:text-3xl",
                    TEAM_STYLES[i].solid
                  )}
                >
                  {t.avatar}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-bold sm:text-base">{t.name}</span>
                  {t.players.length > 0 && (
                    <span className="truncate text-xs text-muted-foreground">{t.players.join("، ")}</span>
                  )}
                  <span className="text-2xl font-black tabular-nums sm:text-3xl">{game.scores[i]}</span>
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
      </header>

      {finished && (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#FFF2CC] p-4 text-lg font-bold text-[#7A4B00]">
          <Trophy className="size-6" />
          {s1 === s2 ? "انتهت اللعبة بالتعادل!" : `الفائز: ${game.teams[s1 > s2 ? 0 : 1].name}!`}
        </div>
      )}

      {category ? (
        /* شاشة الفئة: 5 بطاقات نقاط */
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="lg" onClick={() => setCategoryId(null)}>
              <ArrowRight />
              الفئات
            </Button>
            <h2 className="text-xl font-extrabold">
              {category.icon} {category.title}
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            {POINTS.map((p) => {
              const q = roundQuestion(game, category, p);
              if (!q) return null;
              const used = game.used.includes(questionId(category.id, q.points));
              return (
                <button
                  key={q.points}
                  disabled={used}
                  onClick={() => openQuestion(category, q)}
                  className={cn(
                    "rounded-2xl py-6 text-3xl font-black tabular-nums transition sm:py-10",
                    used
                      ? "cursor-not-allowed bg-muted text-[#A9BAC6] line-through"
                      : "bg-primary text-primary-foreground shadow-[0_1px_3px_rgba(14,42,63,0.15)] hover:scale-[1.03] hover:bg-primary/90"
                  )}
                >
                  {q.points}
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* الشاشة الرئيسية: كل الفئات */
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => {
            const left = POINTS.filter((p) => !game.used.includes(questionId(c.id, p))).length;
            return (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center transition hover:-translate-y-0.5 hover:border-transparent hover:ring-2 hover:ring-[#19B5C9]",
                  left === 0 && "opacity-50"
                )}
              >
                <span className="text-4xl">{c.icon}</span>
                <span className="font-bold leading-tight">{c.title}</span>
                <Badge variant={left === 0 ? "outline" : "secondary"}>
                  {left === 0 ? "انتهت" : `باقي ${left} من 5`}
                </Badge>
              </button>
            );
          })}
        </section>
      )}

      {/* نافذة السؤال */}
      <Dialog open={active !== null} onOpenChange={(open) => !open && closeQuestion()}>
        <DialogContent showCloseButton={false} className="gap-5 rounded-2xl p-6 sm:max-w-2xl">
          {active && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary">
                  {active.category.icon} {active.category.title}
                </Badge>
                <div className="flex items-center gap-2">
                  {choices && (
                    <Badge className={cn("gap-1", TEAM_STYLES[game.turn].solid)}>
                      {turnTeam.avatar} دور: {turnTeam.name}
                    </Badge>
                  )}
                  <Badge>{active.q.points} نقطة</Badge>
                </div>
              </div>
              <DialogTitle className="text-2xl leading-relaxed font-extrabold sm:text-3xl">
                {active.q.question}
              </DialogTitle>

              {choices ? (
                /* طريقة اللعب: 4 خيارات */
                <>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {active.order.map((idx, n) => {
                      const isCorrect = idx === 0;
                      const isPicked = picked === idx;
                      const revealed = picked !== null;
                      return (
                        <button
                          key={idx}
                          disabled={revealed}
                          onClick={() => setPicked(idx)}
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
                            {revealed && isCorrect ? <Check className="size-4" /> : revealed && isPicked ? <X className="size-4" /> : ["أ", "ب", "ج", "د"][n]}
                          </span>
                          {active.q.options[idx]}
                        </button>
                      );
                    })}
                  </div>

                  {picked !== null && (
                    <>
                      <DialogDescription
                        className={cn(
                          "rounded-xl p-4 text-base leading-relaxed font-semibold",
                          picked === 0 ? "bg-[#D7F2E4] text-[#0F7B4F]" : "bg-[#B3261E]/10 text-[#B3261E]"
                        )}
                      >
                        {picked === 0
                          ? `إجابة صحيحة! +${active.q.points} لـ ${turnTeam.name}. `
                          : "إجابة خاطئة، لا نقاط هذه المرة. "}
                        <span className="text-[#0E2A3F]">{active.q.answer}</span>
                      </DialogDescription>
                      <Button size="lg" className="h-12 text-base" onClick={nextAfterPick}>
                        التالي: دور {game.teams[game.turn === 0 ? 1 : 0].name}
                      </Button>
                    </>
                  )}
                </>
              ) : !showAnswer ? (
                /* طريقة اللعب: جواب مفتوح */
                <div className="flex gap-2">
                  <Button size="lg" className="h-12 flex-1 text-base" onClick={() => setShowAnswer(true)}>
                    <Eye />
                    أظهر الجواب
                  </Button>
                  <Button size="lg" variant="outline" className="h-12" onClick={() => setActive(null)}>
                    رجوع
                  </Button>
                </div>
              ) : (
                <>
                  <DialogDescription className="rounded-xl bg-[#D7F2E4] p-4 text-lg leading-relaxed font-semibold text-[#0F7B4F]">
                    {active.q.answer}
                  </DialogDescription>
                  <p className="text-center text-sm text-muted-foreground">من أجاب إجابة صحيحة؟</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {game.teams.map((t, i) => (
                      <Button
                        key={i}
                        size="lg"
                        className={cn("h-12 text-base hover:opacity-90", TEAM_STYLES[i].solid)}
                        onClick={() => finish(i as Team)}
                      >
                        {t.avatar} {t.name} +{active.q.points}
                      </Button>
                    ))}
                    <Button size="lg" variant="outline" className="h-12 text-base" onClick={() => finish(null)}>
                      لا أحد
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* الإعدادات: ملفات الفرق وطريقة اللعب */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        teams={game.teams}
        mode={game.mode}
        onSave={saveSettings}
      />

      {/* تأكيد بدء لعبة جديدة */}
      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>بدء لعبة جديدة؟</AlertDialogTitle>
            <AlertDialogDescription>
              ستُصفَّر النقاط وتظهر أسئلة جديدة لم تُلعب من قبل. ملفات الفرق وطريقة اللعب تبقى كما هي.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                newGame();
                setCategoryId(null);
                setConfirmReset(false);
              }}
            >
              نعم، لعبة جديدة
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
