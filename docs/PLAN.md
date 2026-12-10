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
- Game state key in localStorage: `askme-game-v1`.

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

### Phase 4: Settings and choices
- [ ] **8. Settings and team profiles**
  - Settings button → dialog with two tabs: Teams and Game mode.
  - Each team profile: name, emoji avatar, player names (one per line). Saved in the browser; kept on "New game".
  - **Try it:** rename Team 1, pick an avatar, add 3 players, refresh — profile stays.
  - **Commit:** `Add settings and team profiles`
- [ ] **9. Four-choice game mode**
  - Every question has 4 options (1 correct). Options are shuffled.
  - Turns: teams take turns; the team in turn answers. Correct → points, wrong → shows the right answer, no points.
  - Game mode setting: "4 choices" (default) or "open answer" (old way).
  - **Try it:** pick a wrong option — red on it, green on the right one, score does not change, turn moves to the other team.
  - **Commit:** `Add four-choice mode with turns`

## Data
No database tables. Two kinds of items in `data/questions.ts`: Category (id, title, icon) and Question (points, question, answer, options — 4 items, the first is correct).

## Decisions needed
| Decision | Blocks |
|---|---|
| GitHub private or public | Milestone 5 |
| Final game name | Milestone 6 (nice to have) |
