# Work Culture Survey — Setup

Static page on GitHub Pages → Google Apps Script → Google Sheet. Free, no server, CSV export built in.

## 1. Make the Sheet
1. New Google Sheet, name it "Culture Survey".
2. Create two tabs, named exactly `Codes` and `Responses`. Delete the default `Sheet1`.

## 2. Add the backend
1. In the Sheet: **Extensions → Apps Script**.
2. Delete the starter code, paste all of `apps-script/Code.gs`, save.
3. Run `generateCodes` once (edit `COUNT` to your headcount first). Approve the permission prompt.
   The `Codes` tab now holds one-time codes.
4. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Copy the Web App URL.
5. Run `testSubmit` once to confirm it works (check **Execution log**), then delete the test row from `Responses`
   and clear `USED` from that code.

## 3. Wire up the page
In `survey.html`, replace `PASTE_YOUR_WEB_APP_URL_HERE` with the Web App URL. Commit and push.
Page will be at `https://<user>.github.io/<repo>/survey.html`.

Re-deploy note: after editing `Code.gs`, use **Deploy → Manage deployments → edit → New version**,
or the URL keeps serving the old code.

## 4. Hand out codes
Print/cut the codes and distribute one per employee — at random, not by roster order.
Do **not** record who got which code. That's the whole point: you can verify one response per
person without being able to link a person to a response.

## 5. Get the CSV
`Responses` tab → **File → Download → Comma-separated values (.csv)**.

## Fraud prevention — what's here and what it does

| Control | Stops |
|---|---|
| One-time access codes, burned server-side | One person submitting 20 times; outsiders submitting at all |
| Honeypot field | Dumb bots |
| 20-second minimum fill time | Speed-clicking through the form |
| Script lock | Two submissions racing the same code |
| No IP, no time-of-day, date only | You deanonymizing responses (deliberate) |

Not included, and why: CAPTCHA (adds a third party and friction for a closed audience),
login (destroys anonymity), device fingerprinting (same problem). If a code leaks and gets
shared, you'll see more responses than expected — that's the trade for real anonymity.

## Protecting trust
- Say publicly, before launch, that results will be shared with everyone — then share them.
- Don't report any cut with fewer than ~5 responses (e.g. "Night shift supervisors"). With small
  groups, the demographic questions can identify people. They're optional for that reason.
- Give it a deadline (2 weeks is standard) and send one reminder.
