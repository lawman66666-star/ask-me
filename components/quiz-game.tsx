"use client";

import { useState } from "react";
import { ArrowRight, Eye, RotateCcw, Trophy } from "lucide-react";
import { categories, POINTS, type Category, type Question } from "@/data/questions";
import { questionId, useGame, type Team } from "@/lib/game-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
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

const TEAMS = [
  { name: "الفريق الأول", color: "bg-blue-600", soft: "bg-blue-50 text-blue-900 ring-blue-200" },
  { name: "الفريق الثاني", color: "bg-orange-500", soft: "bg-orange-50 text-orange-900 ring-orange-200" },
] as const;

const TOTAL = categories.length * POINTS.length;

export function QuizGame() {
  const { game, finishQuestion, newGame } = useGame();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [active, setActive] = useState<{ category: Category; q: Question } | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const category = categories.find((c) => c.id === categoryId) ?? null;
  const finished = game.used.length >= TOTAL;
  const [s1, s2] = game.scores;

  function openQuestion(c: Category, q: Question) {
    setShowAnswer(false);
    setActive({ category: c, q });
  }

  function award(winner: Team | null) {
    if (!active) return;
    finishQuestion(questionId(active.category.id, active.q.points), active.q.points, winner);
    setActive(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 sm:p-6">
      {/* العنوان ولوحة النقاط */}
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">اسألني 🚘</h1>
            <p className="text-muted-foreground text-sm">مسابقة المركبات بين فريقين</p>
          </div>
          <Button variant="outline" size="lg" onClick={() => setConfirmReset(true)}>
            <RotateCcw />
            لعبة جديدة
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {TEAMS.map((t, i) => (
            <div key={t.name} className={cn("rounded-xl p-3 text-center ring-1 sm:p-4", t.soft)}>
              <div className="text-sm font-semibold">{t.name}</div>
              <div className="text-3xl font-black tabular-nums sm:text-4xl">{game.scores[i]}</div>
            </div>
          ))}
        </div>
      </header>

      {finished && (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-yellow-50 p-4 text-lg font-bold text-yellow-900 ring-1 ring-yellow-200">
          <Trophy className="size-6" />
          {s1 === s2 ? "انتهت اللعبة بالتعادل!" : `الفائز: ${TEAMS[s1 > s2 ? 0 : 1].name}!`}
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
            <h2 className="text-xl font-bold">
              {category.icon} {category.title}
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            {category.questions.map((q) => {
              const used = game.used.includes(questionId(category.id, q.points));
              return (
                <button
                  key={q.points}
                  disabled={used}
                  onClick={() => openQuestion(category, q)}
                  className={cn(
                    "rounded-xl py-6 text-3xl font-black tabular-nums transition sm:py-10",
                    used
                      ? "cursor-not-allowed bg-muted text-muted-foreground line-through"
                      : "bg-primary text-primary-foreground hover:scale-[1.03] hover:bg-primary/90"
                  )}
                >
                  {q.points}
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* الشاشة الرئيسية: 15 فئة */
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => {
            const left = c.questions.filter((q) => !game.used.includes(questionId(c.id, q.points))).length;
            return (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl bg-card p-4 text-center ring-1 ring-foreground/10 transition hover:-translate-y-0.5 hover:ring-primary",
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
      <Dialog open={active !== null} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent showCloseButton={false} className="gap-5 p-6 sm:max-w-2xl">
          {active && (
            <>
              <div className="flex items-center justify-between">
                <Badge variant="secondary">
                  {active.category.icon} {active.category.title}
                </Badge>
                <Badge>{active.q.points} نقطة</Badge>
              </div>
              <DialogTitle className="text-2xl leading-relaxed font-bold sm:text-3xl">
                {active.q.question}
              </DialogTitle>

              {!showAnswer ? (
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
                  <DialogDescription className="rounded-xl bg-green-50 p-4 text-lg leading-relaxed font-semibold text-green-900 ring-1 ring-green-200">
                    {active.q.answer}
                  </DialogDescription>
                  <p className="text-center text-sm text-muted-foreground">من أجاب إجابة صحيحة؟</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {TEAMS.map((t, i) => (
                      <Button
                        key={t.name}
                        size="lg"
                        className={cn("h-12 text-base text-white hover:opacity-90", t.color)}
                        onClick={() => award(i as Team)}
                      >
                        {t.name} +{active.q.points}
                      </Button>
                    ))}
                    <Button size="lg" variant="outline" className="h-12 text-base" onClick={() => award(null)}>
                      لا أحد
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* تأكيد بدء لعبة جديدة */}
      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>بدء لعبة جديدة؟</AlertDialogTitle>
            <AlertDialogDescription>ستُصفَّر نقاط الفريقين وتعود كل الأسئلة متاحة.</AlertDialogDescription>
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
