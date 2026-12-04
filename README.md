# Washio 360 — Scan. Wash. Shine.

QR-based customer registration for car wash shops. Built with React + Vite + Tailwind CSS + Firebase.

---

## 1. How the app works (architecture)

```
                         ┌─────────────────────────────────────────┐
                         │          Firebase (Google cloud)        │
                         │                                         │
  Main Admin  ──login──► │  Authentication  (email + password)     │
  Shop Admin  ──login──► │                                         │
                         │  Firestore database                     │
  Customer ──scan QR──►  │   ├─ users/        who is admin of what │
  (no login)             │   ├─ publicShops/  shop name for QR page│
                         │   └─ shops/{id}/customers/              │
                         │                                         │
                         │  Security Rules  (decide who can        │
                         │                   read/write what)      │
                         └─────────────────────────────────────────┘
                                          ▲
                                          │ Firebase JS SDK
                  ┌───────────────────────┴───────────────────────┐
                  │  React app — same code, TWO separate websites │
                  │                                               │
                  │  MAIN SITE   washio-360.web.app               │
                  │    /               home (shop owner login)    │
                  │    /shop/...       Shop Admin portal          │
                  │    /register/:id   Customer QR page           │
                  │                                               │
                  │  ADMIN SITE  washio-360-admin.web.app         │
                  │    /admin/...      Main Admin portal only     │
                  └───────────────────────────────────────────────┘
```

- The **Main Admin portal is on its own website**. Shop owners never see it or a link to it.
  The app checks the web address (`src/utils/site.js`) and shows only that site's pages.
- There is **no separate backend server**. The React app talks directly to Firebase.
- **Security is enforced by Firestore Security Rules** (`firestore.rules`), not by the React code.
  Even if someone edits the website code in their browser, the rules still block them.
- Each shop's QR code contains a link like `https://your-app.web.app/register/<shopId>`.

## 2. Firestore database structure

```
users/{uid}                          ← one document per admin login (uid = Firebase Auth user id)
    role:      "super_admin" | "shop_admin"
    shopId:    "<shopId>"            ← only for shop admins
    email, name, createdAt

shops/{shopId}                       ← private shop details (shopId is auto-generated & unique)
    name, ownerName, phone, address
    adminEmail, adminUid
    active:    true | false
    createdAt

    customers/{customerId}           ← sub-collection: customers belong to ONE shop
        fullName, mobile, vehicleNumber, vehicleType ("Car" | "Bike"), createdAt

publicShops/{shopId}                 ← only what the public QR page needs
    name, active
```

**Who can do what (enforced by `firestore.rules`):**

| Data | Main Admin | Shop Admin | Customer (no login) |
|---|---|---|---|
| `users` | read/write all | read own doc | ✗ |
| `shops/{id}` | read/write all | read **own** shop only | ✗ |
| `shops/{id}/customers` | read/delete all | read **own** shop only | **create only** (validated) |
| `publicShops/{id}` | read/write | ✗ | read one by ID |

## 3. Project folder structure

```
washio_360/
├── .env.example              ← copy to .env and add your Firebase keys
├── firebase.json             ← Firebase Hosting + rules config (for deploying)
├── firestore.rules           ← SECURITY RULES (paste into Firebase Console)
├── index.html
├── vite.config.js
└── src/
    ├── main.jsx              ← app entry point
    ├── App.jsx               ← all routes (pages)
    ├── index.css             ← Tailwind + brand colours
    ├── firebase/config.js    ← connects to Firebase
    ├── context/AuthContext.jsx   ← login state + user role
    ├── services/
    │   ├── shopService.js        ← add/edit/delete shops, create shop admin login
    │   └── customerService.js    ← register customer, live customer list
    ├── hooks/
    │   ├── useShops.js           ← live shop data
    │   └── useCustomers.js       ← live customer data
    ├── utils/helpers.js          ← dates, QR link, error messages
    ├── components/
    │   ├── layout/DashboardLayout.jsx   ← sidebar + top bar
    │   ├── ProtectedRoute.jsx           ← blocks pages for wrong roles
    │   ├── LoginCard.jsx                ← login screen
    │   ├── CustomerTable.jsx            ← searchable customer table
    │   ├── ShopQRCode.jsx               ← QR code + download poster
    │   ├── ShopForm.jsx                 ← add/edit shop form
    │   └── ui/  (Logo, Loader, StatCard, PageHeader, Alert, ConfirmDialog)
    └── pages/
        ├── Home.jsx, NotFound.jsx
        ├── admin/     AdminLogin, AdminDashboard, ShopsList, AddShop, EditShop, ShopDetails
        ├── shop/      ShopLogin, ShopDashboard, ShopCustomers, ShopQR
        └── customer/  CustomerRegister
```

