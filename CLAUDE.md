# Ask Me — Vehicles Quiz Game

A simple Arabic two-team quiz game about vehicles: each game is 5 random questions, teams take turns, played on one screen.

- What and why: [docs/PRD.md](docs/PRD.md)
- Build steps: [docs/PLAN.md](docs/PLAN.md)

## Stack and folders
Next.js (App Router, TypeScript) + Tailwind + shadcn/ui. Hosted on Vercel. No database.
`app/` pages · `components/` game parts · `components/ui/` shadcn · `data/questions.ts` all questions · `lib/` game state.

## How to work
1. One milestone at a time.
2. Plan before you build, and get the user's OK.
3. After each milestone: check its "Try it" step, explain the changes in simple Arabic, commit, and tick it in PLAN.md. Push to GitHub only after asking the user.
4. Never change docs/PRD.md without asking the user.

## Rules from the plan
- Arabic only, right-to-left (`dir="rtl"`).
- Own questions live only in `data/questions.ts` (the points field is kept only as a difficulty label). Each question has 4 options; the first is correct.
- Live questions come from opentdb.com (1 request per 5 seconds) and are translated by MyMemory; if either fails, fall back to own questions or English and tell the player. Code: `lib/live-questions.ts`.
- AI questions: only the server route `app/api/ai-questions/route.ts` may use `OPENROUTER_API_KEY`. Never put the key in client code, in git, or in chat.
- Game state (round, team profiles, mode, source, seen questions) is in localStorage key `askme-game-v1`; old saves must still load. Player names are never sent anywhere; only question text goes to the translation service.
- Design system from the swimming app: Tajawal font, blue #0B4F8A, cyan #19B5C9, yellow #FFC845, text #0E2A3F. Colors live in `app/globals.css`; see the table in docs/PRD.md.
- Original name and design: do not copy another quiz app's name, logo or look.
- GitHub remote uses SSH: `git@github.com:lawman66666-star/<repo>.git`.
