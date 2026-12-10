# Build Plan: Ask Me — Vehicles Quiz Game

See [PRD.md](PRD.md) for what we build and why.

## How the pieces fit
| Part | Tool | What it does |
|---|---|---|
| Website | Next.js (App Router) + TypeScript | Pages and game logic |
| Design | Tailwind CSS + shadcn/ui | Cards, buttons, dialog |
| Questions | `data/questions.ts` | All 15 categories and 75 questions |
| Game state | Browser localStorage | Scores and used questions |
| Code storage | Git + GitHub (SSH) | History and backup (push only after asking) |
| Hosting | Vercel | Public link to share |

### Folders
```
app/              pages (home, category, question)
components/       game parts (scoreboard, cards)
components/ui/    shadcn/ui components
data/             questions.ts
lib/              game state helpers
docs/             PRD.md, PLAN.md
```

## Rules for the whole build
- Arabic only, `dir="rtl"`, Arabic font (Cairo).
- No database, no accounts, no secrets. Nothing to hide in `.env`.
- All questions live only in `data/questions.ts` (one file, no copies).
- Points are always 100, 200, 300, 400, 500.
- Game state key in localStorage: `askme-game-v1`. Old saved games must still load (fill missing fields with defaults).
- Design system from the swimming app: Tajawal font, colors only from the PRD design table, set once in `app/globals.css` (no new random colors).
- In `data/questions.ts`, the first option is always the correct one; the screen shuffles them.

## Milestones

### Phase 1: Setup
- [x] **1. Project setup**
  - Next.js + Tailwind + shadcn/ui, RTL layout, Arabic font.
  - **Try it:** open localhost, see an Arabic title on the right side.
  - **Commit:** `Set up Next.js with shadcn/ui and RTL`

### Phase 2: Game
- [x] **2. Questions data**
  - 15 categories × 5 questions with answers.
  - **Try it:** count = 75, every category has points 100–500 once.
  - **Commit:** `Add 75 vehicle questions`
- [x] **3. Home and category screens**
  - Scoreboard, 15 category cards, 5 point cards per category.
  - **Try it:** open any category and see 5 cards.
  - **Commit:** `Add home and category screens`
- [x] **4. Question screen and scoring**
  - Show question → Show answer → Team 1 / Team 2 / No one. Used cards turn grey. New game with confirm.
  - **Try it:** give 300 to Team 1, refresh — score stays; the card is grey and cannot open again.
  - **Commit:** `Add question screen and scoring`

### Phase 3: Launch
- [x] **5. Push to GitHub** (only after the owner says yes, and private or public)
- [x] **6. Publish on Vercel** — https://ask-me-alpha-five.vercel.app
- [ ] **7. Pilot:** play one full game with friends, note fixes.

