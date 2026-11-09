SOLENARY v12 — NOVEMBER 9–13, 2026 DROP-FLOP HOTFIX

This update corrects the November 10–13 drop schedules, following the Cannon School email about the World Language rooms conference on November 12.

CORRECTED DROPS
Mon Nov  9: Six-block day — Social Studies Drop (unchanged)
Tue Nov 10: Day 1 — Math Drop
Wed Nov 11: Day 2 — Math Drop (E, F blocks only)
Thu Nov 12: Day 3 — World Language Drop
Fri Nov 13: Day 1 — World Language Drop (A, C blocks only)

The rotation remains unchanged, and the regular schedule resumes November 16.

INSTALL (FOR SOLENARY v12)
1. Open https://github.com/ripjuni757/solenary
2. In the repository root, upload these THREE files, replacing matching names:
   - cannon.js (updated date-specific drop definitions)
   - cannon.html (cache-busted cannon.js link)
   - changelog.html (dated release note)
3. Commit changes, check GitHub Pages deployment, then reload https://ripjuni757.github.io/solenary/cannon.html
4. Navigate to Nov 9–13 in US Planner and verify the drop labels.

If someone previously set PERSONAL day overrides in US Planner > Edit selected date, those account-specific overrides may take precedence over the new reference. Reset those days to the reference to see the corrected schedule.

You do not need SQL changes or to reconnect Google Calendar.
Do not overwrite an unrelated index.html or app.js file for this hotfix.
