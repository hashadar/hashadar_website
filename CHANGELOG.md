# Changelog

User-visible changes that reached production, newest first within each section. Add an entry when a release lands on `main`. Skip dependency, CI and docs-only changes.

## Recent releases

### 2026-12-29 — Wardrobe lab
- New private lab at `/labs/wardrobe`: an inventory of clothes and where each piece lives, with photo capture. Related pull request: [#354](https://github.com/hashadar/hashadar_website/pull/354)

### 2026-12-29 — CFA Lab removed
- The CFA Lab at `/labs/cfa` and its stored data are gone. Related pull request: [#351](https://github.com/hashadar/hashadar_website/pull/351)

### 2026-12-09 — WMW lab UI overhaul
- WMW has a redesigned, cleaner interface. Related pull request: [#337](https://github.com/hashadar/hashadar_website/pull/337)

### 2026-12-08 — Security fixes
- Server Actions verify the Site Admin token, among other security and hygiene fixes. Related pull request: [#324](https://github.com/hashadar/hashadar_website/pull/324)

### 2026-11-25 — CFA Lab multi-part questions
- The CFA Lab supports multi-part questions. Related pull request: [#311](https://github.com/hashadar/hashadar_website/pull/311)

### 2026-11-19 — CFA Lab
- New private CFA Level I practice bank at `/labs/cfa`. Related pull request: [#308](https://github.com/hashadar/hashadar_website/pull/308)

### 2026-10-30 — Court Board
- New public club-session signup Lab. Related pull request: [#296](https://github.com/hashadar/hashadar_website/pull/296)

## Site

### 2026-08-13 — Labs framing and image optimisation

- Labs and About present Job OS and WMW as products.
- Public photos use image optimisation.
- Related pull request: [#224](https://github.com/hashadar/hashadar_website/pull/224)

### 2026-07-31 — Site Content Admin and Home Photo

- Admin can manage Posts, portfolio Photos, and one Home Photo.
- The public blog and portfolio show live Site Content.
- Empty lists are valid.
- Related pull request: [#126](https://github.com/hashadar/hashadar_website/pull/126)

## Job OS

### 2026-08-13 — Opportunity Save and Body persist

- Save opportunity sits next to Pass and Pursue.
- An edited Opportunity Body stays after Save and after a reload.
- Related pull request: [#224](https://github.com/hashadar/hashadar_website/pull/224)

### 2026-08-08 — Overview attention list

- Overview shows an attention list of live pursuits.
- Each row shows the Employer, the Opportunity title, the Application status, and the tracking note.
- Overview is not a metrics dashboard.
- Related pull request: [#178](https://github.com/hashadar/hashadar_website/pull/178)

### 2026-08-06 — Opportunity layout and Fit Insight

- A terminal Application status closes the related Opportunity.
- The Opportunity detail page uses a rail and stage layout on desktop.
- The Opportunity Body uses markdown.
- Fit Insight and the structural checklist give clearer results.
- Related pull request: [#158](https://github.com/hashadar/hashadar_website/pull/158)

### 2026-08-03 — Fit Insight v3.1

- Opportunities include Hunt Profile, a structural checklist, and Fit Insight analysis.
- Related pull request: [#134](https://github.com/hashadar/hashadar_website/pull/134)

### 2026-07-28 — Employers, Vocabulary, and pursuit actions

- Employers include a sector field.
- Vocabulary lists are managed in Job OS.
- Pass, Pursue, and Body save work more reliably.
- Related pull requests: [#111](https://github.com/hashadar/hashadar_website/pull/111), [#109](https://github.com/hashadar/hashadar_website/pull/109)

## WMW

### 2026-08-13 — Clearer Refresh warnings

- Refresh failure copy says whether the Snapshot is empty, last-good, or missing a tab.
- Related pull request: [#224](https://github.com/hashadar/hashadar_website/pull/224)

### 2026-08-09 — WMW v1

- WMW is a private Site Admin Lab at `/labs/wmw`.
- The lab shows read-only Net Worth from the equity Workbook.
- The Overview shows Class and Account breakdown and Paired Accounts.
- Investable Accounts show annualised per-Account MWR for YTD, 1Y, and Max.
- Site Admin can Refresh the Snapshot and see the as-of time.
- Guests cannot see WMW data.
- Related pull requests: [#202](https://github.com/hashadar/hashadar_website/pull/202), [#207](https://github.com/hashadar/hashadar_website/pull/207)