### Phase 4: Settings, choices and new look
- [x] **7b. Swimming design system**
  - Tajawal font; theme colors in `app/globals.css` from the PRD design table.
  - Team 1 blue (#0B4F8A), Team 2 yellow (#FFC845).
  - **Try it:** home page looks like the swimming app (light blue page, blue buttons, Tajawal text) on phone and laptop.
  - **Commit:** `Apply swimming app design system`
- [x] **8. Settings and team profiles**
  - Settings button → dialog with two tabs: Teams and Game mode.
  - Each team profile: name, emoji avatar, player names (one per line). Saved in the browser; kept on "New game".
  - **Try it:** rename Team 1, pick an avatar, add 3 players, refresh — profile stays.
  - **Commit:** `Add settings and team profiles`
- [x] **9. Four-choice game mode**
  - Every question has 4 options (1 correct). Options are shuffled.
  - Turns: teams take turns; the team in turn answers. Correct → points, wrong → shows the right answer, no points.
  - Game mode setting: "4 choices" (default) or "open answer" (old way).
  - **Try it:** pick a wrong option — red on it, green on the right one, score does not change, turn moves to the other team.
  - **Commit:** `Add four-choice mode with turns`
- [x] **10. Publish the update**
  - Push to GitHub; Vercel updates the same link.
  - **Try it:** open https://ask-me-alpha-five.vercel.app on a phone; old saved game still opens without errors.
  - **Commit:** (no new code; push only)

### Phase 5: More questions, no repeats
- [x] **11. Open Trivia questions** — 5 new categories (25 questions) translated from opentdb.com (CC BY-SA 4.0). Full list for review: `docs/opentdb-questions-ar.md`.
- [x] **12. Question rotation**
  - A category may hold more than one question per points value. A second set of 100 questions was added (200 in total).
  - Each new game picks, for every category and points value, a question not played before. Played questions are kept in `seen` in localStorage; when a slot runs out, it starts over.
  - Old saves still load: a game in progress keeps its questions.
  - **Try it:** answer a question, start a new game — that slot shows a different question.
  - **Commit:** `Rotate questions between games and add a second question set`

### Phase 6: Quick round, live questions (owner chose "quick round only" and "machine translation")
- [x] **13. Start page and quick round**
  - Start page: game name, both teams, question source switch, Start button, who starts.
  - Each game = 5 random questions from the bank (200). Teams take turns; the starting team swaps each game. 1 point per correct answer.
  - "Question 2 of 5" with a progress bar. Answers are shuffled for every game. A wrong answer shows the right one before "Next".
  - Result screen: winner, the 5 questions with ✓/✗, "Play again" and "Home". The category board was removed.
  - **Try it:** play three games in a row — new questions, new answer order, wrong answer shows the right one.
- [x] **14. No repeats** — questions shown are kept in `seen` (localStorage); a new game only picks unseen ones. Starts over when fewer than 5 are left (after 40 games).
  - **Try it:** play ten games in a row — no question comes back.
- [x] **15. Live questions + backup**
  - Source "Live questions": 5 vehicle questions from opentdb.com (category 28, session token = no repeats), machine-translated to Arabic by MyMemory (free). The English original is shown under the translation.
  - The site allows 1 request every 5 seconds: the token is fetched when "Live" is picked, and a 429 reply waits and retries.
  - If opentdb cannot be reached, the game uses your own questions and shows a yellow notice. If translation fails, questions stay in English with a notice.
  - **Try it:** airplane mode → Start with "Live" → the game starts with your questions and a notice. Switch sources — both work.
- [x] **16. AI questions** — third source on the start screen ("أسئلة الذكاء الاصطناعي").
  - Server route `app/api/ai-questions/route.ts` calls OpenRouter free models (owner asked for free models) with the key from `OPENROUTER_API_KEY`. The key never reaches the browser.
  - Race: ask `meta/muse-ember-1.1:free` first; if it fails or takes over 15 s, also ask `nvidia/nemotron-3.5-super-vl:free`; use the first good answer.
  - 6 Arabic questions are asked (1 spare), one per random category; the first option is correct; 5 are used.
  - Broken-text filter: a question is dropped if it mixes Arabic and Latin letters in one word (e.g. "هيundai"), uses other scripts (e.g. Japanese), has a broken character (�), or leaks markup (`/type`, `{}`); question and answer must contain Arabic. Fewer than 5 clean questions counts as a failure.
  - No repeats: the last 15 AI questions (`aiSeen` in localStorage) are sent as "do not repeat". (60 made the model spend its whole thinking budget and return an empty reply.) `reasoning: {effort: "low"}` keeps answers fast (about 6–12 s).
  - Simple guard: 1 request per 5 seconds per device. Free models: no cost, but about 50 requests per day for the whole key (shared by all players); quality is lower than paid models.
  - Superseded by milestone 17: errors now show an error face instead of falling back silently.
  - `GET /api/ai-questions` answers `{enabled}` (never the key); when false, the AI card is greyed out with "متاح عند تشغيل اللعبة على جهازك فقط". The owner later added the key on Vercel themself, so the public link has AI questions too (a new deploy is needed after changing the variable).
  - **Setup:** `.env.local` on the computer (ignored by git) and the same variable in Vercel → Settings → Environment Variables.
  - **Commit:** `Add AI questions source via OpenRouter`
- [x] **17. AI mode on any topic** — the player types any topic and taps "اسألني!".
  - The topic (max 60 characters, one line) is sent with the hidden instructions; blank = vehicles. Odd or tiny topics (a street, a family's team): the AI asks about the nearest well-known thing and must not invent facts. Text inside the topic is treated as a topic, not as an order.
  - Hidden instructions: 6 questions exactly (1 spare for the filter), 4 options each, the first correct, Arabic, JSON only in the game's shape, no `"` inside texts. The game shows 5 and shuffles the options, so the right answer moves on each question.
  - Three faces: loading ("جارٍ كتابة أسئلتك…" with the topic), error (friendly message, "حاول مرة أخرى", "العب بأسئلتي بدلًا منها", "تغيير الموضوع", and the status code in small text), and messy reply (code fences, extra text, trailing commas, a bare list, or one broken question are all read; if nothing can be read → error face). The game never crashes.
  - Error codes: no-key 503, too-fast 429, daily-limit 429, bad-output 502, upstream 502, timeout 504, network / timeout in the browser.
  - **Try it:** two different topics → different questions; an odd topic → the AI still tries; 5 AI games in a row; one live game still works; the key is in no tracked file.
  - **Commit:** `AI mode: topic box, loading face and error face with Try again`
- **Commit:** `Start page, 5-question rounds without repeats, live questions with offline backup`

## Data
No database tables. Two kinds of items in `data/questions.ts`: Category (id, title, icon) and Question (points, question, answer, options — 4 items, the first is correct).

## Decisions needed
| Decision | Blocks |
|---|---|
| GitHub private or public | Milestone 5 |
| Final game name | Milestone 6 (nice to have) |
