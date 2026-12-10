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
- **Teams:** two, fixed names "Team 1" and "Team 2" (in Arabic). Scores shown at the top of every screen.
- **Used questions:** a played question card turns grey and cannot be opened again.
- **Saved game:** score and used questions are kept in the browser, so a page refresh does not lose the game.
- **New game** button resets everything (asks "Are you sure?").
- **Language:** Arabic only, right-to-left.
- **Design:** shadcn/ui (Card, Button, Dialog, Badge). Works on phone, laptop and TV.
- **Hosting:** Vercel, free, public link.

### Later versions
- Timer, team names, helper cards, pictures with questions.

## 5. Screens
1. Home: game title, scores, grid of 15 category cards, "New game" button.
2. Category: 5 point cards (100–500), grey when used, back button.
3. Question: question text, "Show answer" button, then the answer and three buttons: Team 1 / Team 2 / No one.
4. Not found page.

## 6. Data
| Item | Key fields |
|---|---|
| Category | id (slug), title, icon |
| Question | id, category id, points, question, answer |
| Game state (in browser only) | team 1 score, team 2 score, used question ids |

No database. No personal data.

## 7. Out of scope (first version)
- Accounts, database, admin panel.
- Timer, helper cards, team names, pictures.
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
