# Ask Me — Vehicles Quiz Game

A simple Arabic two-team quiz game about vehicles: 15 categories × 5 questions (100–500 points), played on one screen.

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
- All questions live only in `data/questions.ts`. Points are 100, 200, 300, 400, 500.
- Game state is in localStorage key `askme-game-v1`; no personal data anywhere.
- Original name and design: do not copy another quiz app's name, logo or look.
- GitHub remote uses SSH: `git@github.com:lawman66666-star/<repo>.git`.