## 4. Firebase setup (do this once)

### Step 1 — Create the Firebase project
1. Go to <https://console.firebase.google.com> and click **Create a project**.
2. Name it (e.g. `washio-360`). Google Analytics is not needed — you can turn it off.

### Step 2 — Register the web app and get your keys
1. On the project home page click the **`</>` (Web)** icon.
2. App nickname: `washio-web`. You don't need to tick Firebase Hosting yet. Click **Register app**.
3. You will see a `firebaseConfig = { apiKey: ..., ... }` block. Keep this page open.
4. In the project folder, copy `.env.example` to a new file named `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
5. Open `.env` and paste each value, for example:
   ```
   VITE_FIREBASE_API_KEY=AIzaSy...
   VITE_FIREBASE_AUTH_DOMAIN=washio-360.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=washio-360
   VITE_FIREBASE_STORAGE_BUCKET=washio-360.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:abc123
   ```
   (`.env` is in `.gitignore`, so it won't be uploaded to GitHub.)

### Step 3 — Turn on Email/Password login
1. Left menu → **Build → Authentication** → **Get started**.
2. **Sign-in method** tab → **Email/Password** → Enable the first switch → **Save**.

### Step 4 — Create the Firestore database
1. Left menu → **Build → Firestore Database** → **Create database**.
2. Choose a location close to you (e.g. `asia-south1 (Mumbai)`). This can't be changed later.
3. Choose **Start in production mode** → **Create**.

### Step 5 — Publish the Security Rules
1. Firestore Database → **Rules** tab.
2. Delete everything there, paste the full contents of [`firestore.rules`](firestore.rules), click **Publish**.

### Step 6 — Create the Main Admin (Super Admin) account
The very first admin has to be created by hand (nobody exists yet who is allowed to create admins).
1. **Authentication → Users → Add user**. Enter your admin email and a strong password.
2. Copy the **User UID** shown in the list (looks like `x8Fk2...`).
3. **Firestore Database → Data → + Start collection**
   - Collection ID: `users`
   - Document ID: *paste the UID*
   - Add fields:
     | Field | Type | Value |
     |---|---|---|
     | `role` | string | `super_admin` |
     | `email` | string | your admin email |
     | `name` | string | your name |
4. Click **Save**.

### Step 7 — Run the app
```powershell
npm install
npm run dev
```
On your computer, the two sites are:

| Site | Address |
|---|---|
| Main site (shop owners + customers) | <http://localhost:5173> |
| Admin site (you only) | <http://admin.localhost:5173> |

Open <http://admin.localhost:5173> and log in with the account from Step 6.

## 5. Using the app

1. **Admin site → Shops → Add shop.** Enter shop details + a login email/password for the shop owner.
   This creates the shop, a unique shop ID, the shop admin login and the QR code.
2. On the shop page, click **Download** to get a printable QR poster.
3. The **shop owner** logs in on the **main site** (`/shop/login`) with the email/password you gave them.
4. A **customer** scans the QR code → fills the form → taps **Submit**.
   The customer appears on the shop's dashboard instantly (no refresh needed).

### Testing the QR code with your phone (before deploying)
`localhost` only works on your computer. To test with a phone on the **same Wi-Fi**:
1. `npm run dev` prints a **Network** address, e.g. `http://192.168.1.5:5173`.
2. Open the app on your computer using that Network address (not localhost) — the QR code uses
   whatever address is in the browser. Now scan it with your phone.
3. If the phone can't open it, allow Node.js through Windows Firewall (Private networks).

## 6. Deploy to the internet (Firebase Hosting, free) — two websites

The project already has `firebase.json` and `.firebaserc` set up for two sites:
`main` → `washio-360` and `admin` → `washio-360-admin`.

