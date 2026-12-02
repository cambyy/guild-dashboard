# Thrall Dressed · Guild Dashboard

Professions, levels, classes and achievements for the Thrall Dressed guild in WoW: Forever, read from the public Armory and refreshed every day.

## What's in here

| Path | What it does |
| --- | --- |
| `public/` | The website: `index.html`, `styles.css`, `app.js`, logo and fonts. |
| `api/data.js` | Serves the latest saved data to the page. |
| `api/refresh.js` | Reads every member's Armory page, saves the new data and records new achievements. |
| `lib/` | Helpers for reading the Armory and for storage. |
| `seed/` | Starting data (all history up to Nov 22, 2026) and the member list. |
| `vercel.json` | Runs the refresh daily at 05:55 UTC (9:55 PM Pacific). |

## What's new in v0.2

- **Spec** is now the talent tree with the most points spent. The Armory marks every tree with points in it as active, so v0.1 sometimes showed a minor tree (for example Holy instead of Retribution). The priest tree the Armory calls "Shadow Magic" is shown as Shadow. The included snapshot has the corrected specs; the next refresh updates everyone.
- The battleground breakdown on the PvP Leaderboard now opens as rows of the leaderboard itself, so Battleground lines up with the Character column and Games, Wins and Win % line up with the columns above. On phones, each battleground shows its wins and win % next to its name.
- Updating from v0.1: replace the project files and redeploy. No settings changes.

## What's new in v0.1

- The page now has three tabs: **Dashboard** (stats, achievements, classes, levels and a members list), **Professions** (coverage charts and the "Who has what" table) and **PvP Leaderboard** (ranked by PvP rank, then honorable kills). Links like `/#pvp` open a tab directly.
- The refresh also saves each character's race, active spec, PvP rank, honorable kills and battleground/arena games and wins, in `data/characters.json`. Until the first refresh after you deploy, the page uses a snapshot from Nov 28 (`seed/characters.json`).
- Games, wins and win % on the PvP tab come from each character's **Player vs Player** page on the Armory (`/character/{name}/pvp`), and clicking a player's row opens their per-battleground breakdown (click it again, or another row, to close it). Win % is rounded down, as on the Armory. If that page can't be read during a refresh, the character keeps their previous numbers.
- Updating from the first release: replace the project files with this version and redeploy. No settings or storage changes are needed. Press Refresh once afterwards (or wait for the daily run) to load everyone's PvP data.

## Set it up (about 20 minutes, no coding)

1. **GitHub**: create a free account at [github.com](https://github.com), then click **New repository**, name it `guild-dashboard`, and create it. On the new repository page, click **uploading an existing file**, drag in **everything inside this folder** (not the folder itself), and click **Commit changes**.
2. **Vercel**: sign up free at [vercel.com](https://vercel.com) with **Continue with GitHub**.
3. **Import**: in Vercel click **Add New → Project**, pick `guild-dashboard`, leave the settings as they are and click **Deploy**. You'll get an address like `guild-dashboard-xxxx.vercel.app`. The page already works at this point, showing the bundled data.
4. **Storage**: open the project, go to the **Storage** tab, click **Create → Blob**, give it any name, and connect it to the project (all environments). Vercel adds `BLOB_STORE_ID` to the project automatically; no token is needed.
5. **Secret**: go to the project's environment variables (**Settings → Environment Variables**, or **Settings → Environments → Production** in newer layouts) and add `CRON_SECRET` with a long random password (letters and numbers only). Save it somewhere; you'll use it once below. Also add `OFFICER_PASSWORD` with the password officers will use to add members.
6. **Redeploy**: go to **Deployments**, open the menu on the latest one, and choose **Redeploy** so the storage and secret take effect.
7. **Analytics** (optional): in the project, open **Analytics** and click **Enable**, then redeploy. Page views start showing within a day of visitors.
8. **First refresh**: visit `https://YOUR-ADDRESS/api/refresh?key=YOUR-CRON-SECRET` in your browser. After about 20 seconds you should see `"ok": true` and a list of characters read. Then open your dashboard and press **Refresh** in your browser.

That's it. From now on:

- **Daily refresh**: Vercel runs it automatically every night. On the free Hobby plan the exact time can drift within the hour.
- **Refresh button**: anyone can press it, but it only fetches new data if the last refresh was more than 30 minutes ago.
- **Changes go live automatically**: edit a file on GitHub and Vercel redeploys within a minute.

## Adding a new guild member

On the dashboard, click **+ Add member**, type the character's name (e.g. `Arnette Fizzlebeef`) and the officer password, and click **Add member**.

- **Checks first:** the site checks the password and looks the character up on the Armory. It refuses unknown names, characters in another guild, and anyone already on the roster.
- **Shows up straight away:** the member is saved, their professions are added, and a "joined the guild!" line appears in Guild Achievements. Then the page updates.
- **Password:** it lives in Vercel as `OFFICER_PASSWORD` (not in the code), so you can change it there at any time and redeploy.

Members can also still be added by editing `seed/members.json` on GitHub.

## If something isn't working

Open `https://YOUR-ADDRESS/api/health` in a browser. It checks the setup and lists any problems in plain words:

- **`storageConnected: false`**: connect the Blob store under **Storage**, then redeploy.
- **`storageWorks` starts with "no"**: the store is connected but saving failed. In the store's **Projects** tab, edit the connection and turn on **Add a read-write token env var to this connection**, then redeploy.
- **`cronSecretSet: false`**: add `CRON_SECRET` under **Settings → Environment Variables**, then redeploy.
- **`armoryStatus` isn't 200**: Blizzard didn't return the character page to Vercel's servers (they may be blocking them).
- **`armoryParsed` isn't ok**: the page loaded but its layout may have changed.

For more detail, open the project in Vercel, go to **Logs**, press Refresh on the dashboard, and look for lines from `/api/refresh`.

## Notes

- **Achievements**: level milestones are 10/20/30/40/50/60 and profession milestones are 75/150/225/300. They're counted only for characters seen in two refreshes in a row, so a newly added member doesn't flood the list. The "new" chip counts milestones from the latest refresh.
- **If the Armory blocks the refresh** or changes its page layout, the refresh stops without changing anything, and the dashboard keeps showing the last good data. Check the refresh link from step 7 to see the error.
- **Private dashboard**: in Vercel, **Settings → Deployment Protection** can require a password.
- **Official API**: when Blizzard adds WoW: Forever to its official API, `lib/armory.js` is the only file that needs to change.

Fan-made; not affiliated with Blizzard Entertainment. Redaction 10 font by MCKL, SIL Open Font License.
