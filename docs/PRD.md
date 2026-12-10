# PRD: Ask Me — Vehicles Q&A Website

## 1. Problem
People have many questions about vehicles: what kinds exist, what the brand logos and dashboard signs mean, and how to start and drive them.
- Today they search the web and get long, scattered, often English-only answers.
- There is no simple Arabic page that groups short, clear answers by topic.
- The owner wants one link they can share with friends and clients.

## 2. Users
| User | Who they are | Main need |
|---|---|---|
| Visitor | Anyone with the link, Arabic reader, mostly on a phone | Find a clear answer fast |
| Owner (admin) | The site owner | Add or change questions without breaking the site |

Not included: user accounts, comments, people asking new questions on the site.

## 3. What each user can do
**Visitor**
- See all 15 sections on the home page.
- Open a section and read its 5 questions.
- Tap a question to show or hide its answer.
- Search all questions by a word.
- Share the site link or a section link.

**Owner**
- Edit questions and answers in one data file, then publish.

## 4. Features
### First version
- **Content:** 15 sections × 5 questions = 75 questions, each with a short answer (2–5 sentences).
- **Sections** (proposed):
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
- **Display:** read mode — tap a question to open its answer (Accordion). (Default — see Open questions)
- **Language:** Arabic only, right-to-left layout.
- **Search:** one search box that filters questions across all sections.
- **Share:** a "copy link" button on each section page.
- **Design:** shadcn/ui components (Card, Accordion, Input, Button, Badge), works well on phones.
- **Hosting:** Vercel, free plan, public link. (Default — see Open questions)

### Later versions
- Quiz mode (multiple choice with a score).
- Images for brand logos and dashboard lights.
- English version.
- Visitors can suggest a new question.

## 5. Screens
1. Home: title, search box, grid of 15 section cards.
2. Section page: section name, 5 questions in an Accordion, copy-link button, back to home.
3. Search results (on the home page, below the search box).
4. Not found page.

## 6. Data
| Item | Key fields |
|---|---|
| Section | id (slug), title, short description, icon |
| Question | id, section id, question text, answer text |

All data lives in one file in the code. No database. No personal or sensitive data is stored.

## 7. Out of scope (first version)
- Accounts, login, admin panel.
- Database.
- Quiz mode, images, other languages.
- Legal or country-specific traffic rules.

## 8. Success (proposed)
| Goal | Measure | Target |
|---|---|---|
| Complete content | Questions published | 75 |
| Easy to share | Public link works on phone and computer | Yes |
| Fast | Page load on phone | Under 2 seconds |

## 9. Open questions
**Product**
- Read mode only, or also a quiz mode? (Default: read mode now, quiz later.)
- Is the section list above right, or should some sections change?
- Should car brand answers show real logo images? (Logos are trademarks; text only for now.)

**Launch**
- Hosting: Vercel (default) or GitHub Pages?
- GitHub repository: private or public? (Ask before pushing.)
- Do you want your own domain name later (for example askme.com)?
