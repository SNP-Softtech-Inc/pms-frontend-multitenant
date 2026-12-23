# Decisions

Why things were done the way they were. A diff shows *what* changed; this
records *why*, and what was rejected.

Newest first. Add an entry when a reader would otherwise ask "why was it done
this way?" — not for routine edits. Update it in the same commit as the code.

---

## 2026-12-23 · v1.114.0 · Activate from file / Send welcome email wait and retry when the mail service says "too many" · staging only

**Decision:** in `BulkActions/ActivationFromFile.js`, rows that come back
`failed` with code `RATE_LIMITED` are not final. The dialog shows "Waiting N s -
the mail service sends at most 60 emails a minute", waits 65 seconds, then
sends just those emails again, ahead of the rest of the file. After three
waits in a row that send nothing, it stops and asks the user to send the
same file again later.

**Why:** a 72-email welcome file on prod (12-23) ended "Sent 60 · Failed 12".
The admin sends groups of 15 back to back, and mail-service allows 60 emails
a minute per firm (`MAIL_RATE_LIMIT_PER_MINUTE`), so everything after the 60th
was refused with 429. The 200-per-file limit was never the problem.

**Why retrying is safe:** account-contact records nothing for a refused email.
Welcome: `welcomeEmailSentAt` is set only after a send succeeds. Activation:
the contact stays not activated, so the retry is classified "ready" again. Login
flags are already on (setting them again changes nothing), and a new link is
made. The old link was never emailed.

**65 s:** the mail-service window is a fixed minute that starts at the first
email, so 65 s after a refusal always lands in a fresh window.

**Rejected:**
- Raising the mail-service limit: prod Gmail already refused a burst on 12-22,
  and the limit protects the firm's Gmail.
- Sending slowly from the start (e.g. 1 group every 15 s): it slows down small
  files that would never hit the limit.
- Retrying on the server: an HTTP request that waits for minutes would time out
  behind nginx.

---

## 2026-12-17 · v1.113.0 · No red "403 refresh-token" in the console · staging only

**Decision:** the app's "am I signed in?" (`AuthContext.refreshToken`, used at
start-up, every 5 minutes and at the session's end) and the 401 retry in
`services/api.js` go through `lib/sessionCheck.js`, which asks signup-login's
new `POST /api/auth/session-check` (v1.59.0). It answers "no session" with 200
`{ signedIn: false }`. Callers asking at the same moment share one request.

**Why:** opening /admin/ signed out (or after the session ended, or after a
sign-in elsewhere replaced it) printed two red "403 (Forbidden)" lines for
`/api/auth/refresh-token`. The browser prints every 4xx; the page cannot hide
it. Two lines because two callers asked at once.

**Kept:** the same three outcomes as before - signed in (token + session),
signed out (clear and go to login, as a 401/403 did) and unknown (network or
5xx: keep the session, retry later).

**Deploy order:** if the auth server has no session-check yet (404), the
helper falls back to refresh-token, so either side can be deployed first.
Production's backend keeps refresh-token unchanged.

## 2026-12-17 · v1.114.0 · Templates → Invoices: preview in the new invoice template · staging only

**Decision:** with `REACT_APP_INVOICE_RENDERER=new`, Templates → Invoices →
Preview shows invoice-backend's one invoice template (PMS-116) through the
same `ServerInvoicePreview` as the account invoice preview, with
`templatePreviewPayload()` (the template's lines and totals, no account,
blank rows dropped). Its button reads "Save template" and saves as before.

**Why:** reported 2026-12-17 - the template preview still showed the old
design. PMS-116 moved every invoice view to the server template but this
drawer kept its own copy ("Not done: Templates > Invoice preview").

**No backend change:** POST /invoice/preview already takes an empty account
(checked: it draws without one). `ServerInvoicePreview` gained `title`,
`subtitle` and `saveLabel` props whose defaults are the old words, so the
account invoice preview is unchanged. Switch off: the old drawer, as before.

## 2026-12-16 · v1.112.0 · One US date format everywhere · staging only

**Problem:** dates looked different from screen to screen, and many followed
the viewer's computer. `toLocaleDateString()` / `toLocaleString()` with no
locale showed 16/12/2026 on an Indian or UK PC and 12/16/2026 on a US one
(Jobs list, Pipelines, All Invoices, invoice lists, pending lists, notes,
proposals, chats, sessions, Gmail "last synced"). The job drawers showed
"December 16th, 2026" (date-fns "PPP"), Organizers "16 Dec 2026" (en-GB),
internal chat 16/12/2026 (en-GB), job cards "16 Dec".

**Decision:** one helper, `src/lib/usDate.js`:
- `formatUSDate` → 12/16/2026 (the format the date pickers already use)
- `formatUSDateTime` → 12/16/2026 3:05 PM
- `formatUSMonthDay` → Dec 16 (compact labels on job cards, month first)

Every date shown on screen uses it or a fixed US format ("MM/DD/YYYY",
"MM/dd/yyyy", "en-US"). Explicit "en-US" labels that were already US
(weekday names, "Dec 16, 2026" style) are kept.

**Kept exactly as before:**
- The day shown is the viewer's local day; only the layout changed. No
  time-zone change (the welcome-email time zone question is separate).
- Values sent to the servers ("YYYY-MM-DD", ISO) are unchanged.
- Empty dates still show their old placeholder ("-", "—", "N/A"); an
  unreadable date now shows nothing instead of "Invalid Date".
- Number formatting (`n.toLocaleString()` for row counts, amounts) is
  untouched.

**Guard:** `src/lib/usDateGuard.test.js` fails if a screen goes back to a
computer-format or day-first date. It skips commented-out lines and the
unused `pages/inboxoldplus.js`.

**Not done:** the client portal (separate repo) was not changed.

---

## 2026-12-15 · v1.111.0 · All Proposals, All Invoices, Jobs, Pipelines: no account ids in the address · staging only

**Problem:** each page fetched every account (2,235 on production, with their
contacts) only to send all their ids back in the address. About 56,000
characters: production answered 414 and the pages showed nothing.

**Decision:** the pages call new firm-wide routes (proposal-backend v1.7.0,
invoice-backend v1.11.0, jobs-backend v1.3.0): `getFirmProposals`,
`getFirmInvoices`, `getFirmJobs`, `getFirmPipelineJobs` in src/services/api.js.
Same rows as before: the account's Active/Inactive status for proposals and
invoices, active accounts plus the job toggle for jobs. The account list is no
longer downloaded by these pages (also on every auto refresh).

**Kept:** the by-account calls (account dashboard, and the client portal's own
copy) are unchanged.

**Deploy order:** the three backends first. Before them, these pages would get
404 instead of 414.

---

## 2026-12-14 · v1.110.0 · Send welcome email from a file · staging only

**Problem:** the firm wants each client to get the new-portal welcome email
(SNP_PMS_Portal_Migration_Announcement_Final-v4.pdf) before the activation
email, chosen the same way as Activate from file.

**Decision:** a **Send welcome email** button beside Activate from file on
the Accounts list opens the same dialog in `mode="welcome"`
(`ActivationFromFile.js` `MODES`): own title and wording, welcome endpoints
(account-contact v1.26.0), button **Send welcome email (N)**, report
`welcome-results.csv`. The preview says nothing else changes and that the
activation email follows separately. "Welcome already sent" is shown with
its date and skipped.

- One dialog, two modes, instead of a copy: upload, preview, groups of 15,
  Stop, report all behave identically.
- The email itself (wording, header/footer, deactivation date = send date)
  is mail-service v0.23.0's.

---

## 2026-12-14 · v1.109.0 · Activate from file turns on Notify and Email sync too · staging only

**Problem:** the user wants Notify and Email sync ticked along with Login
when clients are activated from a file.

**Decision:** the server does it (account-contact v1.25.0); the dialog only
says so. Header line and preview now read "turns on Login, Notify and Email
sync ... on all their accounts (N accounts will change)"; the button is
**Turn on access and send (N)**. The preview field `loginTurnsOn` became
`accountsChanging`. The "Send activation emails" button is unchanged and
still changes no settings.

---

## 2026-12-14 · v1.108.0 · Activate clients from a file · staging only

**Problem:** with Login off for every client on prod, activating chosen
clients meant searching and ticking accounts one by one. The user wants to
upload a file of emails and press Send.

**Decision:** an **Activate from file** button beside Add Account on the
Accounts list (no selection needed) opens
`src/pages/BulkActions/ActivationFromFile.js`:

1. Upload a CSV / Excel file, or paste emails. Emails are found in any
   column (`activationFile.js` extractEmails); at most 200 per file.
2. Preview (account-contact v1.24.0, changes nothing): counts plus every
   email that will not be sent and why.
3. **Turn Login on and send (N)**: groups of 15, progress bar, "Stop after
   this group". A disconnected mailbox stops the rest.
