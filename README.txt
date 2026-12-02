SOLENARY v13 — ASSIGNMENT TRACKER & STUDY PLANS

What's new in the Cannon US Planner (cannon.html):
- Assignment tracker with To do / Overdue / Completed / All tabs and a class filter.
- "New assignment" button (or press N) with a class picker and "Next class" due-date shortcuts.
- One-click delete with Undo, and "Clear completed".
- Progress bar for every assignment (slider or checklist steps), with on-track / behind status.
- Study-plan builder for quizzes, tests and exams (topics + understanding level -> dated sessions),
  and work plans for projects, presentations and assignments.
- "Today's prep" checklist that collects today's sessions from every plan.

INSTALL (FOR SOLENARY v13)
1. Open https://github.com/ripjuni757/solenary
2. Upload these files to the repository root, replacing matching names:
   - cannon.html, cannon.js, cannon.css, changelog.html
   - study-plan.js (NEW — required; cannon.html loads it)
3. Commit, wait for GitHub Pages to deploy, then reload https://ripjuni757.github.io/solenary/cannon.html

No SQL changes are needed. Progress, checklist steps and study plans are stored inside each
assignment's existing private task record (daymark_tasks), so row-level security is unchanged.
Existing assignments keep working; they simply start at 0% progress.
