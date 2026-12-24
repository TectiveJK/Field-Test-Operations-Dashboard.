# Field Test Operations Dashboard

[![CI](https://github.com/TectiveJK/Field-Test-Operations-Dashboard./actions/workflows/ci.yml/badge.svg)](https://github.com/TectiveJK/Field-Test-Operations-Dashboard./actions/workflows/ci.yml)

**Current version:** `0.2.57`

## Open the app

**[Open Field Test Operations Dashboard](https://tectivejk.github.io/Field-Test-Operations-Dashboard./)**

That is the live GitHub Pages app (**0.2.57** after you publish). GitHub `main` and Origin are on the same commit after `git push github main`. Sign in with your **@tective.nl** Google Workspace account. Personal Gmail is refused. Use it in a desktop browser, or in **Safari** on iPhone / iPad (Share → Add to Home Screen). The header shows `v0.2.57`. Today and Reports ship **Last field report** as **UV Field 8 · 04 Dec 2026 · Lorenzo · 12 pass / 0 observations / 0 fail of 12 scored · overall Pass** (ReFly-007, Hive-004, GCS-004, AprilTag) from `Field Test Report _ 04th Dec 2026.docx`. An older reporter campaign already on the laptop or iPhone (19 Nov Unmanned Valley / Field 10) is replaced on load. A later field day still wins if you import a newer report. Last successful `.deb` names are the four Jenkins packages currently saved in that SIM app (`mission-planner_1.0.0+92a96e6-b100_amd64.deb`, `skycommand-db_1.0.0+0b42dc1-b4_amd64.deb`, `tective-simulator_0.1.0+92a96e6.b100_amd64.deb`, `web-ground-control_0.0.1-0b42dc1.deb`). **GNSS denied logs** sits after Deploy with the GNSS_Denied_Flight_Log.xlsx campaign (65 flights, 641 min). Import a field-test PDF or Word file to add GNSS-denied minutes and hours to that window and to replace Last field report on Today (the 4 Dec 2026 GNSS-denied precision landing report: 12 flights, 43.5 min on ReFly-007 at UV Field 8). **Networking** sits between GNSS denied logs and Reports with IBB, Skyfence and Agri tabs (the workbook sheets): each tab shows only that family’s ReFlies (name, Jetson IP, gimbal IP, Silvus IP), SkyHives and tracking antennas. Agri `refly-001` uses DoodleLabs in the Silvus column. A save of **Last successful artifacts** in SIM is copied onto Today and Tests together within a second while that app is running on this computer, then shared with the iPhone. **Reports** reads the Linux reporter Export Report PDF (the `23-Oct-2026.pdf` Chromium format) and Share text. A PDF you import stays on Today even if a smaller Share paste was stamped today. Every page has **Export PDF**; Reports writes all pages into one file. If the iPhone home-screen copy looks old, open the `?ftod=0.2.57` Safari link under iPhone / iPad.

Daily command center for Tective field-test operations. Built for a Field Test Engineer / Operator working with **SkyCommand**, **SkyHive**, **PX4**, **QGroundControl** and **ReFly**.

This hub does **not** invent a test day. It only shows records that already exist in the Tective apps:

| This hub | Source |
| --- | --- |
| **Plan** | [Upcoming flights & tests](https://tectivejk.github.io/Upcoming-Test-Flights/) live board. Add, edit or remove flights and tests here; that board updates. |
| **Fleet / Deploy** | [Hardware locator](https://tectivejk.github.io/Updating-hardware/) company list (airframes, hive, rotator, batteries) plus [Drone Flight Test Reporter](https://tectivejk.github.io/drone-flight-test-reporter/) equipment names. Locations are read from and written to that same list, so Fleet and the locator stay in sync. |
| **Tests** | Field flights from [Drone Flight Test Reporter](https://tectivejk.github.io/drone-flight-test-reporter/) plus the [SIM Flight Testing](http://127.0.0.1:43147/) catalog (Gitea: [sim-testing-app](https://git.tective.nl/JohnKokotinis/sim-testing-app)), last run including missions after SIM-20, and `.deb` artifact names |
| **Issues / reports / runs** | Fail flights from the latest [Drone Flight Test Reporter](https://tectivejk.github.io/drone-flight-test-reporter/) campaign, and FAIL / BLOCKED missions from the last [SIM Flight Testing](http://127.0.0.1:43147/) run. That snapshot is shared between laptop and iPhone. Maintenance Assistant still has none stored. |
| **Networking** | Networking_Convention_Overview.xlsx ReFly Jetson / gimbal / Silvus IPs, SkyHives and tracking antennas, shown as IBB, Skyfence and Agri tabs. That workbook is the source; this hub does not invent addresses. |

This app does **not** replace the existing tools. It connects them into one workspace so you can open it in the morning and immediately answer:

1. **What problems are still unresolved?**
2. **What should we test next?**

It is a responsive web app for **iPhone**, **iPad** and **Linux**. After the first load it works **offline**, so you can record results on the range without internet.

## Repositories

The same codebase lives in two places. They are in sync at `0.2.57` after you publish. Publish later Origin commits with `git push github main`.

| Copy | URL | Role |
| --- | --- | --- |
| **Live app** | https://tectivejk.github.io/Field-Test-Operations-Dashboard./ | GitHub Pages site |
| **GitHub** | https://github.com/TectiveJK/Field-Test-Operations-Dashboard. | Public source of truth, CI, Pages |
| **Origin** | https://cursor.com/codebase/john-kokotinis/field-test-dashboard | Private Cursor copy |

Origin visibility is **private**. Change that in settings on the browse page.

A push to GitHub `main` builds the static app and publishes the `gh-pages` branch.

## Why this exists

Five tools already cover reporting, maintenance, planning, simulator testing and hardware locations:

| Area | Tool | What this hub uses from it |
| --- | --- | --- |
| Reporting | [Drone Flight Test Reporter](https://tectivejk.github.io/drone-flight-test-reporter/) | Equipment list (ReFly / SkyHive / rotator / packs) and the latest multi-flight report (flights, overall result, Fail items). Import the Export Report PDF, Share text, or JSON on Reports. A save in the same laptop browser is read within a second. |
| Maintenance | [Drone Maintenance Assistant](https://tectivejk.github.io/drone-maintenance-assistant/) | Fleet, faults and inspections if that app has any. It currently stores none. |
| Planning | [Upcoming flights & tests](https://tectivejk.github.io/Upcoming-Test-Flights/) | The live shared board. This hub reads it and can add, edit or remove flights and tests. That app is not modified. |
| Simulator testing | [SIM Flight Testing](http://127.0.0.1:43147/) ([Gitea](https://git.tective.nl/JohnKokotinis/sim-testing-app)) | The SkyCommand simulator catalog (SIM-01–SIM-20 plus later missions from the last scored run), FAIL / BLOCKED items, and the four Jenkins `.deb` names from **Last successful artifacts** (`mission-planner`, `skycommand-db`, `tective-simulator`, `web-ground-control`). A save there is copied onto this hub immediately and shared with the iPhone. |
| Locations | [Hardware locator](https://tectivejk.github.io/Updating-hardware/) | Live company list. Change a location here or in the locator; both apps update. |

The operations dashboard is the home screen for the day, with the other modules sharing the same records.

## Modules

| Screen | What you use it for |
| --- | --- |
| **Today** | GO / CONDITIONAL / NO-GO, **Last field report** (latest field day: UV Field 8 4 Dec 2026 after the Word import — 12 GNSS-denied Pass flights, Lorenzo, ReFly-007 / Hive-004 / GCS-004 / AprilTag), **Last SIM run** (score and `.deb` names), open issues, **What should we test next?** with **Edit title**, **Add flight** / **Add test**, **Test history** of Done items after their day, skipped items carried into that list, **Latest results** from every scored SIM mission (latest result per case, including SIM-01–SIM-20 after a short retest) and today’s field flights, daily summary, fleet snapshot, **Export PDF** of this page |
| **Plan** | Shared Upcoming board. **Add flight** / **Add test**, edit or remove, and mark Planned / In progress / Done / Skipped. Below that, **What should we test next?** lists skipped / retest items that are not still on the Upcoming board. **Export PDF** of this page. |
| **Tests** | Field flights from Drone Flight Test Reporter plus the SIM Flight Testing catalog. Record a run here if you want it on this hub. **Export PDF** of this page. |
| **Fleet** | Aircraft, hive, rotator and batteries from the Hardware locator list. **Update location** / **Add hardware** writes that company list. Airframes also show available / under test / grounded. **Export PDF** of this page. |
| **Issues** | Bug tracker: id, severity, drone, build, steps, expected vs actual, assignee, retest. Fail items from the latest field report and FAIL / BLOCKED from the last SIM run. Failed SIM tests on this computer also show the matching log from `px4-sim-docker/multi-drone`, with a **Download** button next to each file. **Export PDF** of this page. |
| **Deploy** | Pre-departure checklist with live locations; **Update location** on aircraft, packs and rotator. **Export PDF** of this page. |
| **GNSS denied logs** | GNSS_Denied_Flight_Log.xlsx totals window (flights / minutes / hours), a green 0–100 h bar above hours, and airframe totals. The bar shows how many GNSS-denied hours are still needed to reach 100 h. **Import field test report** (PDF or Word) adds those minutes and hours, and writes the same file to Last field report on Today. **Export PDF** of this page. |
| **Networking** | IBB / Skyfence / Agri tabs (same sheets as Networking_Convention_Overview.xlsx). Each tab lists only that family’s ReFly name, Jetson IP, gimbal IP and Silvus IP, plus SkyHives (Boardcom, spoiler, Silvus, genset) and tracking antennas (Retrack / Silvus). Search within the selected family. Agri radio is DoodleLabs. **Export PDF** of the open tab. |
| **Reports** | Flight-report index, **Import field report** (Share paste, Print PDF, Word field test report, or JSON), evidence organizer (ULog / QGC / pcap names). Matched SIM logs on this computer have a **Download** button. **Export PDF** writes **every page** into one file. |

A failed simulator or field run can create an issue, keep the ULog against that drone and build, show on Today as an outstanding retest, and later be compared with the next Jenkins build.

When SIM Flight Testing is running on this computer (`http://127.0.0.1:43147/`), every scored SIM mission (latest result per case across runs) is copied into Today Latest results, Issues, Tests and Reports. A short retest does not hide SIM-01–SIM-20. Saving **Last successful artifacts** updates Today and Tests on this hub within a second. This hub then publishes that snapshot to the shared list, so the iPhone receives it. The latest [Drone Flight Test Reporter](https://tectivejk.github.io/drone-flight-test-reporter/) campaign is copied when you open this hub on the laptop in the same browser as that app, and when you import a Share paste, Print PDF, or Word field test report on Reports or GNSS denied logs. The hub keeps its own copy, so **New Report** in the reporter app does not wipe Today. Last field report on Today and Reports is the **latest field day**. The shipped campaign is **UV Field 8 · 04 Dec 2026 · 12 pass · overall Pass** from the Word field test report. An older save already in the browser (19 Nov Unmanned Valley / Field 10) is replaced when you open `v0.2.57`.

Hardware locations use the same Google Sheet the locator app writes. **Update location** on Fleet or Deploy, or **Add hardware** on Fleet, and the locator app shows it. Change a location in the locator and Fleet updates. On GitHub Pages they also share a same-origin cache, so the other tab updates immediately. **Out of service** is shown as grounded.

## Shared records

Every module uses the same objects. That is the foundation for adding more later without duplicating data.

| Record | Holds |
| --- | --- |
| **Drone** | Id, family (ReFly IBB / SF, SkyHive, rotator, battery), status, hardware, location, holder, gimbal, parameters, current build |
| **SoftwareBuild** | Jenkins number, PX4, SkyCommand (`web-ground-control`), SkyHive (`skycommand-db`), GCS (`mission-planner`), autonomy-node (`tective-simulator`) |
| **TestCase** | Numbered steps, mission type, field / simulator |
| **TestRun** | Result (pass / fail / blocked / not-run / aborted / observations), measurements, links to drone + build + issues + evidence |
| **Issue** | Unique id, severity, reproduce steps, expected vs actual, retest result |
| **FlightReport** | Test-day summary linking runs and airframes |
| **Evidence** | ULog, QGC screenshot, Wireshark, video or note, tied to drone, run, build and issue |

## Features that matter in the field

- Automatic **daily summary**: completed tests, failures, open issues, remaining plan, grounded airframes
- **Evidence organizer**: attach a filename on the pad even when you cannot upload the file
- **Test comparison**: two runs of the same mission, including result, configuration and measurements (manual entry now; ULog parsing later)
- **Update location** on Fleet and Deploy writes the company Hardware locator list. The locator app updates too, and a location change in the locator shows on Fleet. Fleet shows every locator item, not only airframes.
- **Company SSO**: only `@tective.nl` Google Workspace accounts. Sign out is in the sidebar. After the first sign-in the device stays signed in for 14 days, including offline on the range.
- **Networking**: IBB, Skyfence and Agri tabs from Networking_Convention_Overview.xlsx — 83 ReFlies, 13 SkyHives, 14 tracking antennas, one family at a time. Search by name or IP inside the selected tab.
- **Laptop and iPhone share one live copy** of hub ticks, issues, the latest field report, the last SIM run, and SIM `.deb` artifact names. Hardware locations already use the locator list. **Add flight** / **Add test** on Plan writes the Upcoming board, so that app sees it too. Leave SIM Flight Testing running on the laptop. A scored run or a **Last successful artifacts** save is copied onto this hub immediately, then the phone picks it up. After a reporter save, open this hub on the laptop, or import the Share text / Print PDF on Reports.
- **Reset to source apps** reloads Reporter equipment and the latest field report, Hardware locator locations, the SIM catalog, the Upcoming flights board, and the last shared SIM FAIL / BLOCKED items. It does not invent a test day.
- **Export PDF** on Today, Plan, Tests, Fleet, Issues, Deploy, GNSS denied logs and Networking writes that page. **Export PDF** on Reports writes all nine pages.
- Header **weather** for the Delft site: condition, °C, wind m/s and gusts from Open-Meteo. **More** opens the official KNMI forecast in a new tab. Last reading is kept for offline.

## Clone from GitHub

The GitHub repo name ends with a period, so the clone URL has two dots before `git`.

```bash
git clone https://github.com/TectiveJK/Field-Test-Operations-Dashboard..git
cd Field-Test-Operations-Dashboard.
npm install
npm run dev
```

Open http://127.0.0.1:43180

On this computer, if Google SSO is not connected, use **Continue as local preview**. That path is blocked on the live GitHub Pages site.

## Company sign-in

The live app opens only after Google sign-in as a Tective Workspace user (`@tective.nl`). Personal Gmail is refused. The Google ID token is checked (signature, audience, issuer, expiry, verified email, and hosted domain `tective.nl`). Sign out is in the sidebar. After the first sign-in the device stays signed in for 14 days, including offline on the range.

On this computer (`npm run dev`), if Google is not connected, use **Continue as local preview**. That button is not on the live GitHub Pages site.

### Connect Google (one-time)

Stay signed in as `@tective.nl`. The Cloud project must belong to the **tective.nl** organization so **Internal** is available.

1. Open [Google Auth Platform → Audience](https://console.cloud.google.com/auth/audience). If it says **Google Auth Platform not configured yet**, click **Get started**.
2. App name: `Field Test Operations Dashboard`. Support and developer emails: your `@tective.nl` address. Audience: **Internal**. Create / Finish.
3. Left menu **Clients** → **Create client** → **Web application**. Name: `FTOD GitHub Pages`.
4. Authorized JavaScript origins (no trailing slash):
   - `https://tectivejk.github.io`
   - `http://127.0.0.1:43180`
5. Authorized redirect URIs (trailing slash required; the GitHub path ends with `Dashboard.` then `/`):
   - `https://tectivejk.github.io/Field-Test-Operations-Dashboard./`
   - `http://127.0.0.1:43180/`
6. **Create**. Copy the **Client ID** only (ends with `.apps.googleusercontent.com`). This app does not use a client secret.

### Where the Client ID goes

Put it in **GitHub**, as a repository secret. Not in a file in this repo, and not in chat.

1. Open [https://github.com/TectiveJK/Field-Test-Operations-Dashboard./settings/secrets/actions](https://github.com/TectiveJK/Field-Test-Operations-Dashboard./settings/secrets/actions)
2. **New repository secret**
3. Name (exactly): `GOOGLE_CLIENT_ID`
4. Value: the Client ID from Google
5. **Add secret**

Adding the secret does not publish by itself. Pages must build again (`git push github main`, or **Run workflow** on [pages.yml](https://github.com/TectiveJK/Field-Test-Operations-Dashboard./actions/workflows/pages.yml) after `0.2.57` is on GitHub `main`).

The Pages files are still a public static site. This gate stops the browser UI for anyone who is not signed in as `@tective.nl`. It does not hide the built files on GitHub.

## Clone from Origin

Private Cursor copy. Origin CLI docs: https://cursor.com/docs/origin/cli

```bash
# Install the Origin CLI
curl -fsSL https://downloads.cursor.com/origin/install.sh | sh

# Sign in (also sets up git credentials)
origin auth login

# Clone the repository
origin repo clone john-kokotinis/field-test-dashboard
```

If `origin` is not found after install, persist `~/.local/bin` on PATH:

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

Then:

```bash
cd field-test-dashboard
npm install
npm run dev
```

### Publish Origin commits to GitHub Pages

This is the path that works from an Origin clone. Add the GitHub remote once, then push `main`:

```bash
cd ~
cd field-test-dashboard
git remote add github https://github.com/TectiveJK/Field-Test-Operations-Dashboard..git
git push github main
```

If the `github` remote already exists, run this **inside the clone** (not from `/` or `~`). The branch is `main`, not `master`. If `ls` shows `Field-Test-Operations-Dashboard.` instead, `cd` into that folder:

```bash
cd ~
cd field-test-dashboard
git fetch origin
git checkout main
git pull origin main
git push github main
```

If `git checkout main` fails because this copy only has `master`:

```bash
git fetch origin
git checkout -B main origin/main
git push github main
```

GitHub no longer accepts an account password for `git push`. If the prompt asks for a password and then prints `Invalid username or token`, use a personal access token or SSH. Do not type the GitHub website password.

**HTTPS token:** at https://github.com/settings/tokens create a **classic** token with **`repo` and `workflow`** (Generate new token (classic)). `workflow` is required because this repo updates `.github/workflows/pages.yml`. Without it GitHub rejects the push:

`refusing to allow a Personal Access Token to create or update workflow ... without workflow scope`

Git still labels the prompt `Password` — paste the token there, not the GitHub website password. The token starts with `ghp_`. Username is `TectiveJK` (not the email). If a previous password is stored, or the old token lacked `workflow`, update that token (or make a new one) and clear the stored password first:

```bash
printf "protocol=https\nhost=github.com\nusername=TectiveJK\n\n" | git credential reject
```

Then:

```bash
git remote set-url github https://TectiveJK@github.com/TectiveJK/Field-Test-Operations-Dashboard..git
git push github main
```

**SSH:** only if this PC already has a key on https://github.com/settings/keys. `Permission denied (publickey)` means it does not — switch back to the HTTPS token remote above, or create a key, add the `.pub` file on that GitHub page, then:

```bash
git remote set-url github git@github.com:TectiveJK/Field-Test-Operations-Dashboard..git
ssh -T git@github.com
git push github main
```

If GitHub rejects the push (`fetch first`), GitHub has a commit this clone does not. Pull it, then push:

```bash
git fetch github
git merge github/main
git push github main
```

GitHub Actions then publishes https://tectivejk.github.io/Field-Test-Operations-Dashboard./

From a GitHub clone, after Origin has newer commits:

```bash
git remote add origin-cursor https://origin.cursor.com/john-kokotinis/field-test-dashboard.git
git fetch origin-cursor
git merge origin-cursor/main
git push origin main
```

### iPhone / iPad

1. Open **Safari** (not Chrome).
2. Go to https://tectivejk.github.io/Field-Test-Operations-Dashboard./
3. Tap **Sign in with Google** and use your `@tective.nl` account.
4. Tap Share → **Add to Home Screen**.
5. Open **FTOD** from the home screen.

Hub ticks, the latest field report, the last SIM run, and artifact names are shared with the laptop. Flights and tests you add on Plan write the Upcoming board, so that app and other phones see them.

The iPhone home-screen app cannot read the local SIM Flight Testing server or Drone Flight Test Reporter storage directly. After you score a SIM run or save **Last successful artifacts**, leave SIM Flight Testing and this hub open on the laptop while online so the snapshot is published. After you save a field report, open this hub on the laptop in the same browser as the reporter, or import the Share text / Print PDF on Reports. Wait until Today shows **Last field report** and **Last SIM run**. Then reopen FTOD on the iPhone.

Safari keeps a home-screen copy of the app. After GitHub Actions is green, open this URL **in Safari** (not Chrome, and not the home-screen icon first):

https://tectivejk.github.io/Field-Test-Operations-Dashboard./?ftod=0.2.57

Pull down to refresh until the header shows `v0.2.57`. Then tap the menu (top left) → **Reset to source apps**. After that, open the **FTOD** home-screen icon. If it is still old:

1. Swipe FTOD out of the app switcher, then open it again.
2. Last resort: delete the home-screen icon and Add to Home Screen from Safari again.

### Offline

The first online load caches the app shell. After that you can still:

- change GO / NO-GO
- tick plan and deploy checklist items
- record a test result
- log an issue and attach evidence names

**Update location**, **Add hardware**, **Add flight** / **Add test**, and sharing the latest field report or last SIM run with the iPhone need a network connection. A banner appears when there is no network. Hardware locations, the Upcoming board, and the shared hub snapshot refresh when you are online again, and when you reopen the app.

## Project structure

```
src/app/              routes: Today, Plan, Tests, Fleet, Issues, Deploy, GNSS denied logs, Networking, Reports
src/components/       boards, dialogs, shell
src/lib/types.ts      shared records
src/lib/from-apps.ts  Reporter equipment, SIM catalog, Upcoming board, locator
src/lib/reporter-import.ts  latest Drone Flight Test Reporter campaign → runs, issues, reports
src/lib/reporter-parse.ts   Share text / Print PDF / JSON import from that reporter app
src/lib/gnss-log.ts   GNSS_Denied_Flight_Log.xlsx campaign, PDF / Word import, flight / minute / hour totals
src/lib/networking.ts Networking_Convention_Overview.xlsx ReFly / SkyHive / tracking-antenna IPs
src/lib/networking-snapshot.json  IBB, Skyfence, Agri rows as shipped
src/components/networking-board.tsx  Networking page tables
src/lib/hardware.ts   Hardware locator list: read and write the existing company sheet
src/lib/hub-sync.ts   Shared laptop / iPhone snapshot (field report, last SIM run, hub ticks)
src/components/hardware-dialog.tsx  Update location / Add hardware
src/components/plan-dialog.tsx      Add / edit flights and tests on the Upcoming board
src/components/test-history-dialog.tsx  Done flights and tests after their day has passed
src/lib/sim-import.ts last SIM FAIL / BLOCKED run from the Gitea SIM app → issues, runs, reports, artifacts
src/lib/weather.ts    Delft Open-Meteo reading (condition, °C, wind, gusts); KNMI More link
src/lib/seed.ts       hub snapshot built from those apps
src/lib/store.tsx     local persistence
src/lib/sso.ts        @tective.nl Google Workspace gate
src/lib/google-id-token.ts  Google ID token checks
src/components/sso-gate.tsx sign-in screen
public/sw.js          offline cache
```

## Scripts

```bash
npm run dev        # http://127.0.0.1:43180
npm run build
npm run start
npm run lint
npm run typecheck
npm test
```

## Status

**0.2.57** Audit: Tective navy/orange from the company logo, PDF Latin-1 encoding so weather °C does not break the file, GNSS duration clocks, stale weather labelled as last reading, unique issue ids, and regression tests. Header `v0.2.57`. Keep changes on Origin until review; publish GitHub with `git pull origin main && git push github main`.

**0.2.56** Header weather has **More** next to the Delft reading; it opens the official KNMI forecast in a new tab. Header `v0.2.56`. Publish with `git pull origin main && git push github main`.

**0.2.55** Latest results lists every scored SIM mission (latest result per case), not only the last three from a retest. A later 3-mission run still updates those cases and keeps SIM-01–SIM-20. Header `v0.2.55`. Publish with `git pull origin main && git push github main`.

**0.2.54** Latest results names every scored SIM mission after SIM-20 (Look At Command). Extra cases keep the name from SIM Flight Testing when it is in the snapshot, otherwise the mission id. Header `v0.2.54`. Publish with `git pull origin main && git push github main`.

**0.2.53** Today and Reports ship Last field report as UV Field 8 (4 Dec 2026, Lorenzo, 12 GNSS-denied Pass flights on ReFly-007). A stored 19 Nov Field 10 campaign is replaced on load. Header `v0.2.53`. Publish with `git pull origin main && git push github main`.

**0.2.52** README and version files match the live Last field report path: import the 4 Dec 2026 Word file on GNSS denied logs so Today shows UV Field 8 (12 pass, Lorenzo, ReFly-007). Header `v0.2.52`. Publish with `git pull origin main && git push github main`.

**0.2.51** Last field report keeps the latest field day: a 4 Dec Word import is not replaced by an older 19 Nov reporter campaign. Re-import the Word file on GNSS denied logs after the header shows `v0.2.51`. Publish with `git pull origin main && git push github main`.

**0.2.50** Importing a Word field test report on GNSS denied logs also updates Last field report on Today (4 Dec 2026 UV Field 8, Lorenzo, 12 GNSS-denied Pass flights on ReFly-007). Header `v0.2.50`. Publish with `git pull origin main && git push github main`.

**0.2.49** GNSS denied logs import reads Word field reports that list `HH:MM – Flight NN` and `Flight Duration` (4 Dec 2026 GNSS-denied precision landing: 12 flights, 43.5 min on ReFly-007; one flight duration not recorded). Header `v0.2.49`. Publish with `git pull origin main && git push github main`.

**0.2.48** **Networking** IBB / Skyfence / Agri tabs (workbook sheets): one family at a time instead of a mixed list. **Export PDF** writes the open tab. Header `v0.2.48`. Publish with `git pull origin main && git push github main`.

**0.2.47** **Networking** between GNSS denied logs and Reports: 83 ReFlies (Jetson / gimbal / Silvus), 13 SkyHives and 14 tracking antennas from Networking_Convention_Overview.xlsx (IBB, Skyfence, Agri). Search and **Export PDF**. Header `v0.2.47`. A GitHub classic token for `git push github main` still needs **`repo` and `workflow`**. Publish with `git pull origin main && git push github main`.

**0.2.46** Company SSO: the hub opens only with an `@tective.nl` Google Workspace account. Header `v0.2.46`. GitHub Actions secret `GOOGLE_CLIENT_ID` (the Google OAuth Client ID, not pasted into this repo). A GitHub classic token for `git push github main` needs **`repo` and `workflow`**. Publish with `git pull origin main && git push github main`.

**0.2.45** GNSS denied logs has a green 0–100 h bar above the hours window, with hours still needed to reach 100 h. Header `v0.2.45`. Publish with `git pull origin main && git push github main`.

**0.2.44** GNSS denied logs shows the totals window, import, and airframe totals. Flight log and Decisions / limitations are removed. Header `v0.2.44`. Publish with `git pull origin main && git push github main`.

**0.2.43** merges GitHub `main` (0.2.42) with **GNSS denied logs** between Deploy and Reports (65 flights, 641 min from GNSS_Denied_Flight_Log.xlsx; PDF or Word import adds minutes and hours). Header `v0.2.43`. Publish with `git pull origin main && git push github main`.

## Links

- Live: https://tectivejk.github.io/Field-Test-Operations-Dashboard./
- GitHub: https://github.com/TectiveJK/Field-Test-Operations-Dashboard.
- Origin: https://cursor.com/codebase/john-kokotinis/field-test-dashboard
- SIM Flight Testing (this computer): http://127.0.0.1:43147/
- SIM Flight Testing source: https://git.tective.nl/JohnKokotinis/sim-testing-app
- Upcoming flights & tests: https://tectivejk.github.io/Upcoming-Test-Flights/
- Hardware locator: https://tectivejk.github.io/Updating-hardware/
- Origin CLI: https://cursor.com/docs/origin/cli