4. Summary, plus **Download report** (CSV; cells starting with = + - @ are
   prefixed with ' so Excel does not run them as formulas).

- The server decides who is changed (Login on for that contact on all
  their accounts, user decision 2026-12-14); the portal only reads the file
  and shows results.
- The button needs no selection, so it sits in the page header rather than
  the bulk bar.

---

## 2026-12-13 · v1.107.0 · Send activation emails for a batch of accounts · staging only

**Problem:** client activation emails could only be sent one contact at a
time (the contact menu's Resend activation email). Imported and migrated
clients never got one. The user wants to send them 10-15 accounts at a time.

**Decision:** Accounts list → tick accounts → More actions → **Send
activation emails** opens a dialog (`src/pages/BulkActions/SendActivation.js`).
It explains who will be emailed (Login on, not activated, has an email),
sends nothing until Send is pressed, then calls account-contact v1.23.0
(`accountsAPI.sendActivationEmails`) and shows a one-line summary plus every
contact who was not sent and why (failed first). The account list refreshes
so the Status filter shows them as Pending.

- **15 accounts at most** (`MAX_ACTIVATION_ACCOUNTS`): more disables Send and
  says to untick some. The server refuses more too; the UI check only says so
  before anything is sent.
- **Waits for the result** (seconds for 15 accounts) instead of a background
  job; the dialog cannot be closed mid-send, so the summary is never lost.
- **In More actions, not a new toolbar button**, beside Settings; no extra
  permission, as with the contact menu's single Resend.
- **Prod note:** AccountTable.js was held at the prod version in the 12-13
  release; releasing this means taking the staging AccountTable.js too, or
  adding just this menu item to the prod one.

---

## 2026-12-13 · v1.106.0 · Resend activation email for clients; failed sends are shown · staging only

**Problem (user, 2026-12-13):** some clients never get the first activation
email; their account is created and stays "Pending Activation". Reset
Password then says "Account is not activated. Please activate your account
first." - correct (a reset changes an existing password), but the screens
offered no other way: the resend endpoint existed, yet only account creation
called it. And account creation said "Account saved successfully!" even
when the activation email had failed.

**Decision:**
- Contact ⋮ menu → **Resend activation email**, only for a contact with
  Login on, an email, and not activated (`needsActivation`,
  contactActivation.js). Same endpoint as before
  (`POST /api/contacts/:id/resend-activation`); the badge refreshes after.
- **Reset Password on a not-activated contact** explains why a reset won't
  work and offers the activation email instead - no request to the reset
  endpoint, so no error.
- **Account creation reports failed activation emails** in a warning toast
  after the success toast (the account IS saved), naming each contact and
  the server's plain reason (account-contact v1.22.0), with how to resend.
  The resend for newly linked existing contacts is now awaited, not
  fire-and-forget.
- Works with an older backend: no `activationEmail` in the reply → no
  warning (as before); the resend's old 500 → the generic "could not be
  reached" message.
- **Limit:** "sent" means mail-service accepted the email. A failure later
  in its queue (e.g. Google rejecting an expired sign-in) is not seen here.

---

## 2026-12-13 · v1.105.0 · dark-mode text in Proposals and Organizers · staging only

**Problem:** in dark mode some text could not be read in the admin Proposals
and Organizers screens. Two causes:

1. The "⚠️ No Payment step will be shown for itemized services" warning
   (Services & Invoices step, firm template and account proposal) is an
   `<Alert>` with `bg-yellow-50` and no text colour, so it inherited the
   near-white `text-foreground` and vanished on the pale yellow box.
2. Rich text written by users (proposal Introduction / Terms, invoice
   "Note for Client", organizer Text Editor blocks) keeps inline colours.
   Text pasted from Word / Google Docs, or set to black in the editor, is
   saved as `style="color: rgb(0, 0, 0)"` (or `#000000`, `black`,
   `windowtext`, `hsl(0, 0%, 0%)`, or the near-blacks `rgb(34, 34, 34)` /
   `rgb(51, 51, 51)`). Inline style beats every theme class, so it stayed
   black on the dark page, both in the editors and in the proposal /
   organizer views.

**Decision:**

1. The two alerts get `dark:bg-yellow-950/30 dark:border-yellow-800
   dark:text-yellow-100` - the same dark-yellow pattern used elsewhere.
   Light mode is unchanged.
2. A `.rich-text-dark-safe` class on the wrappers of those editors and HTML
   views, plus one rule in src/index.css: under `.dark` only, an element
   whose inline style sets one of the black / near-black colours above
   shows `hsl(var(--foreground))` instead. It skips any element that has,
   or sits inside, an inline background other than `transparent` (Google
   Docs adds `background-color: transparent` to every span), so text on a
   pasted white highlight stays dark. The selector matches `color:` only
   at the start of the style or after a space / `;`, so `border-color` and
   `background-color` do not count, and uses the full `#000000` because a
   bare `#000` prefix would also catch `#0000ff`.

**Rejected:** overriding every inline colour in dark mode (would wipe the
red / blue text authors chose on purpose), and changing saved HTML (data
change; prod reads the same records). The rule is scoped to the
proposal / organizer wrappers, not every Quill / CKEditor in the app, to
keep this change to the screens reported.

**Not changed:** pale info cards that already set their own dark text
(PaymentStep "Payment Tips" `bg-blue-50` + `text-blue-900`, InvoiceComponent
"No Invoices Added" `bg-amber-50` + `text-amber-800`) are readable in dark
mode, so they were left alone. `Templates/ProposalTemp/Steps/MyAccount.js`
has the same pale `<Alert>` but is not imported anywhere.

**Files:** src/index.css; Proposals/Steps/ServicesComponent.js,
IntroductionStep.js, TermsStep.js, InvoiceComponent.js (both
AccountDashboard and Templates/ProposalTemp); AccountDashboard/Proposals/
ProposalDialog.js; AccountDashboard/Organizer/OrganizerDialog.js,
OrganizerUpdate.js; Templates/OrganizerTemp/organizertempSection.js;
test src/pages/darkModeProposalsOrganizers.test.js.

---

## 2026-12-12 · v1.104.0 · invoice lists refresh after an edit · staging only

**Problem:** after editing an invoice, the account's Invoices tab kept the old
values until the page was refreshed. Creating one did refresh. The drawer
refreshed by `["account-invoices", selectedAccount.value]`. In edit mode,
`selectedAccount` is the bare account id that `GET /invoice/:id` returns,
not a `{ value, label }` pair, so the key was `["account-invoices", undefined]`,
which matched nothing.

**Decision:** after a successful save, `refreshInvoiceLists` (src/lib/invoiceRefresh.js)
refreshes by prefix: `["account-invoices"]` and `["invoices"]` (All Invoices). It also
calls the `fetchInvoices` the page passes in. It never throws, because the save
has already succeeded.

**Rejected:** turning `selectedAccount` into `{ value, label }` in edit mode.
The account dropdown, the accountId/accountName cookies and the client-details
load all read it, so that would change much more than the refresh.

---

## 2026-12-12 · v1.103.0 · CPACharge automatic payments card · staging only

**Decision:** Settings → Payment options gains a CPACharge card
(src/pages/Settings/CpachargeCard.js) where a firm admin connects the firm's
CPACharge secret key. It also lists the payments the server could not apply
(no reference, needs review, voided or refunded), each with a Done button.
invoice-backend v1.10.0 does the work; see its decisions.md.

- The key field is a password field and is cleared after saving. The card
  only ever shows the server's `keyHint` (••••1234); the server never returns
  the key.
- The account choice appears once a key has been checked, because CPACharge
  lists the accounts only for a valid key. The first connect counts any
  account; Replace key lets the admin narrow it.
- When the server has no `CPACHARGE_KEYS_SECRET` (prod), the card says it
  isn't set up and shows no form.
- Connect and Check now ignore repeat clicks while busy (as v1.101.0).

---

## 2026-12-12 · v1.102.0 · Bulk Send Email sends account ids · staging only

**Problem:** Bulk Actions -> Send Email always failed ("Failed to send emails",
500 from POST /api/clientaccounts/sendBulkEmails). The Accounts dropdown holds
options `{ value: <id>, label: <name> }` and they were sent as-is; the server
used each as an account id and crashed (CastError).

**Fix:** send `selectedaccount.map(a => a.value)`. Also warn "Select account"
and "Select template" here instead of letting the server refuse them
(it requires both). account-contact v1.21.1 accepts either shape and answers
400, not 500, to anything else. Test: `src/pages/BulkActions/SendEmail.test.js`
(fails on the old code).

---

## 2026-12-12 · v1.101.0 · New Chat button no longer sticks on its spinner · staging only

**Problem:** Account → Communication → New Chat. Clicking "Create Chat" with no
subject (or no account) showed "Enter subject" but left the button spinning
and disabled; the user could not click it again without closing the drawer.
`saveChat` turned the spinner on first, and the two validation `return`s
never turned it off (only the request's `finally` did).

**Fix:** validate first, start the spinner only when the request is sent.
Also: a click while a create is in flight is ignored (no duplicate chats),
and a subject left `undefined` by a template no longer throws on `.trim()`.
Nothing else in the drawer changed. Test:
`src/pages/AccountDashboard/Communication/NewChatDrawer.test.js` (fails on
the old code).

---

## 2026-12-12 · v1.100.0 · Contact Reset Password · staging only

**Problem:** Accounts → a contact's ⋮ menu → Reset Password sent no email
but always said "Password reset email sent!". It POSTed to
`${REACT_APP_AUTH_USER}/auth/forgot-password`: that path does not exist (the
login service mounts `/api/auth`), so it got a 404, and the response was
never checked.

**Decision:** call the contacts service, `contactsAPI.forgotPassword` →
`POST /api/contactauth/forgot-password` — the same request the client
portal's "Forgot password" page makes, so the contact gets the same email and
link (`/client/reset-password/<token>`, valid 1 hour). The admin sees the
server's answer (`contactResetPassword.js`): "sent to <email>" only on
success, otherwise the reason, e.g. "Account is not activated".

**Rejected:** only adding `/api` to the old URL. That route
(signup-login-backend) resets team-member logins (the users collection), not
contacts, so it still would not have reached the contact.

**Known, not changed here:** the contacts service finds the contact by
email alone, not email + firm (tenant). A contact whose email exists at two
firms could get the other firm's record reset. Backend, for a separate fix.

---

## 2026-12-09 · v1.99.0 · Go/No-Go #1 · staging only

**Decision:** "Remove PMS restrictions (Activation, Notifications, Email
Sync)" = turn `CONTACT_LOGIN_FEATURES_ENABLED` back to `true` in Info.js
(account page Contacts card), ContactForm.js and SelectedContactsDisplay.js.
Nothing else.

**Why:** the controls were put on hold on 2026-09-03 (c620ca1): visible,
ticked or not as stored, but unclickable. The handlers, API calls and server
rules were never removed, so this re-enables them as they were: Login asks to
confirm and, going off → on for a contact not yet activated, sends the
activation email; Notify and Email Sync save at once.

**Not done (on purpose):** no change to stored contact settings or to the
default for new contacts (still off). A data change turning everything on
was made by mistake first on staging and restored exactly from its backup
the same day - the client asked only for the controls back.

**Known, not changed here:** the account-contact toggle route checks the
firm (tenant) but not a team member's "manage contacts" permission; the UI
doesn't either. Pre-existing - for a separate fix.

---

## 2026-12-09 · v1.98.0 · Inbox+ robustness #1 · staging only

**Decision:** Inbox+ asks the server for one page (50) of the view on
screen, with the search (after 300 ms of no typing), category keywords and
order; badges come from the server's counts of both views. Prev / Next bar
with "1-50 of 546". Needs signup-login v1.58.0.

**Why:** every 20 s the page downloaded both views in full, bodies included
(4.2 MB per poll for the main staging firm), and filtered in the browser.
Now 66 KB per poll; server time 40 ms (search 23 ms) on the same data.

**Details:** only the newest request may fill the list (a sequence number),
so fast typing or paging can't show an older answer. Selection clears on a
page / view / search change ("Select all N on this page"). Archive /
unarchive / bulk still move rows instantly, then re-fetch quietly so the
page refills and counts are the server's; mark-read steps the badge down at
once. Against an older backend (no paging) it still lists everything, with
zero badges - backend ships first.

**Rejected:** infinite scroll (bulk actions and "select all" need a clear
page); keeping browser-side filtering (search would miss other pages).

---

## 2026-12-09 · v1.97.0 · Go/No-Go #10 (Inbox+ A-E) · staging only

Needs signup-login v1.57.0 (A, B, C are fixed there; see its decisions.md).

### B. A file that can no longer be fetched opens the client's Documents (PMS-3 / PMS-79)

**Decision:** on `409 MAILBOX_NOT_CONNECTED` the Inbox+ shows "File no longer
in the mailbox" and navigates to that account's Documents
(`attachmentErrorAction`, `src/pages/inboxPlusAttachments.js`). Other errors
keep the old "Failed to open attachment" toast.

**Why:** the old error was a dead end; migrated/uploaded copies of client
files live in Documents.

### D. Unread counts (PMS-83) - no code change

The badge, total and New tag were already per user (`readBy`). The
mismatch came from A (archived items reappearing). QA re-test after A.

### E. Attachment panel + right-click menu (PMS-129)

**Decision:** attachments render as file cards (type icon, name, size) via
`src/components/inbox/AttachmentGrid.js`. Click opens (unchanged
`openAttachment`); right-click, Shift+F10 or the context-menu key gives
Open / Download / Open client's Documents. An expanded thread with files in
more than one message also gets "All attachments in this thread" (deduped,
newest first).

**Why:** TaxDome-style request; files were plain links per message with no
way to force a download.

**Also fixed:** "Open in new window" used the router-relative path, so the
new tab (outside the router) opened `/clients/...` without `/admin` → 404.
Now `accountWindowUrl` (24-hex id checked).

**Rejected:** a third-party context-menu library (one small menu, not worth
the dependency); replacing the right-hand drawer's list (kept as is).

---

## 2026-12-09 · v1.96.0 · Go/No-Go #11 · staging only

### Accounts list: Status filter (Activated accounts / Not activated / Pending)

**Decision:** a "Status" filter on the Accounts list, beside Name / Email /
Type / Team Member / Tags, with exactly the options the user asked for:
Activated accounts, Not activated, Pending. Plus an "Activation" column
("1 of 3 active · 1 pending (1 expired)"). Needs account-contact v1.19.0,
which puts an `activation` summary on every account in the list.

**Accounts list only** - the user's choice; not the Contacts list.

**Per contact, matched per account:** an account matches a status when any of
its contacts is in it, so a partly activated firm shows under both Activated
and Not activated. Picking one "account status" would hide contacts that
still need an email.

**"Not activated" = no activation email known to have gone out**, including
every contact from before account-contact v1.19.0 (production's migrated
data) - the user's choice: a first batch may re-send to a few, nobody is
missed. Expired links are under Pending, flagged in the column, rather than a
fourth option the user didn't ask for.

**The account page badge follows the same rule** (`activationStatus.js`):
pending / expired need `activationEmailSentAt`. Before, any link counted as
Pending, so the list and the account page would have disagreed for imported
contacts.

**Filtering stays in the browser,** like the other filters: the list is
already loaded whole, and a server-side filter would have needed a new query
path for one select.

---

## 2026-12-06 · v1.95.0 · PMS-108 · staging only

### Teams & Plans: "Select all" across pages

**Reported (QA, 5 Dec).** No Select All option. There was a header checkbox,
but with no visible label, and it ticks only the rows on screen
(`toggleAllPageRowsSelected`) - 10 per page on these tabs - so "select all"
never selected all.

**Decision.** `DataTable` takes an opt-in `selectAllPages`. With it, the
selection bar above the table is always shown while there are rows, with a
visible "Select all N" that ticks every row the search leaves, on every page
(`toggleAllRowsSelected`, which TanStack applies to the filtered rows), then
"All N rows selected" and Clear. The three Teams & Plans tabs turn it on;
their bulk actions already act on the whole selection (`rows.filter(r =>
selection[r.id])`) and confirm first.

**Rejected: switching it on for every table.** About 20 screens use
`DataTable`; some bulk actions were written with one page in mind. Opt-in
keeps them exactly as they were. The header checkbox's label is now "Select
all on this page", which is what it does (the new Accounts table uses the
same words).

**Not changed yet.** QA also asked to remove Reactivate from the Deactive
Members bulk bar. The row menu there has no Reactivate either, but removing
it leaves a resent activation email as the only way back, so it waits for
QA to confirm.

**Tests.** `components/data-table/selectAll.test.js`: Select all before and
after ticking a page, Clear, search-filtered select all, an opt-out table
unchanged, and all three tabs opt in. All 8 fail on v1.94.0.

---

## 2026-12-03 · v1.94.0 · PMS-104 · staging only

### Say what turning Login on did, and always show the activation badge

**Problem (PMS-104).** QA turned Login on for a contact and no activation
email arrived. The contact had activated in September, and the server
correctly sends no email to an activated contact (account-contact
`toggleContactLogin`). But the screen gave no sign of that:

1. The activation badge on the account page was shown only while Login was
   on, so with Login off an activated contact looked never invited.
2. Manage Contact Settings always said "Contact settings updated", ignoring
   the server's reply, which says whether an email was attempted
   (`activationEmail: { ok, ... }`) and why it failed.

**Decision.**

- The badge is always shown. Activation belongs to the contact; Login is a
  per-account permission. They are different facts and the badge is the only
  place the first one appears.
- Manage Contact Settings uses `Promise.allSettled` and builds one toast from
  every reply (`loginAccessResult.js`): emailed, already activated (with the
  Reset password hint), already had Login, email failed with the server's
  reason, or not saved. With `Promise.all`, one failed contact hid what
  happened to all the others and skipped the refresh. The drawer stays open
  when a save fails, so it can be retried.

**Frontend only.** "Already activated" is inferred: Login went from off to on
(known from the account list) and the reply has no `activationEmail`. The
server does not attempt an email in exactly that case, so no backend change
was needed.

**Rejected.**
- A new explicit outcome field from account-contact: cleaner, but a backend
  deploy for something the existing reply already settles.
- Re-enabling the account page checkboxes to add the same message there: they
  were disabled on purpose (3 Sep, feature on hold). Not this ticket's call.

**Not in this change.**
- Whether signature requests should go only to contacts with Login or Notify
  on: a business decision, still open on PMS-104.
- QA's later report that an e-file sent to two contacts is missing from the
  second contact's client portal: the multi-contact e-file work is PMS-102.

**Tests.** `loginAccessResult.test.js`: each outcome, the combined toast
(dedup when a contact is in two selected accounts, three names then "and N
more", failed saves win), and source checks that the drawer and the badge
are wired.

---

## 2026-12-02 · v1.93.0 · staging only

### Folder uploads say when the browser will not read the files

**The problem.** Dropping a folder taken from a .zip into Documents → Upload
Folder did nothing. The console showed `SecurityError: Failed to execute
'getFile' on 'FileSystemFileHandle'`. Chrome lists the files but refuses to
read them when they come straight out of a .zip that Windows shows as a
folder, or from a protected folder such as AppData or Temp. react-dropzone
(through file-selector 2.1.2) rejected, and with no `onError` the error only
reached the console. A file that stopped being readable after it was picked
failed later, inside `zip.generateAsync`, which sat outside any `catch`. The
upload stopped with no message, and in Templates → Folder Upload the
progress bar stayed stuck.

**Decision** (`src/lib/fileReadCheck.js`):
- Before staging a picked or dropped folder, read the first byte of every
  file. If any fail, stage **nothing** from that selection. Show which files
  (up to three named), why, and what to do: Extract All, move the folder to
  Desktop or Documents, try again.
- `useDropzone({ onError })` shows the same kind of warning for a drop the
  browser refused outright.
- A read failure while zipping marks that batch failed with the reason. The
  other batches still upload, and the failed folders are not kept for retry
  (their files would fail again).
- The warning stays in the drawer as an amber `role="alert"` box, as well as
  in a 12-second toast.

**Rejected:**
- Uploading the readable files and skipping the rest. Half a folder would
  look like a complete upload.
- Reading drops ourselves without `getAsFileSystemHandle`, which might avoid
  the block. That means replacing file-selector's directory walking, which is
  a larger change than a clear message, and is left for later if needed.

**Scope:** Documents → Upload Folder and Templates → Folder Upload. The
client portal gets the same in its v1.20.0. Import → Upload folder to account
(`readZip.js`) reads a .zip file, not a folder, and is unchanged.

**Tests:** `src/lib/fileReadCheck.test.js`: helper unit tests and source
checks of both drawers (render tests are blocked, 2026-10-24). Removing the
`onError` line makes it fail. `brandAssets.test.js` still fails on `staging`
as before.

---

## 2026-11-28 · v1.92.0 · staging only

**Decision:** the password-reset page takes the id and token from the link's
`#id=…&token=…` (`src/lib/resetLink.js`), or from the old
`/reset-password/:id/:token` path. It removes them from the address bar
once read, and posts them in the request body to
`POST /api/auth/reset-password` (signup-login v1.53.0) instead of in the URL.

**Why:** the emailed link and the API call both put the reset token in a URL,
and nginx logged it twice. Browsers never send what follows `#`.
signup-login v1.54.0 switches the emailed link to that form after this
deploys. Links in the old form keep working.

**Tests:** helper unit tests plus source checks; render tests are blocked
in this repo (2026-10-24). `brandAssets.test.js` already fails on `staging`
(it expects the old tab title after the rename) and is untouched here.

---

## 2026-11-25 · v1.91.0 · staging only

### Mailbox sign-in without the login token in any URL

**The problem (email-sync audit, issue #4).** Connect Gmail / Microsoft / Zoho
sent the browser to `${REACT_APP_AUTH_USER}/api/…?token=<login token>`, and six
mailbox API calls (`getMailAccounts`, `getMailProviders`, `discoverImapHost`,
`connectImapMailbox`, `disconnectImapMailbox`, `disconnectZohoMailbox`) put
`?token=` on their URLs. nginx's access log kept every one, and the browser
kept the connect URL in its history - and in the address bar whenever the
server answered with an error. Two debug lines also printed the token to the
console: `MyAccount.js` on every Gmail connect, `AuthContext.js` on every
`loadUser`. The token is a login for up to 8 hours.

The old comment in `api.js` said the query string was needed "because the
connect flows are full-page redirects - there is nowhere to attach a header".
True of the redirect, but not of the step before it.

**Decision.** The page asks first, then goes:
`authAPI.connectMailProvider(provider)` POSTs to the backend's new connect
route (signup-login v1.42.0) with the token in the Authorization header that
`authUserApi` already adds; the server answers `{url}`; `providerConnect.js`
checks it is that provider's own `https` origin (Google
`accounts.google.com`, Microsoft `login.microsoftonline.com`, Zoho
`accounts.zoho.com`) with no `token` parameter; then the existing
`ProviderRedirectNotice` sends the browser there. The six API calls drop
`?token=`; Zoho disconnect becomes a POST with `{email}` in the body.

- **Why check the URL on the page too**: the page should never be a redirector
  for whatever a response says. A lookalike host, `http`, a `javascript:` URL
  or our own API are refused with a toast.
- **Why the retry bug goes with it**: after a 401 the interceptor refreshed the
  token into the header and retried the same URL - whose expired `?token=` the
  server reads first, so the retry failed again. With no query token the retry
  works.
- **Errors are logged by message only** in the mailbox handlers touched here.
  An axios error object carries the request's headers (Authorization) and, for
  IMAP connect, the body with the mailbox password.

**Order.** signup-login v1.42.0 must be on staging before this page: the
connect POSTs do not exist on an older backend. The backend keeps the old GET
routes, so the other order is the only one that breaks.

**Not changed.**
- `components/MyAccount.js` and `pages/Templates/ProposalTemp/Steps/MyAccount.js`
  still hold the old Gmail line. Nothing imports them (only
  `pages/Settings/MyAccount` is routed); `noLoginTokenInUrls.test.js` allows
  them only while that stays true.
- The old Email Sync flow in `MyAccount.js` (`handleEmailSync`,
  `handleTokenLogin` → `${REACT_APP_EMAIL_SYNC}/emailsync/...`) - out of scope;
  see below.
- Production (`main`) - it still uses `GET /api/googleauth/google?token=`, which
  is why the backend keeps that route.

**Rejected.** A render test of the buttons (render tests are blocked here -
2026-10-24); a source scan plus unit tests of `providerConnect.js` and of the
requests `api.js` builds cover the same ground.

**Found while doing this, not changed.**
- `handleTokenLogin` calls `/emailsync/user/login-with-token/<email>` and
  `handleEmailSync` calls `/emailsync/user/exists/<email>` with plain axios -
  no login at all. Whether anything still answers them was not checked.
- Elsewhere in the app, `console.error(err)` on axios errors prints the request
  headers, Authorization included, in the expandable error object.
- `USER_URL` in `MyAccount.js` is now unused; left to keep this diff to the fix.

Tests (written first, seen failing - 13 of 16 - before the code):
`src/pages/Settings/providerConnect.test.js`, `src/services/mailConnectApi.test.js`,
`src/noLoginTokenInUrls.test.js`.

---

## 2026-11-24 · v1.90.0 · PMS-116 · not deployed

### Invoices come from invoice-backend's one template

**Asked (PMS-116):** one invoice design, Pending and Paid, for the create
preview, the client view, the email attachment, print and download.

**Decision:** invoice-backend renders it (see its decisions.md: one HTML
template, PDF via headless Chromium). This app no longer draws invoices when
`REACT_APP_INVOICE_RENDERER=new`:
- **Download and Print** both fetch `GET /invoice/:id/pdf` and use that same
  PDF (`lib/invoiceDocument.js`): Print loads it in a hidden iframe and prints
  it, so Print and Download cannot differ.
- **Create/edit preview** posts the form (the same fields `handleSave` sends)
  to `POST /invoice/preview` and shows the HTML (`ServerInvoicePreview.js`).
  This also ends the placeholder firm details ("Your Company Name") and the
  DRAFT badge - the preview is the Pending invoice as the client will see it.

**The HTML is shown in `<iframe sandbox="" srcdoc>`**
(`components/InvoiceDocumentFrame.js`): an empty sandbox means no scripts and a
unique origin, so the document cannot reach this app, its storage or its token,
even if escaping failed somewhere. The document also carries its own CSP.

**Switch:** unset (default) keeps the older `invoiceDocuments.js` builders
exactly as they were. They are removed one release after the switch is on in
production.

**Not changed:** Templates → Invoice preview still uses its own drawer (not in
the ticket's list); can follow the same pattern.

---

## 2026-11-18 · v1.89.0 · staging only

### Teams & Plans: bulk actions on members and groups

**Asked:** on Templates → Teams & Plans (Active Members, Deactive Members,
Groups), select several or all rows and act on them at once, with a
confirmation before deleting, activating or deactivating.

**Found:** the tables already drew row and select-all checkboxes (DataTable
selection is on by default), but nothing used the selection.

**Decision:** `BulkActions` (`Teammembers/BulkActions.jsx`) appears in the
toolbar when rows are ticked:
- **Active Members:** Add to group, Deactivate, Delete.
- **Deactive Members:** Reactivate, Resend activation, Delete.
- **Groups:** Delete.

How it behaves:
- Every action asks first, naming who it affects. Delete says it cannot be
  undone. For members it suggests Deactivate to keep their history; for
  groups it says members are not deleted.
- Each action runs the same per-row request the row menu uses, one at a time
  (`runBulk`, `bulk.js`). The result toast names any that failed and why,
  e.g. "Ben Li: has not accepted the invitation yet."
- Add to group sends the selected members' logins in one request. Members
  without a login yet are skipped, and the toast says so.
- After an action the list reloads and the ticks clear: the table is
  remounted, because its selection lives inside it.
- Reactivate is new server-side (signup-login v1.36.0), which also scopes
  delete to the firm.

**Not done:** bulk **Edit** of role or access rights. It needs a choice per
permission (leave, on, off) across members whose rights differ. That is a
separate screen worth agreeing on first.

Tests: `bulk` 8; `BulkActions` 7 (through the buttons with the real confirm
dialog, API faked).

---

## 2026-11-18 · v1.88.0 · staging only

### Excel (and Word) files preview instead of downloading

**Reported:** opening an Excel file with Inline Preview or Open in New Tab
asked to download it.

**Found:** a browser cannot display Excel or Word. Opening the raw file URL,
in a tab or an `<iframe>`, downloads it.
- **Documents tree:** already sent these files through Microsoft's Office
  viewer (497df49).
- **Production:** still lacks 4832b84, so files not matched in the tree fall
  back to a raw `<iframe>`, which downloads. On staging that fallback goes
  through `DocumentViewer`.
- **DocumentViewer's `OfficeViewer`:** never loaded. Its iframe `src` was set
  from an effect through a ref, but the first render showed a spinner
  instead of the iframe, so the ref was null. Every Excel or Word file opened
  in the viewer was a blank pane.
- **Raw-URL links:** Approvals, Signatures, Trash and the viewer's own "Open
  in new tab" linked the raw file. In Trash, Excel was always downloaded.

**Decision:**
- `previewUrl` / `officeViewerUrl` / `isOfficeFile` (`lib/filePreview.js`):
  xls, xlsx, xlsm, xlsb, doc and docx go to the Office viewer; everything
  else opens as it is. They are used by the viewer's Open in new tab,
  Approvals, Signatures, and Trash (the link and the plain click).
- `OfficeViewer` renders the iframe with its `src` directly. It is exported
  so it can be tested.
- Download stays an explicit action.

**Rejected — rendering spreadsheets in the app with SheetJS.** The `xlsx`
package on npm (0.18.5, already a dependency) has known flaws when parsing
untrusted files: prototype pollution (CVE-2023-30533) and ReDoS
(CVE-2024-22363). The fixed builds are published only on SheetJS's own CDN.
Client uploads are untrusted. Revisit if previews must work without
Microsoft.

**Security note, not changed here:** the Office viewer works only because
`/uploads/accounts/...` is served **without sign-in**. Anyone with a file's
URL can download a client's document, and a URL can be guessed from the
account id and folder names. Closing that needs signed or expiring URLs from
folder-management. When it is closed, Office previews need such a URL too.

Tests: `filePreview` 7, `OfficeViewer` 2.

---

## 2026-11-18 · v1.87.0 · staging only

### Creating an account with contacts: names with brackets, checks first, no orphans, one save at a time

**Reported:**
- Names with `()` or `[]` showed "Regular expression is invalid: unmatched
  closing parenthesis".
- Errors and duplicate warnings appeared behind the side panel.
- A failed account still created its contact, with no word about it.
- Duplicate contacts were only warned about after they were made.
- Clicking Submit again created the contacts again.

**Decision:**
- **Brackets.** The regex fault is fixed server-side (account-contact
  v1.15.0). Here, `friendlyError` (`Account-Contact/accountCreation.js`)
  turns anything technical into plain words: a regex message, E11000, a
  Mongoose ValidationError, a network failure or a timeout.
- **Check first.** Before any contact is created, the form asks the server
  whether the account name is free (`checkAccountName`). A taken name stops
  the save there, with the where-is-it message, back on step 1. It then asks
  which new contacts look like duplicates (`checkDuplicateContacts`) and shows
  "Possible duplicate contact(s)", listing each with Create anyway / Cancel.
  Cancel creates nothing.
- **No orphans, said plainly.** If the account still fails after contacts
  were made, the message reads "Contact created, but the account was not:
  <reason>. Fix it and save again - the contact will not be created a second
  time." It stays up for 12 s. Contacts made by a failed attempt are
  remembered by email and linked, not re-created, on the next save.
- **One save at a time.** A ref guard, not state: a second click can land
  before the disabled button re-renders.
- **Messages in front of the panel.** The Toaster is portaled onto `<body>`
  beside the drawers, so its own z-index decides. `showToast` accepts an
  optional `duration`.
- **Confirm dialog.** It now takes optional `onCancel`, `confirmText` and
  `cancelText`, and keeps line breaks. Existing callers are unchanged.

**Rejected — creating the account first, then the contacts.** The account
must be created with its contacts and their login flags. Checking the name and
the duplicates up front removes the common failures without reordering a flow
that other screens rely on.

**Rejected — deleting the contacts when the account fails.** That is
destructive, and a contact may already have been sent an activation email.
Saying so and reusing them is safer.

Tests: `accountCreation` 11; `AccountContactForm` 6 (through the real form
with the API faked). Mutation checks (no double-click guard, created contacts
forgotten, no duplicate question, no name pre-check) each fail a test.

---

## 2026-11-18 · v1.86.0 · staging only

### Team member Access Rights: readable names, clear on/off

**Reported:** permissions showed as camelCase keys (`managePayments`), and
the toggles did not show clearly which were on.

**Found:** the label printed the stored key. The "off" track was `bg-input`,
nearly the white of the card. Permissions the app does not act on yet were
drawn at half opacity, a third look nobody explained.

**Decision:**
- `permissionLabel` (`Teammembers/permissionLabels.js`) gives "Manage
  Payments", "View All Accounts", "Manage Rates in Time Entries", "Manage IRS
  Transcripts". Awkward keys are mapped by name, and any new key falls back
  to splitting the camelCase. The stored keys do not change.
- `PermissionToggle` has three distinct states. **On**: primary track,
  highlighted card, "On". **Off**: grey track, grey label, "Off". **Not
  available**: dashed card, "Not available", cannot be switched.

Tests: 7.

---

## 2026-11-17 · v1.85.0 · staging only

### Records are real links, so right-click "Open in new tab" works

**Reported:** opening a client, contact, folder or document in a new tab
needed an arrow; the browser's right-click "Open link in new tab / new window"
was not offered.

**Found:** the browser only offers it on a link (`<a href>`).
- **Already links:** account names on the Accounts list, and files in the
  Documents tree.
- **Not links:** contact names (a button opening the drawer), folder names (a
  clickable div), and file names in Approvals, Signatures and Trash (buttons
  calling `window.open`).
- **Dead arrow:** the arrow beside the account name in the account header had
  no action at all.

**Decision:** one `RecordLink` (`components/RecordLink.jsx`), a real link
whose plain left click still does what the screen did before. Ctrl, Cmd,
Shift, middle-click and right-click are left to the browser, and such a click
does not also act in the current tab. A record opened in a new tab needs a
URL that reopens it:
- **Contacts:** `/clients/contacts?contact=<id>` opens that contact's drawer
  once the list loads. Closing the drawer drops the parameter.
- **Folders:** `<documents page>?folder=<path>` expands the folder and every
  folder above it, and scrolls it into view.
- **Approvals and Signatures:** plain links to the file, in a new tab, as
  the buttons already did.
- **Trash:** a link to the file. A plain click still views or downloads it.
- **Account header arrow:** opens this account, on the current tab, in a new
  tab.

**Rejected — a custom right-click menu.** It would replace the browser's own
menu, with Copy link, Open in new window and incognito, and still could not
open a real tab without a URL.

**Not done:** "Firms" from the report. The admin app has no list of firms; if
that is the Master Admin app, it is a separate change there.

Tests: `RecordLink` / `recordLinks` 10.

---

## 2026-11-17 · v1.84.0 · staging only

### Security: password dialog in the app, live session countdown, expiry warning

**Reported** (My Account → Account Settings → Security, admin and team
member):
1. Saving Login Details asked for the password in a browser popup.
2. "Stay signed in for" showed "Expired" right after an 8-hour sign-in.
3. Nothing warned before the session ran out.

**Decision:**
- **Password dialog.** `window.prompt` is replaced by
  `PasswordConfirmDialog`, which uses the app's own dialog, a masked field,
  `autocomplete="current-password"`, and Cancel/Confirm. The browser box was
  headed with the site's address, showed the password in plain text, and
  could not be styled. The server still checks the password. A wrong one
  (401 "Invalid password") keeps the dialog open with the reason. The axios
  interceptor retries a 401 once after a refresh and then passes it through,
  so a mistyped password does not sign anyone out.
- **Countdown.** The end comes from signup-login v1.35.0's `session`, kept in
  AuthContext. AuthContext re-reads it on every page load, so it survives
  navigation and reloads. The field ticks every second: "8 hours remaining
  of 8 hours", then "7 hours 30 minutes remaining of 8 hours". Rounding is
  up, so a just-started session reads its full length. Before the session is
  known it shows nothing, not a false "Expired".
- **Warning.** `SessionExpiryWarning` is mounted once in AuthProvider. It
  opens 10 minutes before the end, or halfway through for the 1- and
  5-minute test choices, so it does not open on arrival. It offers Renew
  session (a fresh session of the same length, server-checked) or Dismiss
  (for that session).
- **Expiry.** At the end, AuthContext checks once with the server, because
  another tab may have renewed. If the session is over, it signs out and says
  "Session expired", instead of failing on the next click.

**Rejected — counting down from the access token.** It lasts 15 minutes (or
longer, see signup-login v1.35.0), not the session. The refresh cookie is what
ends a session.

**Rejected — localStorage for the end time.** It would go stale after a renew
in another tab. Asking the server on each load is exact.

Tests: `lib/sessionTime` 15, `PasswordConfirmDialog` 8,
`SessionExpiryWarning` 7.

---

## 2026-11-17 · v1.83.0 · staging only

### Cancel Signature Request sends the file's real name and shows why it failed

**Reported:** cancelling a pending e-file signature request showed "Failed to
cancel signature" and the request stayed active.

**Found:** the screen sent `item.meta.name`. For a file uploaded under a taken
name (`1000109575(2).pdf`), that is the original `1000109575.pdf`, so the
server cleared the wrong file. The fix is mainly server-side (esignature-backend
v1.12.0: find the file from the request, archive the DocuSeal submission, keep
the record as cancelled).

**Decision:**
- Send `item.name`, the file's real name (`cancelRequest`,
  `Documents/cancelSignature.js`). The server only uses it as a fallback,
  and only clears a meta that points at this request.
- The result is a toast, not a browser `alert`. On failure it shows the
  server's reason: already signed, the signing service could not be reached,
  and so on. The tree is re-read either way, so the status shown is current.

6 unit tests; mutation check (sending the meta name again) fails a test.

---

## 2026-11-17 · v1.82.0 · staging only

### Reviewer notes: author in bold, and Copy log copies the whole log

**Asked** (reviewer, on the v1.45.0 log): bold the name of whoever adds to
the log, and add one button that copies the entire log.

**Decision:**
- Each entry's author name is bold (`LogAuthor`, `reviewerLog.js`). The
  email after it stays normal weight, so the name is what the eye finds.
  An entry with no recorded author reads "Unknown" rather than nothing.
- **Copy log** sits on the note's heading, next to +. It copies the
  heading and every entry, oldest first and numbered as on screen, as
  **plain text**: `Log n - name (email) - time`, then the entry's text.
  Plain text, not HTML, because the log is pasted into emails, tickets and
  documents, where editor markup would arrive as clutter or tags.
- The entry HTML is read through `DOMParser`, which builds an inert
  document, so nothing in an entry runs or loads while it is copied.
- Copy is read-only, so archived reviewer notes have it too; + stays
  active-only.
- If the clipboard API is missing or refused (insecure page, permission),
  a hidden text box is copied instead; if that fails too, the toast says
  so rather than claiming success.

**Rejected — copying the rendered HTML.** It keeps bold and lists in rich
editors but pastes as raw tags in plain-text fields, such as ticket comments.

Frontend only; nothing stored changes. 17 unit tests; mutation checks (name
not bold, blank lines kept, no text-box fallback) each fail a test.

---

## 2026-11-16 · v1.81.0 · staging only

### The Email tab asks for its own account's emails only

**Found** (Issue #7). Each time the tab opened, and again on every Inbox ↔
Sent switch, it fetched every email of the user's mailboxes, firm-wide, then
kept one account's here: 44 MB raw / 26.8 MB gzipped on staging. Most of it
was notification emails and stored attachment bytes the tab never shows,
and each thread's newest email sent twice.

**Decision** (with signup-login v1.33.0):
- `getEmailCommunications(accountId)` sends `?accountId=`. The server
  returns only that account's emails, with no notifications and no
  attachment bytes. On staging the largest account is 555 KB raw / 83 KB
  gzipped.
- With no account in the URL, no request is made: asking without one would
  fetch every account's emails, and the contacts call cannot succeed. The
  load also re-runs when the account changes.
- The server now sends `latest` as a summary with no body.
  `withLatestBody` (`Email/emailTabs.js`) takes the body from the same
  email in `messages`, before `messagesForTab` runs, so the row's preview
  and search read `latest.body` exactly as before. A full `latest` from an
  older server is left alone.
- `messagesForTab` is unchanged and still filters; the server's scope is a
  second layer, not a replacement.

**Not changed:** the attachment button still opens only from `att.data`,
which the list no longer carries. It never worked for the emails the tab
shows: none of the 108 on staging had stored bytes. Recorded as a follow-up
(signup-login Known issues). No pagination; the busiest account has 128
threads.

Tests: `Email/emailTabs.test.js` and `services/api.test.js`.
Mutation-checked.

---

## 2026-11-15 · v1.80.0 · staging only

### Reply works: the screen sends only which email and the text

**Found** in a read-only review of the email system (2026-11-14). The Email
tab's Reply posted `{ to: lastEmail.from, subject, message, threadId }` to
`POST /api/emailsync/reply`, which existed in no service, on staging or
production. Every reply failed with a 404 that only reached the browser
console, and the composer had already closed, so the text was lost too. On
the Sent tab, `lastEmail.from` was the firm itself, so a reply would have
gone to the firm's own mailbox.

**Decision** (with signup-login v1.29.0 and mail-service v0.15.0):
- The screen sends `{ messageId, body }` (`Email/reply.js`, `replyRequest`).
  signup-login works out the recipient (the email's client), the subject,
  the mailbox and the threading from the stored email. The browser never
  chooses who a reply goes to.
- The composer stays open with the text until the server accepts the reply.
  A failure shows the server's reason (`replyFailureMessage`). Send is
  disabled while a reply is on its way.
- No re-fetch after sending: the sent copy reaches the thread with the next
  sync (about 2 minutes). The toast says so.
- Reply all, Forward and the paperclip are disabled
  (`REPLY_ACTIONS_AVAILABLE`). None of them works on the server yet: Reply
  all and Forward went through the same call as Reply, and the paperclip
  did nothing.

**Not changed:** `api.js` `replyEmail` keeps its address; only what is
posted changed.

Tests: `Email/reply.test.js` (request, failure text, and the screen's wiring
in the source; render tests are blocked in this repo). Mutation-checked.

---

## 2026-11-11 · v1.79.0 · staging only

### Every contact phone on screen shows its country code

Asked for: phone numbers should display the correct international country
codes. v1.69.0 did this on the account page only; the Contacts list still
showed "919175981613", with no visible "+91".

- **Now the Contacts list's Phones column and the invoice preview's "To"
  block use the same `contactPhonesText` / `formatPhone` as the account
  page.** Those are the only places a contact's phone is displayed as
  text. The invoice preview's client details are not saved with the
  invoice, so this is display only too.
- **Checked against staging data** (masked): of the 6 stored numbers, 3
  read as +91 India and 2 as +1 US, each matching how it was entered. One
  11-digit number starting with 1 is not a valid US number and stays as
  typed - no country code can be shown for it without guessing.
- **Not changed:** the contact forms' phone inputs (they already show the
  flag and code), the CSV import preview (shows the file as uploaded), and
  invoice PDFs.
- **Found, not changed:** the invoice preview's "From" phone is a
  hardcoded placeholder, `+1 (555) 123-4567` (`CreateInvoiceDrawer.js`,
  `companyInfo`); nothing sets the firm's real number.

Tests: country codes of 1, 2 and 3 digits (US, UK, UAE, Australia, China)
added to `contactPhones.test.js`.

---

## 2026-11-13 · v1.78.0 · staging only

### Opening an email is quiet: no "Mark as read" toast, no re-fetch

**Asked for:** no "Mark as read" notification on every click; it made the
Email tab feel poor.

**What a click did:** it showed the toast, called the mark-read endpoint and
then fetched the whole mailbox again (about 21 MB for the largest firm on
staging), on every click, including threads that were already read.

**Decision:**
- No toast. Opening an email is not an action that needs confirming. Other
  messages ("Reply sent" and the like) are kept.
- Only an unread thread is marked read (`isUnread`, the same test as the
  Unread tab and count).
- The thread shows as read at once (`markReadLocally`), with no re-fetch.
  If the server call fails, it is logged and the next refresh shows the
  thread as it really is.

Tests: `Email/emailTabs.test.js`. Mutation-checked.

---

## 2026-11-13 · v1.77.0 · staging only

### The Email tab counts every connected mailbox as the firm's side

**Reported:** emails composed from the PMS reached the client but were not
in the account's Sent tab, and the client's reply was not in Inbox.

**Cause:** in signup-login, not here. Its `/communications` looked synced
rows up by the caller's login address, while rows are stored under the
mailbox address. The tester was a team member connected to the firm's
shared mailbox, so the server returned nothing. Fixed in signup-login
v1.26.0 / v1.26.1, which also returns the caller's connected mailboxes as
`mailboxes`.

**Decision (this app):** the tab treats every mailbox in that list as the
firm's side, instead of the user's Gmail address alone
(`Email/emailTabs.js`, moved out of `EmailViewer.js` unchanged otherwise).
- A user connected only through Zoho, IMAP or Outlook has no Gmail
  address, so the tab never even loaded for them. It now loads once the
  user is known.
- With no list (an older server), the Gmail address is used as before.
- The list holds connected mailboxes only, never the login address. On
  staging the tester's login is also a client contact's address; counting it
  would have filed that client's replies under Sent.

**Not changed:** the tab still downloads the whole mailbox each time it
opens (about 21.7 MB for this firm on staging) and filters it here.

Tests: `Email/emailTabs.test.js` (the rules, plus the wiring in
`EmailViewer.js`, checked in the source). Mutation-checked.

---

## 2026-11-13 · v1.76.0 · staging only

### The browser tab shows the SNP mark and "SNP Taxes & Financials PMS"

**Asked for:** replace Create React App's favicon with the SNP Taxes &
Financials logo, and the tab title with "SNP Taxes & Financials PMS", the
same on the Admin, Team Member and Client portals.

**Decision:**
- Title, description and installed-app name are "SNP Taxes & Financials
  PMS" (short name "SNP PMS"). The title was "React App".
- `favicon.ico` (16, 32, 48 and 64 px), `logo192.png` and `logo512.png`
  are the SNP "S" mark on a transparent square. The full logo, with its
  lettering, is unreadable at 16 px.
- Admins and team members use this app, and clients use the client portal; the same files went into both (`pms-client-multitenant` v1.18.0).
- The mark was cut from the admin app's `src/Images/logoAdmin.png`
  (730 × 341), the largest copy of the logo in either repo. The mark is 172
  × 249 px there, so `logo512.png` (used only when the app is installed on
  a phone or desktop) is enlarged about 2× and slightly soft. The tab icon is
  sharp.

**Rejected:** `src/Images/Logo.svg` in the admin app. It is not the SNP mark
but a generic two-shape placeholder.

**Note:** browsers cache favicons hard. After the deploy, a hard refresh
(Ctrl+Shift+R) may not be enough; reopening the tab or clearing the site's
cached images is.

Tests: `src/brandAssets.test.js` checks the title, icon links, manifest
names, icon sizes, and that none of Create React App's icons is left.

---

## 2026-11-12 · v1.75.0 · staging only

### The signer's name and email are readable inside a placed field

**Asked for:** the name and email on a placed field should be inside the
box, in a font people can see.

**What was happening.** DocuSeal already writes the field's title, the
signer's "Name (email)", inside the box (`withFieldPlaceholder`). It draws
it as a placeholder in light grey at 30% opacity (DocuSeal's area.vue:
`before:text-base-content/30`), so it could not be read, least of all on a
dark page. The name that could be read was on the dark bar above the box,
which DocuSeal shows only on hover.

**Decision:** one rule in `docuseal-dark-theme.css` draws that placeholder
dark (#111827), bold, at 12px, and wraps a long email inside the box. The box
keeps DocuSeal's light tint per signer, so dark text reads on it whatever
the page underneath.

- The stylesheet reaches the builder as part of the app's global CSS: the
  builder is not in a shadow DOM, and the `customCss` prop receives no
  string from a CSS import. Its existing rules are already live this way
  (checked in the staging CSS).
- Display only. Field names, titles and what is sent are unchanged.

**Tradeoff accepted:** on a very small box, 12px text can run past the
box's edge instead of shrinking. Before this change it shrank until it
could not be read.

Tests: `builderOptions.test.js` checks the rule in the stylesheet.

---

## 2026-11-12 · v1.74.0 · staging only

### The signature builder offers only fields named for a signer

**Asked for:** each signature field on the page should show whose it is -
the signer's name and email on the box.

**What was happening.** Each signer already had their own fields in the
builder ("Signature - Name (email)", from `signerFields`), and a field
dragged from that list shows its name on the box (`withFieldPlaceholder`).
But the generic Default grid was also offered, and a field dragged from it
is named "Signature Field 1", with no signer on it.

**Decision (the user's choice):** `onlyDefinedFields={true}` and
`withCustomFieldsTab={false}`, so the only fields on offer are each
signer's own. Every field type stays available per signer: Text, Signature,
Initials, Date, Date signed, Number, Image, Checkbox, File and Phone.

The box shows the field's name as one line, "Signature - Name (email)".
DocuSeal draws that name itself; its layout on the box is not ours to set.

**Also found, not changed:**
- The "Send for signature" refusal behind the builder ("No recipient has a
  field...") was a fault in esignature-backend v1.10.0, fixed in v1.11.0. A
  contact name stored with two spaces did not match the role DocuSeal saved
  with one.
- **"Sign yourself" stays (the user's choice).** It creates a real request
  addressed to the logged-in admin, so the document shows "Waiting for
  Signature" until the admin signs it, even though no client was emailed.

**Rejected:** keeping the generic grid alongside. Admins would keep placing
unnamed fields.

Tests: `builderOptions.test.js` checks the builder's props in the source.

---

## 2026-11-12 · v1.73.0 · staging only

### Send for Sign says why it cannot open

**Reported:** on the vardhankulkarni account, Send for Sign did nothing.
The browser console showed a 400 from `GET /api/generate-token`.

**Cause:** not a fault in the signing changes. Before the builder opens,
the server lists who can sign: the account's activated contacts with an
email. That account's only contact, created on 23 Sep, has never been
activated, so the server answered 400 "No activated contacts found for this
account" (read-only check of the staging log and database).
`toggleSignStatus` only wrote errors to the console, so the click looked
dead.

**Decision:** show the reason as a toast (`Documents/signStartError.js`).
- No activated contact: "No one on this account can sign yet", with
  "Activate at least one contact on this account, then send for signature
  again."
- Any other reason from the server is shown as given, under "Could not open
  the signature screen". With no reason (network down, an HTML page),
  "Please try again."

The no-contact case is recognised by its message, not by the 400 alone: the
server also uses 400 for a missing file URL. If the wording ever changes,
the admin still sees the server's message, under the general title.

**Rejected:**
- Hiding Send for Sign on accounts without an activated contact. That costs
  a request per menu open, and the admin would not learn why it is missing.
- Changing the backend. Its message was already clear; only the screen
  dropped it.

Tests: `signStartError.test.js` covers the three cases, odd error shapes
and the wiring in `FolderTreeView.js`. Mutation-checked.

---

## 2026-11-12 · v1.72.0 · staging only

### A "Date signed" field that always prints MM/DD/YYYY

Asked for: DocuSeal dates should read mm/dd/yy, not dd/mm/yy.

**What was actually happening.** The signed document was already
MM/DD/YYYY: every date field placed on staging over the past week stored
`preferences.format: "MM/DD/YYYY"` (read-only check through DocuSeal's
API), because the builder offers only that format (`dateFormats`). The
day-first date is the date picker in DocuSeal's signing form. That form uses
the browser's own `<input type="date">` (DocuSeal's date_step.vue), which
always shows the date in the order of the signer's computer region: day
first on an Indian-region computer, month first on a US one. Neither this
app nor DocuSeal can change that.

**Decision (the user's choice of four):** add DocuSeal's "Date signed"
field (`datenow`) to each recipient's field list, next to Date. It fills
itself with the day the person signs, in MM/DD/YYYY, and shows no picker,
so every signer sees month first. The pickable Date field stays, for dates
the signer must choose.

- The per-recipient field list moved, unchanged, from `FolderTreeView.js`
  into `Documents/signerFields.js` so it can be tested. Its one addition is
  "Date signed". Both date fields now state `format: "MM/DD/YYYY"`
  themselves (`DATE_FORMAT`); the builder's `dateFormats` uses the same
  constant. The value is unchanged.
- DocuSeal hides `datenow` from its own field grid but accepts it as a
  predefined field, which is how this list is offered.
- Already-sent documents are not touched.

**Rejected:**
- Replacing Date with Date signed: signers could no longer enter a date of
  their choosing.
- A text box that only accepts MM/DD/YYYY: no calendar, and the value is
  stored as text.
- Leaving it: PDFs and US clients were already fine, but staff testing on
  Indian-region computers kept seeing day first.

Tests: `signerFields.test.js` (the old fields unchanged, Date signed added,
both date fields MM/DD/YYYY).

---

## 2026-11-12 · v1.71.0 · staging only

### The documents tree refreshes every 5 seconds

Asked for: when a document is uploaded, the other side should see it very
quickly. The tree already refreshed itself (v1.63.0), but every 30 seconds,
so a client's upload could take half a minute to appear. On staging today
the 30-second ticks were visible in the server log, so the mechanism worked;
it was the wait that read as "no auto refresh".

- **`QUICK_INTERVAL_MS` = 5 seconds**, added to `lib/autoRefresh.js` for
  screens where someone else's change should show up almost at once. Only
  the documents tree uses it (`FolderTreeView.js`). 5 seconds is the
  shortest interval the shared rules allow.
- **Everything else about refreshing is unchanged.** It runs only while the
  tab is visible, at once on return to the tab, never two requests at once,
  and it pauses while a menu, drawer, viewer, dialog or the signature
  builder is open. An unchanged tree is not re-rendered (`keepIfSame`), so
  a tick that finds nothing new does nothing visible.
- **What it costs the server.** Measured on staging, read-only:
  `GET /accounts/docs/files/list` walks the account's folder from disk
  synchronously, about 80 ms for the largest account (2,403 files, 550 kB,
  710 ms cold) and much less for a typical one. So a poll on a very large
  account blocks folder-management for ~80 ms, now up to 12 times a minute
  per open documents tab. Fine at the firm's size; if many staff keep huge
  accounts open, the server should send a cheap "changed since" answer
  first or push changes instead (below).
- The client portal's tree does the same (client v1.17.0), so the firm's
  uploads reach the client just as quickly.

**Rejected:**
- Below 5 seconds. Each tick is a full folder walk on the server, and 5 seconds
  already feels immediate next to the instant refresh on returning to the tab.
- Pushing changes (WebSocket or server-sent events) from folder-management.
  That would be near-instant, but it needs a new endpoint, a new nginx
  location on both servers, and a production nginx change. Worth it only if
  polling cost becomes a problem.
- Speeding up every screen. Most screens change only when the same person
  acts, and they already reload after their own actions.

Tests: `lib/autoRefresh.test.js` (the 5-second tick), and
`Documents/documentsRefresh.test.js` (the tree uses it and still keeps an
unchanged tree).

---

## 2026-11-12 · v1.70.0 · staging only

### Send for signature reports who was actually sent to

Reported: with two recipients, placing a signature field for the first only
still emailed both. The fix is on the server (esignature-backend v1.10.0):
only recipients with a field on the page are invited, and the rest come
back as `skipped`.

- **The success message now counts from the server's answer.** It used to
  say "Sent to 2 recipient(s)" from the builder's list, which is everyone
  on the account. Now it says, for example, "Sent to 1 recipient(s)" with
  "Not sent to Nithish TEst - no field was placed for them."
  (`sendResultToast`, `Documents/sendResult.js`).
- **If nobody has a field**, the server refuses and its message is shown
  as an error by the existing handler. Nothing is sent.
- **Unchanged:** the "sign in order" checkbox and what it sends
  (`signInOrder`), the builder, and its recipient list.
- An older server answer without `skipped` still gives the old message,
  so the two deploys can land in either order.

Tests: `sendResult.test.js`.

---

## 2026-11-10 · v1.69.0 · staging only

### Account page phone numbers in international format

Reported on v1.68.0: "919175981613" is hard to read; it should be properly
formatted, with a space between the country code and the number. It now
shows as "+91 91759 81613" (`formatPhone`, `contactPhones.js`). Display
only - nothing stored changes. This reverses v1.68.0's "shown as stored".

- **`libphonenumber-js` 1.13.15, pinned exactly.** It knows each country's
  code and grouping. The contact form's react-phone-input-2 has the same
  data, but bundled inside its code and not exported. Hand-written rules
  would mis-split codes of 1 to 3 digits. MIT, no dependencies, released
  October 2026. Default metadata (~80 kB).
- **Unrecognised numbers are left exactly as stored.** A number is
  formatted only if, read with a "+" in front, it is a valid number. A
  10-digit US number imported without its country code ("2025550143")
  would otherwise read as Egypt "+20 2 5550143" - a wrong number shown
  confidently - so it stays as typed. Free text such as "ext. 42" is left
  alone too.
- **The Contacts list is unchanged** and still shows the raw digits; it
  was not part of the request. Using `formatPhone` there would make them
  match.

Tests: `contactPhones.test.js` now 11. Mutation checks - no validity check,
no spacing, no "+" added, blanks kept - each fail a test.

---

## 2026-11-09 · v1.68.0 · staging only

### The account page's contacts show their phone number

Asked for: the account's contact information in the admin portal should
show the registered phone number with the contact's name and email. It now
appears as a third line under the email on the account page's Contacts
card.

- **Frontend only.** The account details already return each contact's
  `phoneNumbers` - the populate leaves out only the password and live
  tokens - so no backend change was needed.
- **Shown as stored, comma separated** (`contactPhonesText`,
  `src/pages/AccountDashboard/contactPhones.js`), the same as the Contacts
  list. The contact form saves digits with the country code and no "+".
  Formatting them here alone would make one number look different on two
  screens, and adding a "+" would be wrong for imported numbers saved
  without a country code.
- **Blank entries dropped.** Imports with an empty "Phone" column store
  `[""]`; on staging 40 of the 44 stored entries are blank. With no
  number the line reads "No phone number", so every card has the same
  three lines.
- The "add existing contact" pickers on the same page are unchanged.

Tests first: `contactPhones.test.js` (7). Mutation checks - blanks kept,
no trim, a single string ignored - each fail a test.

---

## 2026-11-05 · v1.67.0 · staging only

### The migration import reads the ZIP in the browser and sends its files one by one

**Why:** Import → "Upload folder to account" sent each ZIP whole to
folder-management.
- nginx refuses anything over 200 MB, so large clients could not be
  migrated.
- The service held the ZIP in memory, so one big upload could stop document
  handling for every firm.
- A network drop meant starting again.
- After any error the page said only "Upload failed".

**What:** `AccountTable.js` now reads the ZIP with zip.js (`readZip.js`) and
hands its entries to `runImport` (`zipImport.js`). That module asks
folder-management which files are already there, uploads the rest four at a
time, and then marks the account complete. The new routes are folder-management
v1.9.0; there is no nginx change.

**Decisions:**
- **zip.js 2.7.57, not JSZip** (which the folder upload drawer already
  uses). JSZip loads the whole ZIP into memory first. zip.js reads the ZIP's
  directory and then each entry through Blob slices, so a multi-GB ZIP is
  fine. It is pinned exactly, released January 2025, and has no
  dependencies. Web workers are off (`configure({ useWebWorkers: false })`)
  because their script would need serving separately under Create React
  App. Decompression uses the browser's own `DecompressionStream`.
- **Resume by re-running.** Files already in the account with the same size
  are skipped, so after a drop, a Cancel or a closed tab, the same ZIP is
  simply uploaded again. Nothing is stored in the browser.
- **Retries:** a network error or `408/429/5xx` is retried after 1 s, 3 s
  and 9 s. A refusal (`409` conflict, `413` too large, `403` read-only,
  `400` invalid) is reported, not retried. `507` (server nearly out of disk)
  and `401` (signed out) stop the whole import with a plain message.
- **The account is marked complete** (its "Incomplete Data" tag removed)
  only when every file arrived and nothing was reported. Anything less
  leaves the tag, so the account still shows as unfinished.
- **What is skipped:** `__MACOSX/`, `.DS_Store`, `Thumbs.db` and
  `desktop.ini`. These are OS clutter; the old route skipped only
  `__MACOSX`. A path that appears twice in a ZIP is imported once and
  reported. Password-protected entries are reported, not sent.
- **No size check on the ZIP itself.** Only a file inside it over the
  server's limit (190 MB) is reported.
- **Leaving the page asks first** (`beforeunload`) while an import runs,
  because closing the tab stops it.
- `accountDocsAPI.uploadAccountFolderZip` and its route are kept but no
  longer used by this page.

**Tests first:**
- `src/pages/Import/zipImport.test.js` (30 tests) uses a fake API and
  covers resume, retries, give-up, refusals, the disk and sign-out stops,
  Cancel, damaged entries, the concurrency cap, chunked prepare (5,000 per
  request), progress totals, an empty ZIP and finish failing.
- `api.test.js` checks the three calls: account and path go in the query,
  so the server can check them before reading the file. Its axios mock now
  also records the request options.
- Mutation checks: never retrying, finishing despite problems, re-sending
  existing files, no concurrency cap, low disk not stopping, `__MACOSX` kept,
  Cancel ignored, conflicts uploaded anyway, and an empty ZIP marked complete
  were each caught.
- Suite: 424/424. The build includes zip.js.

---

## 2026-11-02 · v1.66.0 · staging only

### Say where the browser is going before leaving for a sign-in page

The user: when connecting a mailbox redirects to the provider, show a
message or page saying so. Connect with Google, Microsoft or Zoho used to
set `window.location.href` at once - the app vanished into another site
with no word.

Now `ProviderRedirectNotice` (Settings) covers the page with "Taking you to
Microsoft to sign in", says the user signs in on the provider's own page so
ClientGage never sees the password, and that they come back here once the
mailbox is connected. It goes on by itself after 1.5 s
(`REDIRECT_DELAY_MS`); **Continue now** goes at once, **Cancel** stays.

- Same URLs as before, opened with `location.assign` - nothing about the
  sign-in itself changed, nor the server side.
- Coming back with the browser's Back button can restore the page from
  the cache with the notice still up; `pageshow` (persisted) clears it.
- Wording and timing live in `providerRedirect.js`, tested (render tests
  are blocked here); it goes at most once however it is triggered.
- The address-box route ("Connect your email" → Google/Microsoft/Zoho) calls
  the same three handlers, so it gets the notice too.

---

## 2026-11-01 · v1.65.0 · staging only

### The Compose drawer reports what actually happened

It showed "Email Sent" whenever the request returned, whatever the server
said. Since account-contact v1.13.0, Compose sends from the firm's own
mailbox, so a firm with none connected has every email refused - and staff
were still told it was sent. (Before, it went out from a hard-coded
personal Gmail, which is why this never surfaced.)

`composeOutcome` (`src/pages/AccountDashboard/Email/composeOutcome.js`)
reads `{ emailsSent, failed, failures }` (failures since account-contact
v1.13.1):

- all sent → "Email Sent", drawer closes, as before
- none sent → "Email not sent" with the reason (e.g. "No mailbox is
  connected that can send. An admin can connect one in Account Settings
  under Email Sync."), and the drawer **stays open** so the draft is not
  lost
- some sent → "Sent to N of M", naming who was missed and why
- an older server without `failures`: names the failed addresses; an
  unreadable answer is never reported as success

---

## 2026-10-30 · v1.64.0 · staging only

### The activation badge reads the contact, not the account entry

Reported: "Pending Activation" on contacts already using the client portal.
The badge added in `e7b0645` read `activationStatus` / `isActivated` from
the account's contact entry - fields only a per-account activation backend
would send, and that backend was never merged (account-contact `1d7682f`,
reverted). Both were always undefined, so every login-enabled contact fell
through to "Pending". On staging 26 of 32 such contacts were activated.

Now `activationStatusOf(c.contact)` (`src/pages/AccountDashboard/
activationStatus.js`) decides it from the contact record, where
account-contact keeps the truth: activated → Active; otherwise the link's
`activationTokenExpires` gives Pending or Link Expired; no link → Not
Activated. Janavi's four badge styles are kept.

Paired with account-contact v1.12.0, which stops Login off/on and Resend
de-activating a client (the other half of the report) and keeps
`activationTokenExpires` in account details while dropping the password
hash and tokens.

If per-account activation is merged later, this one function is where the
badge changes.

---

## 2026-10-29 · v1.63.0 · staging only

### Auto refresh on every data screen, through one shared hook

The user: auto refresh "works for some screens and for some it doesn't" -
fix it, in both the admin app and the client portal.

**One shared mechanism.** `src/lib/autoRefresh.js` (`startAutoRefresh`,
`keepIfSame`) and `src/hooks/useAutoRefresh.js`. Every 30 seconds while the
tab is visible, and at once on return to the tab or window; nothing while
hidden; never two requests at once; a failed refresh is logged and the next
one still runs; nothing below 5 seconds is accepted. Before this, each screen
that refreshed had its own copy of a setInterval block, with no overlap guard
- and most screens had none, which is why it "worked on some screens".

**Quiet, or not at all.** A screen's normal load usually shows a spinner,
toasts on failure, or clears the list on error. Called every 30 seconds that
would blink the page, stack error toasts, or - where the spinner replaces the
page - unmount an open dialog. So each screen refreshes through a silent path:
no spinner, no toast, a failure keeps what is shown.

**`keepIfSame`.** A quiet refresh hands back the current object when the
server's answer is identical, so React does not re-render. Without it the
shared table jumps back to page 1 every 30 seconds, and chat views scroll to
the bottom.

**Paused while the user is working.** Each screen passes `enabled: false`
while a form, drawer, dialog, signature, upload or save is open or running.

**React Query screens** (accounts, contacts, jobs, tasks, invoices, account
pipelines, payments) take `refetchInterval` instead - React Query already
pauses in a hidden tab, refetches on focus and keeps unchanged data
identical. The two drag-and-drop boards pause while a card is dragged or any
change is saving (`useIsMutating`), so a refetch cannot pull a card back.

**Not refreshed, on purpose:**
- forms - organizer and proposal editors, new proposal, pipeline and
  proposal templates, the import screens, firm settings, My Account
- the account invoice queries (InvoiceList, and Payment's invoice query):
  their queryFn PUTs an "Overdue" status, a write that must not run on a
  timer. They still refresh on return to the tab, as before
- the header badge polls and Communication's chat polls: they already
  refreshed correctly and are left as they were

**Changed polls:** Inbox+ polled every 20s even in a hidden tab and never on
focus; it now uses the hook (still 20s). Internal communication had none; it
now refreshes the list and the open chat every 15s, dropping an answer for a
chat the user has since left.

**Checked by:** a Babel script over every call - inside a component, a
top-level statement, before any early return, and nothing read during render
used before it is declared - proven on deliberately broken input; ESLint
`no-undef` and `rules-of-hooks` on every changed file against the previous
commit (three pre-existing undefined names, none new); the core's 14 unit
tests; the full suite (363) and a production build.

**Pre-existing, found on the way, not changed:** Payment.js calls an
undefined `isInvoiceOverdue`; several `invalidateQueries([...])` calls use
the v4 array form, which in v5 matches every query.

---

## 2026-10-28 · v1.62.0 · staging only

### Zoho mailboxes sign in with Zoho where the server supports it

**Decision:** a Zoho address in the "Connect your email" box, or the Zoho
provider button, goes to Zoho sign-in (signup-login v1.22.0) when
`mailProviders.zoho.available` is true, and to the password form otherwise.
A mailbox connected this way shows "Zoho · signed in with Zoho" and has its
own Disconnect.

**Why:** the user asked to remove app passwords provider by provider. Zoho
with two-factor sign-in required one; signing in with Zoho does not.

**Recognising Zoho:** by the address's domain or the discovered IMAP host
(`imapProviderIdFor`), so a firm's own domain on Zoho - found through its MX
record as imappro.zoho.* - signs in too, and a personal zohomail address is
recognised even if the lookup fails.

**Nothing changes where Zoho sign-in is not set up:** `zoho` is unavailable
by default and in any environment without the ZOHO_* settings, so the box and
the button behave exactly as in v1.61.0 - the password form.

---

## 2026-10-27 · v1.61.0 · staging only

### One "Connect your email" box instead of a row of provider buttons

**Decision:** the Email Sync tab's "Add a mailbox" leads with one address
box. Continue asks signup-login's `/imap/discover` who runs the address, and
`routeForDiscovery` (`src/pages/Settings/connectRoute.js`) sends it to Google
sign-in, Microsoft sign-in, or the password form with the server filled in.
The seven provider buttons stay, behind "Choose your provider instead".

**Why:** the user compared this with TaxDome, where connecting a mailbox
feels like typing an email and a password. For Gmail and Outlook that is
the provider's own sign-in page (OAuth), which we already had - but people
had to know to pick the right button, and a firm on Google Workspace or
Microsoft 365 with its own domain had no way to tell which one was theirs.
The server already knew; it now says so (signup-login v1.21.0).

**When the right door is not open:** if the server cannot connect that
provider yet (Microsoft before the Azure registration, IMAP without
`MAIL_SECRET_KEY`), the box says so instead of redirecting to a 503.

**If the lookup fails:** the password form opens with its manual server
fields, which is what the old form did on the same failure.

**Rejected:** detecting the provider in the browser. Workspace and 365
domains can only be recognised from their MX records, which needs the server.

**Not changed:** the tab bar, the connected-mailbox list, the IMAP form, and
the Gmail/Microsoft redirects themselves.

---

## 2026-10-24 · Test harness (staging only)

### A static guard against module-scope hooks, and why not a render test

The only test here was Create React App boilerplate asserting the app
renders a "learn react" link. It does not, and has not for a long time —
it had been failing silently because nobody ran it. Removed.

**What replaced it: `src/__tests__/noModuleScopeHooks.test.js`.** It parses
every source file with `@babel/parser` and fails any `use*` call that has
no function parent.

**Why this one test, before any other:** it encodes the v1.48.0 outage. A
hook at module scope throws on *import*, so it does not break one screen —
it kills every route, as a white page, in production, while the build still
succeeds. Nothing in the normal pipeline catches it.

**Why static rather than a render test:** no provider tree to construct, so
it cannot go stale when the stack changes; it covers all 292 files rather
than the few a render test would reach; and it runs in about 4 seconds
warm. A render test would check one component and break for unrelated
reasons.

**It proves itself.** Five self-tests assert the detector flags a
module-scope hook, flags the exact v1.48.0 shape, and does *not* flag hooks
inside components, custom hooks or arrow components. A guard that cannot
fail is worth nothing.

### Render and component tests are currently blocked

An import smoke test on `App.js` was attempted and abandoned. The chain:

1. `react-router-dom@7.15.1` declares `main: ./dist/main.js`, **which does
   not exist**. Only its `exports` map is correct, and CRA 5 ships jest 27,
   which cannot read exports maps.
2. Mapping that exposed `react-router/dom`, another exports subpath.
3. Then jsdom under jest 27 has no `TextEncoder`, which react-router 7
   needs at import.
4. Then an untransformed ESM dependency — `Unexpected token 'export'` —
   and the single test took **384 seconds**.

**Decision: stop there.** Steps 1–3 are fixed and kept (`moduleNameMapper`
in `package.json`, a `TextEncoder`/`TextDecoder` polyfill in
`setupTests.js`) because they are correct and are prerequisites for any
future component test. Step 4 needs `transformIgnorePatterns` work, or
migrating off `react-scripts` to Vite — a real project, not a test fix.

**What that means in practice:** unit tests of pure modules work today,
component and render tests do not. Do not plan on a render test here until
step 4 is resolved.

### Mocking axios: CRA sets `resetMocks: true`

It strips the implementation from every `jest.fn` before each test, so a
mock built from `jest.fn()` loses its body and silently records nothing —
the failure looks like wiring, not configuration, and took a diagnostic run
to find. `src/services/api.test.js` uses plain functions and counts calls by
hand for that reason.

---

## v1.59.0 · `91be04a`

### Encode the attachment id before putting it in the URL

**Decision:** `encodeURIComponent(attachmentId)` in
`services/api.js#getAttachmentData`.

**Reasoning:** Gmail attachment ids are opaque and can contain characters
that change the meaning of a URL path. Unencoded, the request reached a
different path than intended and returned 404 or 500 — which looked like a
missing document rather than a malformed request.

---

## v1.58.0 · `4832b84`

### An audit call must not block opening a document, and opening must not download

Two fixes in `FolderTreeView.js`.

**The audit call** was awaited before the document opened, so a failing or
slow `viewDocument` call stopped the open entirely. Now wrapped:

```js
try {
  await accountDocsAPI.viewDocument({ filePath: fullPath });
} catch (auditErr) {
  console.error("VIEW audit failed (document still opens):", ...);
}
```

**Reasoning:** the audit row records that someone looked at a document. It is
a record *about* the action, not part of it. Letting it block means an audit
problem presents as a broken document. The same reasoning produced
folder-mangement v1.5.0 on the server side.

**Opens were downloading** because the fallback path rendered a bare iframe,
and `express.static` serves `docx`, `xlsx`, `heic`, `msg`, `eml`, `rtf` and
`zip` with content types browsers download rather than render. The fallback
now routes through the same viewer as the normal path, which offers an
explicit download rather than forcing one.

---

## v1.57.0 · `c1e3d15`

### Offer sequential signing without making it the default

**Decision:** a `signInOrder` checkbox, defaulting to off.

**Reasoning:** DocuSeal's `order` parameter defaults to `"preserved"`
(sequential), which is why only the first recipient was being notified. Most
of this firm's requests want both parties notified at once. Sequential is
genuinely wanted sometimes, so it is offered rather than removed.

---

## v1.48.0 · `065a50f`

### The blank-screen incident — read this before editing the large files

**What happened:** two `useState` calls landed at **module scope** in
`FolderTreeView.js`, so the file threw
`TypeError: Cannot read properties of null (reading 'useState')` on import.
That killed not one screen but **every route in the app** — a white page in
production.

**Root cause:** the edit was anchored on the text
`const [showBuilderFor...]`, which matched the **commented-out copy** of the
component rather than the live one. The new lines were inserted relative to
dead code, outside the component body.

| file | total lines | commented |
|---|---|---|
| `src/pages/AccountDashboard/Documents/FolderTreeView.js` | 5,984 | 2,258 |
| `src/pages/Settings/MyAccount.js` | 2,860 | 930 |

**Decision:** in these two files, use **line-targeted edits**, never textual
anchors. Confirm the anchor is unique first:

```bash
grep -n "<anchor>" src/pages/.../File.js
```

**Rejected — deleting the commented-out code.** It is the obvious fix and the
right one eventually, but it is a ~3,200-line deletion across two files that
are under active change, and nobody has confirmed none of it is still wanted
as reference. Recorded here so the cost of keeping it stays visible.

**How it was found:** a jsdom harness that imports the built bundle and
reports `root children: N`. `0` means the app did not mount. Worth
rebuilding if it happens again — nothing in the normal build output catches
this, because the build succeeds.

---

## v1.46.0 / v1.45.0 · `30eb44b`, `a863975`

### Reviewer notes are a heading with an append-only log; Notes stays the default tab

**Decision:** reviewer notes render as a heading with entries appended
beneath, with no edit control. The default tab on the account page remains
**Notes**.

**Reasoning:** a reviewer note records what was observed at a point in time;
an editable entry stops being a record. The server-side constraint lives in
account-note-backend v1.2.0 and v1.3.0.

The default tab was briefly changed to Reviewer Notes and reverted — ordinary
notes are what people reach for most often.

**Rejected — an edit control and a plus icon on reviewer note entries.** An
earlier implementation added both and defeated the guarantee the feature
exists to provide.

---

## v1.44.0 · `6e74ec8`

### Trash must not hide items the server could not attribute

**Decision:** show items the server returned without attribution rather than
filtering them out.

**Reasoning:** filtering made documents vanish from Trash entirely — the user
could neither see nor restore them, and nothing said why. An item shown
without an attributed actor is still recoverable; an item hidden is not.

---

## Standing constraints

### `DISABLE_ESLINT_PLUGIN=true` in the build is a hazard

It is set in `package.json`'s `build` script because the build otherwise
fails on pre-existing lint errors. The cost is that **`no-undef` is also
suppressed**, so an undefined identifier compiles cleanly and reaches
production as a runtime error.

Removing it means fixing the accumulated lint debt first. Until then, do not
rely on the build to catch a typo'd identifier.

### Capture the real exit code when building

Piping the build through `tail` reports `tail`'s exit status, which is always
0. A build that died partway then looks successful. This has produced a
"successful" build with no JS emitted at all.

### No secret may appear in a `REACT_APP_*` variable

Everything prefixed `REACT_APP_` is compiled into the bundle and readable by
anyone who loads the page. `DOCUSEAL_API_KEY` in particular stays server-side
in esignature-backend. This applies to any new key, without exception.

### One missing env var breaks one feature, silently

`services/api.js` fans out to 15 backends, each behind its own
`REACT_APP_*` variable. A missing one fails only the screen that uses it, so
it presents as a code bug rather than as configuration.

---

## Known issues, not yet fixed

| issue | detail |
|---|---|
| ~3,200 lines of commented-out duplicate code | In `FolderTreeView.js` and `MyAccount.js`. Has already caused one production outage. |
| `DISABLE_ESLINT_PLUGIN=true` | Suppresses `no-undef`; undefined identifiers reach production. |
| Three state systems | Redux Toolkit, React Query and Context are all in use. Nothing documents which owns what. |
| Hardcoded production URL fallbacks | Around a dozen across the repos, of the form `process.env.X \|\| "https://www.snptaxes.com/..."`. A missing variable silently targets production instead of failing. |
