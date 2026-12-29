# Parish Directory (Mock Local Mode)

The **Parish Directory** (`directory.html`) currently runs in **client-side mock mode** with **no Firebase dependency**.

> **Important:** Mock mode is strictly for **local testing and preview**. It does **not** provide real server-side authentication. Real parishioners' phone numbers and addresses are **never committed to this public GitHub repository**.

## Demo Login
- **Admin mobile number:** `7034863808` (also accepts `+917034863808`) — full directory + Admin Panel
- **Member mobile number:** `7034863809` (also accepts `+917034863809`) — read-only directory view
- **Demo OTP code:** `123456`

## How Data Is Stored
- **Session:** `sessionStorage` (`elamthottam_dir_session_v1`) — cleared when the browser tab closes.
- **Directory entries & allowed phones:** `localStorage` (`elamthottam_dir_entries_v1` / `elamthottam_dir_auth_v1`) — stays only in your browser.
- **Service Worker:** `directory.html` and `directory.js` are excluded from caching in [`sw.js`](../sw.js).

## Load Your Private Directory Locally
1. Sign in on `directory.html` with **`7034863808`** and OTP **`123456`**.
2. Open **Admin Panel → Bulk Import & Backup → Import Seed JSON**.
3. Select your private gitignored **`directory-seed.local.json`** file to load entries into this browser only (nothing is uploaded anywhere).
4. Use **Download Backup JSON** to export changes or **Reset to sample demo data** to clear back to placeholders.

## Two Minor Printed-PDF Items to Check After Import
- **Ward 12 #16 (`സോജോ, പുഷ്പമംഗലം`):** Printed in the PDF as `9.71508E+11`. Click **Edit** in the Admin panel to fill in the full number.
- **Ward 5 Cooperating #6 (`ഫ്രാങ്ക്ളിൻ ജെ. കൈതത്തറ`):** Printed as `+1408542062` (10 digits instead of 11 for US `+1`).
