# Iron Sharpens

"As iron sharpens iron, so one person sharpens another." (Proverbs 27:17)

A daily habit tracker for your phone with accountability partners. Your data stays on your phone. Reports go to your partners by text message, and they don't need the app.

## Put it on GitHub Pages

1. On github.com, create a new **public** repository named `iron-sharpens`.
2. Choose **Add file → Upload files** and upload everything in this folder, including the 4 images. Click **Commit changes**.
3. Go to **Settings → Pages**. Under "Branch," choose `main` and `/ (root)`, then click **Save**.
4. Wait a minute or two. The app will be at `https://YOUR-USERNAME.github.io/iron-sharpens/`.

## Install it on a phone

1. Open the link in Chrome on Android, or in Safari on iPhone.
2. Android: menu (⋮) → **Add to Home screen** / **Install app**. iPhone: Share → **Add to Home Screen**.
3. The first time it opens, the setup wizard runs.

## Daily use

1. **✓ Yes, made all goals** fills in every item for the day. Number items, such as weight, are set to your goal.
2. Change any item that wasn't a yes.
3. Tap **Save & Send**. Messages opens with the report addressed to your partners, and you tap Send. Missed items are listed first under ⚠️ MISSED.
4. You can save or edit any day up to 7 days back. After that the day locks, and a day with nothing saved is marked **Incomplete**.
5. Habits are grouped by the Symbiz Five F's: Faith, Family, Friends, Fitness, and Finance. Each one can be set for specific days or "times per week" (the app picks the days), with a time length. Today shows the total time planned.
6. **Book goals:** enter total pages and a finish date, and the app works out pages (and minutes) per reading day, recalculating as you go.
7. **Monthly overview:** on the History tab, pick a month and tap **Email to facilitator**. Your email app opens with the summary addressed to your Growth Ring facilitator (set in Settings). Private items and notes are not included.

## Files

1. `index.html`, `app.js`, `styles.css`: the app you use every day.
2. `setup.js`, `workouts.js`: the setup wizard and workout library. These load only during setup, so daily use stays light.
3. `exercises.js`: start/finish drawings for the Full-body strength workout, loaded when opened.
4. `manifest.json`, `sw.js`, and the 4 images: let the app install on a phone and work offline.

## Backups

All data is stored on the phone. Use **Settings → Save backup file** now and then, and **Restore backup** to move to a new phone.

Workout suggestions follow the CDC Physical Activity Guidelines and ACSM strength-training guidance. They are general fitness guidance, not medical advice.

## Request board

Settings → **Ideas & requests** lets anyone using the app suggest changes and vote yes or no on others' ideas, with the most popular on top. It's stored in a Google Sheet through a small Google Apps Script. See `apps-script/SETUP.md` to connect it.
