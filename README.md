# Fantasy Basketball HQ

A forecasting and decision hub for two ESPN head-to-head points fantasy basketball leagues: a 12-team one-season league and a 10-team
keeper league. It answers the questions a manager has every day: *what move should I make today, is it actually likely to help, what
does next week look like, and which trade is worth sending?*

**Live site:** https://bball-hq-joe.vercel.app (password-protected: the leagues' data is private)

Built by Joe Tarantino with Claude (Anthropic's AI) as the engineering team. One rule runs the project: *a model change goes live only
through a test written down before it is run, and a test that fails changes nothing.*

---

## What it does

| Tab | What you see |
|---|---|
| **Decide** | Each league on one screen: today's recommended moves, at most two trades worth sending (with a ready-to-send message), and a short watch list |
| **My Team** | The GM's morning brief, this week's score and win chance, the roster day by day |
| **Matchup** | My team vs this week's opponent, day by day, with the forecast saved before each tip next to what happened |
| **Streaming** | The recommended pickups and every option compared: points this week, rest-of-season points, expected wins, likely to help |
| **Sunday Plan** | Next week's plan: returning players off IR on their ESPN return date, pickups within ESPN's limit and my own cap |
| **Trades** | Trade Lab (any deal through the full season and playoff simulation), trade ideas and an upgrade finder |
| **Power Rankings / Projected / League** | Team strengths and weaknesses, the projected standings, playoff and title odds, pickup grades |

**One move engine.** Every tab, and the AI GM's brief, reads the same function for moves, so they cannot disagree. A move is recommended
only if it is at least 65% likely to add expected wins (this week's matchup plus the simulated rest of the season), after a small cost per
pickup, and only within the league's pickup limit (read from ESPN's settings and schedule, never typed in).

## How it was built: AI agents

- **Claude Code (builder).** Wrote the ESPN sync (runs inside the owner's signed-in Chrome, read-only), the models, the season and playoff
  simulation, this page, the tools and the tests.
- **Scheduled agents (operations).** Every 30 minutes from 7 AM to midnight a task on the owner's Mac pulls both leagues, publishes the
  data, saves the day's forecasts, results and recommended moves, runs the self-check, scans for trades each morning and redeploys this site.
- **GM agent (judgment).** A Claude agent that rules on judgment questions (which move, which rule, which test), writes the morning brief
  from the hub's own numbers, and logs every decision. It never makes a move on ESPN: every add, drop and trade offer is made by hand.
- **Independent reviewers.** Changes to models and decision code get a fresh-eyes review by a separate model before they ship.

## Honest testing

- **Pre-registered tests.** About 25 so far. Method, data, cutoff dates, score and adoption rule are fixed *before* a test runs. A pass is
  adopted automatically and logged; a failure changes nothing and is logged the same way. Examples:
  - *Failed, not used:* a stat-model "edge" and a vacated-usage bump (both made forecasts worse), play rate in playoff-week strength.
  - *Adopted:* a measured week-to-week spread for win chances (then widened, because simpler past forecasts missed by more), a better
    chance-to-play rule for players with few recent games.
  - *Registered, running on data saved from now on:* whether "likely to help" should be measured in wins with week and season gains
    weighted separately, and when to stop suggesting same-day pickups.
- **Every recommendation is recorded** each day with the lineups it would start, and scored later against real results ("did it help,
  in points and in wins"), so the 65% bar can be checked for calibration.
- **Checks on every refresh:** 24 invariant checks (league ids never mixed, scores match ESPN, records match results, lineups legal, no move
  before the planning day, pickups within the limit, every tab renders). Around 190 automated tests run before any change ships.
- **Untested settings are labelled.** Trade acceptance, for example, is shown as an estimate until it has been tested against real offers.

## Technical notes

- Static site: one `index.html` (plain JavaScript, no framework) plus a small Vercel middleware that asks for the password and sets a
  90-day sign-in cookie, so the phone home-screen app stays signed in. Nothing is cached, so every open shows the latest version.
- **This repository holds only the website code.** League data, the sync, the models' data, the tools and the tests stay in a private
  project; the data is deployed straight to Vercel and is never committed here. The password lives only in Vercel's settings.
- Read-only on ESPN. The hub never makes a transaction and never sends a trade offer.

*Fantasy basketball analysis for fun. Not affiliated with ESPN or the NBA.*
