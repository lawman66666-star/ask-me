"use client";

import { useState } from "react";
import { Check, ListChecks, MessageSquareText } from "lucide-react";
import { AVATARS, type GameMode, type TeamProfile } from "@/lib/game-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const TEAM_STYLES = [
  // الفريق الأول: أزرق البحر
  { solid: "bg-[#0B4F8A] text-white", soft: "bg-white text-[#0E2A3F] ring-[#0B4F8A]/25", ring: "ring-[#0B4F8A]" },
  // الفريق الثاني: أصفر
  { solid: "bg-[#FFC845] text-[#0E2A3F]", soft: "bg-white text-[#0E2A3F] ring-[#FFC845]/60", ring: "ring-[#FFC845]" },
] as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teams: [TeamProfile, TeamProfile];
  mode: GameMode;
  onSave: (teams: [TeamProfile, TeamProfile], mode: GameMode) => void;
};

export function SettingsDialog({ open, onOpenChange, teams, mode, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] gap-4 overflow-y-auto p-5 sm:max-w-xl">
        {open && (
          <SettingsForm
            teams={teams}
            mode={mode}
            onCancel={() => onOpenChange(false)}
            onSave={(t, m) => {
              onSave(t, m);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SettingsForm({
  teams,
  mode,
  onSave,
  onCancel,
}: {
  teams: [TeamProfile, TeamProfile];
  mode: GameMode;
  onSave: (teams: [TeamProfile, TeamProfile], mode: GameMode) => void;
  onCancel: () => void;
}) {
  // نسخة مؤقتة تُحفظ فقط عند الضغط على "حفظ"
  const [draft, setDraft] = useState(() =>
    teams.map((t) => ({ name: t.name, avatar: t.avatar, players: t.players.join("\n") }))
  );
  const [draftMode, setDraftMode] = useState<GameMode>(mode);

  function update(i: number, patch: Partial<(typeof draft)[number]>) {
    setDraft((d) => d.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  }

  function save() {
    const clean = draft.map((t, i) => ({
      name: t.name.trim() || (i === 0 ? "الفريق الأول" : "الفريق الثاني"),
      avatar: t.avatar,
      players: t.players
        .split("\n")
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 8),
    })) as [TeamProfile, TeamProfile];
    onSave(clean, draftMode);
  }

  return (
    <>
      <div>
        <DialogTitle className="text-xl font-extrabold">الإعدادات</DialogTitle>
        <DialogDescription>ملفات الفرق وطريقة اللعب. تُحفظ على هذا الجهاز فقط.</DialogDescription>
      </div>

      <Tabs defaultValue="teams" className="gap-4">
        <TabsList className="w-full">
          <TabsTrigger value="teams">ملفات الفرق</TabsTrigger>
          <TabsTrigger value="mode">طريقة اللعب</TabsTrigger>
        </TabsList>

        {/* ملف تعريفي لكل فريق */}
        <TabsContent value="teams" className="flex flex-col gap-4">
          {draft.map((t, i) => (
            <div key={i} className={cn("flex flex-col gap-3 rounded-2xl p-4 ring-2", TEAM_STYLES[i].soft)}>
              <div className="flex items-center gap-3">
                <span className={cn("flex size-12 items-center justify-center rounded-full text-2xl", TEAM_STYLES[i].solid)}>
                  {t.avatar}
                </span>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor={`team-name-${i}`}>اسم الفريق</Label>
                  <Input
                    id={`team-name-${i}`}
                    value={t.name}
                    maxLength={24}
                    onChange={(e) => update(i, { name: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>الصورة الرمزية</Label>
                <div className="flex flex-wrap gap-1.5">
                  {AVATARS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => update(i, { avatar: a })}
                      aria-label={`اختيار ${a}`}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-xl border text-xl transition",
                        t.avatar === a ? "border-transparent bg-[#0B4F8A]/10 ring-2 ring-[#19B5C9]" : "border-border bg-white hover:bg-muted"
                      )}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`team-players-${i}`}>أسماء اللاعبين (اسم في كل سطر، حتى 8)</Label>
                <Textarea
                  id={`team-players-${i}`}
                  rows={3}
                  value={t.players}
                  placeholder={"أحمد\nسارة\nخالد"}
                  onChange={(e) => update(i, { players: e.target.value })}
                />
              </div>
            </div>
          ))}
        </TabsContent>

        {/* طريقة اللعب */}
        <TabsContent value="mode" className="flex flex-col gap-3">
          {(
            [
              {
                value: "choices",
                icon: ListChecks,
                title: "اختيار من 4 أجوبة",
                text: "يظهر السؤال مع 4 خيارات. الفريق صاحب الدور يختار: الإجابة الصحيحة تعطيه نقطة، ثم ينتقل الدور للفريق الآخر.",
              },
              {
                value: "open",
                icon: MessageSquareText,
                title: "جواب مفتوح",
                text: "يجيب الفريق صاحب الدور بصوت عالٍ، ثم يُظهر المقدّم الجواب ويحدد هل كانت الإجابة صحيحة.",
              },
            ] as const
          ).map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setDraftMode(m.value)}
              className={cn(
                "flex items-start gap-3 rounded-2xl border bg-white p-4 text-start transition",
                draftMode === m.value ? "border-transparent ring-2 ring-[#0B4F8A]" : "border-border hover:bg-muted"
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  draftMode === m.value ? "bg-[#0B4F8A] text-white" : "bg-muted text-muted-foreground"
                )}
              >
                <m.icon className="size-5" />
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="font-bold">{m.title}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">{m.text}</span>
              </span>
              {draftMode === m.value && <Check className="size-5 text-[#0B4F8A]" />}
            </button>
          ))}
        </TabsContent>
      </Tabs>

      <div className="flex gap-2">
        <Button size="lg" className="h-11 flex-1 text-base" onClick={save}>
          حفظ
        </Button>
        <Button size="lg" variant="outline" className="h-11 text-base" onClick={onCancel}>
          إلغاء
        </Button>
      </div>
    </>
  );
}
