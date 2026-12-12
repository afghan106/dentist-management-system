# 🔑 License Creator — DEVELOPER ONLY

> ⚠️ **NEVER give this folder to a customer.** It contains the private
> key (`keys/developer-private-key.pem`). Anyone who has this key can
> create licenses for free. Keep it only on YOUR computer.

## How selling works

1. The customer installs the app and opens it. It shows an
   **activation screen** with a **Hardware ID** and a request code
   that starts with `DM-REQ.`
2. The customer sends you the request code (photo, WhatsApp, …).
3. You run the creator (below) and send back the license code
   (`DM-LIC.…`).
4. The customer pastes it into the app → the app unlocks.
   The license only works on THAT computer.

## Create a license — the easy way (GUI)

Double-click **START-LICENSE-CREATOR.bat** — a page opens in your
browser:

1. Paste the customer's `DM-REQ.…` code (or use the
   **Paste from clipboard** button) → the page automatically shows
   which PC the license will work on.
   **For your own computer** you don't need a code at all: the page
   detects this PC's Hardware ID by itself — click **Use this PC**.
2. Type the customer name, choose the plan, tick **Cloud Sync**
   if this customer paid for it.
3. Click **Create License** → copy the `DM-LIC.…` code and send
   it to the customer.

Command line for your own PC: `node cli.js --thispc --name "My Clinic" --plan lifetime --features cloudSync`

(Or run it by hand: `node gui.js`, then open http://localhost:4781)

## Create a license — command line

```
node cli.js --request "DM-REQ.…" --name "Smile Dental Clinic" --plan lifetime
```

Options:

| Option       | Values                                             | Meaning                          |
|--------------|----------------------------------------------------|----------------------------------|
| `--request`  | the customer's `DM-REQ.…` code (required)          | locks the license to their PC    |
| `--name`     | customer / clinic name                             | shown in the app's Settings      |
| `--plan`     | `trial` · `monthly` · `yearly` · `lifetime`        | how long the license works       |
| `--days`     | number (only for `trial`, default 30)              | trial length                     |
| `--features` | `cloudSync`                                        | extra features in this license   |

Plans: monthly = 30 days, yearly = 365 days, lifetime = never expires.

## Cloud Sync feature

Cloud Sync is **optional per license**:

```
node cli.js --request "DM-REQ.…" --name "Smile Dental Clinic" --plan yearly --features cloudSync
```

- License **with** `--features cloudSync` → the customer can use
  Settings → Cloud Sync.
- License **without** it → Cloud Sync is locked in their app.

## Examples

Trial for 14 days, no cloud sync:
```
node cli.js --request "DM-REQ.…" --name "Dr Ahmad Clinic" --plan trial --days 14
```

Lifetime with cloud sync:
```
node cli.js --request "DM-REQ.…" --name "Dr Ahmad Clinic" --plan lifetime --features cloudSync
```
