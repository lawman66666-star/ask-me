# PRD: Ask Me — Vehicles Quiz Game

A simple team quiz game about vehicles, played on one screen. Original name and design (same game style as popular Arabic team quiz apps, but no copied name, logo or look).

## 1. Problem
Friends and families like team quiz games, but there is no simple free Arabic game about vehicles (types, brands, signs, how to drive them). The owner wants one link they can share.

## 2. Users
| User | Who they are | Main need |
|---|---|---|
| Host | The person holding the phone or laptop | Run the game with few taps |
| Players | Two teams in the same room | Answer out loud and see the score |
| Owner | The site owner | Change questions easily |

Not included: accounts, online play between different devices.

## 3. What each user can do
**Host**
- See 15 categories and pick one.
- See its 5 questions as point cards (100–500) and pick one.
- Show the question, then tap "Show answer".
- Give the points to Team 1, Team 2, or no one.
- Start a new game (scores back to 0).

**Players**
- Answer out loud and watch the score.

**Owner**
- Edit questions in one data file, then publish.

## 4. Features
### First version
- **Content:** 15 categories × 5 questions = 75 questions. Each has a question, a short answer, and points (100, 200, 300, 400, 500 — easy to hard).
- **Categories:**
  1. Passenger cars
  2. Car brands and logos
  3. Motorcycles
  4. Trucks
  5. Buses
  6. Electric and hybrid vehicles
  7. Engines and how they work
  8. Starting and driving a vehicle
  9. Dashboard warning lights
  10. Gearboxes (manual and automatic)
  11. Tires and brakes
  12. Maintenance
  13. Safety systems
  14. Heavy equipment (loaders, cranes, tractors)
  15. Emergency and special vehicles
- **Teams:** two. Scores shown at the top of every screen.
- **Settings button** (added after launch, owner's request):
  - **Team profiles:** each team has a name, an emoji avatar and a list of player names. Kept when a new game starts.
  - **Game mode:** "4 choices" (default) or "open answer".
- **4 choices mode:** every question shows 4 options (1 correct, shuffled). Teams take turns; the team in turn answers. Correct → it gets the points. Wrong → the right option is shown, no points. Then the turn passes to the other team.
- **Open answer mode:** the first-version flow (show answer, then pick Team 1 / Team 2 / No one).
- **Used questions:** a played question card turns grey and cannot be opened again.
- **Saved game:** score and used questions are kept in the browser, so a page refresh does not lose the game.
- **New game** button resets scores, used questions and turn (asks "Are you sure?"). Team profiles and game mode stay.
- **Language:** Arabic only, right-to-left.
- **Design:** shadcn/ui (Card, Button, Dialog, Badge, Tabs, Input). Works on phone, laptop and TV.
- **Design system** (owner's request): the same look as the owner's swimming app ("Swimming Champions Center"):

  | Token | Value | Used for |
  |---|---|---|
  | Font | Tajawal | All text |
  | Primary blue | #0B4F8A | Main buttons, point cards, Team 1 |
  | Cyan | #19B5C9 | Focus rings, selected items |
  | Yellow | #FFC845 | Team 2 |
  | Text | #0E2A3F | Main text |
  | Muted text | #4A6275 | Small notes |
  | Page background | #F2F8FB | Page |
  | Border | #D6E6EF | Cards, inputs |
  | Success | #0F7B4F on #D7F2E4 | Correct answer |
  | Error | #B3261E | Wrong answer |
  | Corners | 12–16px | Buttons, cards |
- **Hosting:** Vercel, free, public link.

- **Quick round** (owner request, replaces the category board): start page with the game name, a question source switch ("My questions" / "Live questions" / "AI questions") and a Start button. Each game is 5 random questions; "Question 2 of 5" is shown; answers are shuffled every game; a wrong answer shows the right one before moving on; teams take turns and the starting team swaps each game; 1 point per correct answer.
- **No repeats:** a question is not shown again until all others have been shown.
- **Live questions:** from Open Trivia (vehicles), machine-translated to Arabic with the English original shown. **Backup:** if it cannot be reached, the game uses own questions and tells the players.

- **AI questions** (third source): an AI model writes 5 new Arabic questions per game through the website server; falls back to own questions if unavailable.

### Later versions
- Timer, helper cards, pictures with questions.

## 5. Screens
1. Start: game name, teams, question source switch, Start button.
2. Question: "Question N of 5", whose turn it is, the question, 4 options (or "Show answer" in open mode), then the result and a "Next" button.
3. Result: winner, the 5 questions with right/wrong, "Play again" and "Home".
4. Settings: two tabs — Teams (name, avatar, players) and Game mode.
5. Not found page.

## 6. Data
| Item | Key fields |
|---|---|
| Category | id (slug), title, icon |
| Question | points, question, answer (explanation), 4 options (first is correct) |
| Game state (in browser only) | scores, used question ids, whose turn, team profiles, game mode |

No database. Player names stay only in the browser of the device that plays; nothing is sent anywhere.

## 7. Out of scope (first version)
- Accounts, database, admin panel.
- Timer, helper cards, pictures.
- Playing from two different devices.

## 8. Success (proposed)
| Goal | Measure | Target |
|---|---|---|
| Complete content | Questions published | 75 |
| Easy to play | Taps from question to score | 3 or fewer |
| Easy to share | Public link works on phone and laptop | Yes |

## 9. Open questions
- Game name: "Ask Me" for now — choose a final Arabic name?
- GitHub repository: private or public? (Ask before pushing.)
