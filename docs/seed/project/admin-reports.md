---
title: Admin reports
order: 23
---
**Admin → Reports** (`/admin/reports`) shows how the site is used: sign-ups, downloads, which sheets work and which don't, and where users are. Admins only.

## Using it
- **Date range** at the top applies to every tab: Today, 7 days, 30 days, 90 days, This year, or a custom From/To (inclusive). All dates are **UTC**.
- **Cards** compare the period with the one of the same length just before it (e.g. last 30 days vs the 30 days before).
  - *Users*: all accounts, and new in the period. *Downloads*: all time, and in the period. *Active users*: downloaded at least one sheet in the period. *Published sheets*: on the site now, and published in the period.
- **Tabs**: Users, Downloads, Worksheets, Regions.
- Every filter is in the URL, so a view can be bookmarked or sent to another admin.
- **Export CSV** on every table and chart downloads **every row** that matches the filters (not just the page on screen). Opens in Excel and Google Sheets (UTF-8, Hindi titles included).

## What each tab shows
- **Users**: sign-ups per day/week/month, and a table (name, email, region, signed up, last sign-in, downloads all time and in the period). Search by name or email, click a column to sort, 25 per page.
- **Downloads**: downloads over time, and by category, type of sheet, language, age group, region, and library vs sheet maker. Long lists show the top 12 and "Other".
- **Worksheets**: top 20 sheets in the period, published sheets with **no downloads in the period** (oldest first, so long-ignored sheets come first), and how many published sheets there are per category, type, language and age group.
- **Regions**: users and downloads for UK, USA, EU and India (and "Unknown").

## How the numbers are counted
- **Downloads** are rows in `Download`, one per sheet. A pack or "all formats" PDF counts once per sheet in it. Sheet makers (name tracing, counting) count as downloads with no sheet; **the child's name is never stored**.
- Every download is recorded through `recordDownloads()` (`src/lib/worksheets/downloads.ts`), which also keeps `Worksheet.downloadCount` in step. Use it for any new download route.
- **Region of a download** is the user's profile region at that moment (or their region cookie if the profile has none). Downloads before December 2026 were given the user's region at the time of the migration.
- **Last sign-in** (`User.lastLoginAt`) is set when someone signs in with a password or Google. Sessions last 30 days, so it is not "last visit".
- **Views** (`Worksheet.viewCount`) count a worksheet page once per browser tab (`ViewPing`, `POST /api/worksheets/<id>/view`, max 300 per IP per hour). No cookie and nothing personal is stored. Counting started in December 2026.
- A sheet made for two age groups counts in both age groups.
- All counting happens in Postgres (`count`, `GROUP BY`, `date_trunc`); nothing loads every row into the app. Weeks start on Monday.

## Code
- `src/lib/reports/filters.ts`: URL filters, date ranges, previous period, buckets (pure, tested in `reports.test.ts`).
- `src/lib/reports/queries.ts`: all report queries. `src/lib/reports/export.ts` + `csv.ts`: CSV export (streamed; text starting with `= + - @` is prefixed with `'` so it can't run as a spreadsheet formula).
- `src/app/admin/reports/page.tsx`, `src/components/admin/reports/*`: the page. `src/app/api/admin/reports/export/route.ts`: the export (404 for non-admins).

## Test data
```bash
npm run reports:seed                 # 300 fake users over the last year, with downloads
npm run reports:seed -- --users=1000
npm run reports:seed -- --clear      # remove them again
```
Fake users have emails at `reports-seed.test` and no password. The script refuses to run unless `APP_URL` is localhost.