**One time only:**
```powershell
npm install -g firebase-tools
firebase login
firebase hosting:sites:create washio-360-admin
```
> If `washio-360-admin` is already taken by someone else, pick another name (e.g. `washio360-hq`),
> and use that name in `.firebaserc` and in `VITE_ADMIN_HOST` in `.env`.

**Set both addresses in `.env`:**
```
VITE_PUBLIC_APP_URL=https://washio-360.web.app
VITE_ADMIN_HOST=washio-360-admin.web.app
```

**Every time you want to publish changes:**
```powershell
npm run build
firebase deploy
```

| Site | Live address | Give to |
|---|---|---|
| Main site | `https://washio-360.web.app` | shop owners (customers reach it via QR) |
| Admin site | `https://washio-360-admin.web.app` | nobody — keep it to yourself |

> ⚠️ Download/print the QR posters **after** deploying with `VITE_PUBLIC_APP_URL` set. QR codes made on localhost won't work for customers.
> The admin site shows a red warning on the QR card if this is missing.

`firebase deploy` also publishes `firestore.rules`, so after that you can edit rules in the file instead of the console.

## 7. Good to know (Version 1 limits)

- **Deleting a shop** removes the shop, its customers and the shop admin's access. The login
  itself must also be removed in **Authentication → Users** (browser apps can't delete other users' logins;
  that needs a paid Cloud Functions setup).
- **Forgot password (shop admin):** Firebase Console → Authentication → Users → ⋮ → *Reset password*.
- Mobile numbers must be 10 digits. Vehicle numbers are saved in capitals without spaces (`KA01AB1234`).

## 8. Sign in with an email link (free) — one-time setup

Both login pages offer **Password** or **Email link**. With Email link, the user types their email, gets a
"Sign in to Washio 360" email and taps the link. It's built into Firebase (free, no server code). Turn it on once:

1. Firebase Console → **Authentication → Sign-in method → Email/Password** (✏️) → switch on
   **Email link (passwordless sign-in)** → **Save**.
2. Authentication → **Settings → Authorized domains** → **Add domain** for each of these that is not listed yet:
   `washio-360-admin.web.app` and `admin.localhost` (`washio-360.web.app` and `localhost` are there by default).
3. Optional: Authentication → **Templates → Email address sign-in** to change the email's wording.

Notes: only accounts with a Washio 360 role (Main Admin or shop owner) get in. The link should be opened on the
same device; on another device the user is asked to confirm their email. Firebase limits how many of these
emails can be sent per day on the free plan; password login always works.

### Optional server code (needs the Blaze plan)
`functions/` contains `deleteShopAdmin`, which deletes a shop owner's login automatically when you delete their
shop. Without it, delete the login by hand in Firebase Console → Authentication. To use it: upgrade to Blaze, then
`cd functions; npm install; cd ..` and `firebase deploy --only functions`.

## 9. Anti-spam for the public QR form (Firebase App Check) — optional

Already built in: a hidden "honeypot" field and a minimum fill time stop simple bots. For stronger
protection, turn on **App Check** with **Fraud Defense (reCAPTCHA Enterprise)**. It is free up to
10,000 checks a month. (reCAPTCHA Classic v3 is deprecated, so it is not used.)

1. Google Cloud Console → **Security → reCAPTCHA** (project `washio-360`) → **Create key**, type **Website**,
   domains `washio-360.web.app`, `washio-360-admin.web.app` and `localhost`, no checkbox challenge.
   Copy the **key ID** (this is the site key; it is public).
2. Firebase Console → **App Check** → **Apps** → your web app → **Fraud Defense** → paste the site key → Save.
3. Put the same key in `.env`: `VITE_RECAPTCHA_SITE_KEY=...`, then `npm run build` and deploy hosting.
4. Watch App Check → **Metrics** for a day. When almost all requests show as *verified*, click **Enforce**
   for Cloud Firestore (and set `ENFORCE_APP_CHECK=true` in `functions/.env` if you use the function).

> Don't press Enforce before step 3 is live — the website would be blocked.

## 10. Automated tests

```powershell
npm test                 # workflow + component tests (Vitest)
npm run test:functions   # checks the optional server code loads
npm run test:rules       # Firestore security rules (needs Java 11+ for the emulator)
```
