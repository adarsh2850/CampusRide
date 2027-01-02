# CampusRide

CampusRide is a React Native/Expo campus bike commute platform for verified students and working professionals. It connects bike riders with commuters, supports ride requests, live trip tracking, chat, SOS alerts, fare settlement, reviews, rider verification, and a Gemini AI assistant.

The repository contains:

- `backend/` — Express, MongoDB/Mongoose, JWT cookie authentication, Socket.io, Gemini proxy, REST APIs
- `frontend/` — React Native/Expo app for Android, iOS, and web
- `frontend/src/native/` — native app screens, API adapter, auth/theme contexts, logo
- `backend/src/` — server, routes, models, middleware, validators, sockets, utilities

---

## Core Features

### Authentication and accounts
- Register with any valid email address
- Password-based login without OTP requirement
- HttpOnly JWT cookie session
- Token-version revocation on logout
- Commuter/rider/admin roles
- Profile, phone, department/year, gender, emergency contact, UPI ID

### Rider onboarding
- Submit bike model, registration plate, license number, helmet availability
- Admin verification status: `none`, `pending`, `verified`, `rejected`
- Only verified riders can post rides

### Ride posting and discovery
- One-time or recurring weekday rides
- Origin/destination coordinates and labels
- Pickup search within 500 m / 750 m / 1 km
- Destination gate filter
- Date filter
- Women-only and same-department preferences
- Server-side fare calculation

### Booking and trip flow
- Commuter sends seat request
- Rider accepts/rejects request
- Atomic seat reservation
- 4-digit ride-start code
- Rider enters commuter start code
- Trip status: pending → accepted → in_progress → completed
- Live rider location streaming
- In-app real-time chat
- SOS alert with current GPS location
- UPI deep-link/cash settlement workflow
- Admin settlement confirmation with reference/evidence
- Post-trip rating/review

### AI Assistant
- Gemini AI proxy through backend
- Authenticated `/api/ai/chat`
- CampusRide-specific system prompt
- Quick questions
- Voice input on Android
- Text-to-speech assistant replies
- Gemini API key stays in backend `.env`

### UI and web
- React Native/Expo for Android, iOS, and web
- Responsive web export
- Light/Dark/Custom themes
- Frosted-glass cards
- Spider-Man-inspired red/blue/black/white palette
- CampusRide logo
- Status-bar safe-area handling
- OpenStreetMap/Leaflet web map fallback

---

## Architecture

```text
React Native / Expo frontend
  ├── Android native development build
  ├── iOS native development build
  └── Web / React Native Web
        │
        ├── REST API: /api/*
        ├── Socket.io: /socket.io
        ├── HttpOnly JWT cookie
        └── Gemini AI proxy request

Express backend
  ├── Auth/middleware/role checks
  ├── Joi validation
  ├── Mongoose/MongoDB
  ├── Socket.io rooms
  ├── Gemini API proxy
  └── Nodemailer SMTP

MongoDB
  ├── Users
  ├── Rides
  ├── Bookings
  ├── Reviews
  └── SOS alerts
```

Security trust boundaries:
- Frontend role/status UI is not authorization.
- Backend role/ownership checks are authoritative.
- JWT cookie is HttpOnly; React Native web uses browser credentials.
- Socket.io verifies JWT, loads current user, checks suspension and token version.
- Gemini API key is backend-only.
- Payment settlement requires admin confirmation and reference/evidence.
- Public HTTPS API URLs are enforced by the frontend web/native API adapter.
- Local/private LAN HTTP is allowed for development.

---

## Prerequisites

### Backend
- Node.js 20+ recommended
- npm
- MongoDB Atlas or local MongoDB
- SMTP credentials optional for email OTP/mail
- Gemini API key optional for AI assistant
- Internet access for Gemini/OpenStreetMap

### Android
- Android Studio
- Android SDK Platform 35/36
- Android SDK Build Tools
- Android NDK
- Java/JDK 21 from Android Studio bundled JBR
- USB debugging for physical device
- Android emulator optional

### Web
- Chrome/Edge/Firefox
- Node.js/npm
- Backend running on port 5000 or configured API URL

### iOS
- macOS with Xcode
- CocoaPods
- iOS simulator or physical device

---

## Repository Structure

```text
CampusRide/
├── backend/
│   ├── package.json
│   ├── .env
│   ├── tests/
│   └── src/
│       ├── server.js
│       ├── config/db.js
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── sockets/
│       ├── utils/
│       └── validators/
├── frontend/
│   ├── package.json
│   ├── app.json
│   ├── .env.example
│   ├── App.js
│   ├── assets/
│   ├── android/
│   └── src/native/
└── README.md
```

---

## Backend Setup

From the repository root:

```powershell
cd D:\First_Startup\CampusRide\backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/DATABASE
JWT_SECRET=replace-with-long-random-secret
CLIENT_ORIGIN=http://localhost:8082
GEMINI_API_KEY=replace-with-gemini-api-key

# Optional SMTP
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
SMTP_FROM=CampusRide <no-reply@example.com>

# Optional college email domains
COLLEGE_EMAIL_DOMAINS=ac.in,edu
```

Never commit real credentials. Use placeholders in README and secure secrets in deployment.

Start backend:

```powershell
npm run dev
```

Or production-style:

```powershell
npm start
```

Health check:

```text
http://localhost:5000/api/health
```

Expected:

```json
{"status":"ok","message":"CampusRide API is running"}
```

---

## Frontend Setup

```powershell
cd D:\First_Startup\CampusRide\frontend
npm install
```

Create `frontend/.env`:

```env
EXPO_PUBLIC_API_URL=http://10.218.76.235:5000
```

Use:
- Android emulator: `http://10.0.2.2:5000`
- Physical Android device: `http://YOUR_LAN_IP:5000`
- Web: `http://localhost:5000`
- Production: `https://api.example.com`

The frontend API adapter rejects public cleartext HTTP URLs. Private LAN/localhost HTTP is allowed for development.

---

## Run Web

```powershell
cd D:\First_Startup\CampusRide\frontend
npm run web
```

Open:

```text
http://localhost:8082
```

The backend `CLIENT_ORIGIN` must include:

```env
CLIENT_ORIGIN=http://localhost:8082
```

Web limitations:
- Native voice recognition is Android-only
- Native cookie-manager is replaced by browser `credentials: include`
- Native WebView map is replaced by iframe/Leaflet map
- Native Android voice package remains Android-only
- Browser CORS must allow `http://localhost:8082`

Static web export:

```powershell
npm run export:web
```

Output:

```text
frontend/dist
```

---

## Run Android

Because the app uses native cookie, voice, WebView, blur, and location modules, use a custom development build rather than standard Expo Go.

### Android emulator

```powershell
cd D:\First_Startup\CampusRide\frontend
npx expo run:android
```

### Physical Android device

1. Enable Developer Options
2. Enable USB debugging
3. Connect phone by USB data cable
4. Approve RSA authorization prompt
5. Run:

```powershell
npx expo run:android
```

If the phone is not detected:

```powershell
adb devices -l
adb kill-server
adb start-server
adb devices -l
```

Android Studio JDK setup:

```powershell
$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
java -version
```

Start Metro separately:

```powershell
npm start -- --dev-client
```

Android app package:

```text
com.campusride.app
```

---

## Run iOS

On macOS:

```bash
cd D:/First_Startup/CampusRide/frontend
npm install
npx expo run:ios
```

iOS requires macOS/Xcode. Windows cannot build iOS native apps.

---

## Registration and Login

Registration accepts any valid email address. OTP/email verification is not required for login.

Registration requires:
- Full name
- Email
- Password 8+ characters
- Valid Indian mobile number
- Role: commuter or rider

Mobile formats:
- `9876543210`
- `+91 9876543210`
- `+919876543210`

After registration, the app automatically logs in and opens the role-specific dashboard.

---

## Admin Access

Admin accounts are not created through registration.

Register/login a normal account, then promote the account in MongoDB:

```powershell
cd D:\First_Startup\CampusRide\backend
@'\nrequire('dotenv').config();\nconst mongoose=require('mongoose');\nconst User=require('./src/models/User');\n(async()=>{await mongoose.connect(process.env.MONGO_URI); const r=await User.updateOne({email:'admin@example.com'},{$set:{role:'admin'}}); console.log(JSON.stringify({matched:r.matchedCount,modified:r.modifiedCount})); await mongoose.disconnect()})().catch(e=>{console.error(e.message);process.exit(1)});\n'@ | node -
```

Replace `admin@example.com` with the existing registered account email.

After promotion:
1. Logout/login again
2. Open Home/Profile
3. Open Admin console

Admin console supports:
- Pending rider verification
- Rider verify/reject
- Pending settlement confirmation
- UPI/cash reference/evidence

---

## Rider Verification

Rider steps:
1. Register/login as rider or commuter
2. Open Profile → Rider verification
3. Submit bike model, plate, license number, helmet availability
4. Status becomes `pending`

Admin steps:
1. Open Admin console
2. Review pending rider details
3. Press Verify or Reject

Only verified riders can post rides.

---

## Gemini AI Assistant

Backend proxy:

```text
POST /api/ai/chat
Authorization: HttpOnly JWT cookie
Body: {"message":"How do I find a ride?"}
```

Set backend `.env`:

```env
GEMINI_API_KEY=replace-with-gemini-key
```

The frontend never receives the Gemini key.

Current model:

```text
gemini-3.8-flash
```

If Gemini returns high-demand/overload, retry later.

---

## Voice Assistant

Android voice input:
- Tap Voice input
- Allow microphone permission
- Speak English/India
- Recognized text fills AI question field
- Tap Send

Text-to-speech:
- Tap Speak reply
- Tap Stop speaking to stop

Voice recognition is Android-only. Web voice input is unavailable.

---

## Payment and Settlement

Current behavior:
- Commuter/rider cannot self-mark payment settled
- Admin confirms settlement
- Admin enters UPI/cash reference
- Optional evidence URL
- Backend stores settlement reference/evidence/time/admin

Production recommendation:
- Integrate a payment provider webhook
- Verify transaction ID, amount, currency, payee, status
- Use idempotency keys
- Never trust frontend “payment completed” callbacks

---

## REST API Overview

Authentication:
- `POST /api/auth/register`
- `POST /api/auth/verify-email`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Users:
- `PATCH /api/users/me`
- `PUT /api/users/me/vehicle`

Rides:
- `POST /api/rides`
- `GET /api/rides/search`
- `GET /api/rides/mine`
- `PATCH /api/rides/:id`
- `DELETE /api/rides/:id`

Bookings:
- `GET /api/bookings/mine`
- `POST /api/bookings`
- `PATCH /api/bookings/:id/respond`
- `PATCH /api/bookings/:id/start`
- `PATCH /api/bookings/:id/complete`
- `PATCH /api/bookings/:id/pay` — admin only

Safety:
- `POST /api/safety/sos`

Reviews:
- `POST /api/reviews`

Admin:
- `GET /api/admin/riders/pending`
- `PATCH /api/admin/riders/:id/verification`
- `GET /api/admin/bookings/pending-settlement`

AI:
- `POST /api/ai/chat`

Health:
- `GET /api/health`

---

## Socket.io Events

Client events:
- `ride:join`
- `location:update`
- `chat:send`
- `admin:join`

Server events:
- `booking:requested`
- `booking:accepted`
- `booking:rejected`
- `ride:started`
- `location:rider`
- `chat:message`
- `safety:sos`

Socket.io authentication:
- JWT cookie verification
- Current user database lookup
- Suspension check
- Token-version check
- Ride room membership checks
- Admin room role check

---

## Tests

Backend security tests:

```powershell
cd D:\First_Startup\CampusRide\backend
npm test
```

Tests cover:
- Commuter/rider role registration
- Admin role rejected by registration
- Invalid mobile rejection
- Settlement reference/evidence validation
- Admin-only role middleware
- JWT token-version verification

Dependency audit:

```powershell
cd D:\First_Startup\CampusRide\backend
npm audit --omit=dev

cd D:\First_Startup\CampusRide\frontend
npm audit --omit=dev
```

Frontend audit currently reports build/config advisories through Expo/React Native Voice dependencies. Do not force breaking `npm audit fix --force` without compatibility testing.

---

## Troubleshooting

### Cannot reach CampusRide
- Check `EXPO_PUBLIC_API_URL`
- Android emulator: `http://10.0.2.2:5000`
- Physical device: `http://YOUR_LAN_IP:5000`
- Web: `http://localhost:5000`
- Backend `PORT` must match URL
- Backend must listen on LAN for physical device

### Login required after login
- Rebuild native app after cookie-manager changes
- Check backend `JWT_SECRET`
- Logout/login again
- Check token version revocation

### Web login CORS error
- Set backend `CLIENT_ORIGIN=http://localhost:8082`
- Restart backend
- Check browser network CORS response

### Google API key not found
- Current map uses OpenStreetMap/Leaflet WebView
- No Google Maps API key required
- If Google Maps error remains, the app may be running an old native build
- Rebuild Android app

### Android build fails
- Set `JAVA_HOME` to Android Studio JBR
- Install SDK Platform/Build Tools/NDK
- Rebuild custom development app
- Check phone USB debugging

### Voice input unavailable
- Android microphone permission required
- Use custom development build
- Standard Expo Go may not include native voice module
- Web voice recognition is not supported

### AI assistant not responding
- Check backend `GEMINI_API_KEY`
- Restart backend after `.env` change
- Check Gemini model availability
- Retry during high-demand errors
- Check backend `/api/ai/chat` response

### Web app blank
- Check browser console
- Check Metro web bundle
- Check `http://localhost:8082`
- Check backend CORS
- Use Chrome DevTools Network/Console

---

## Security and Deployment

Production recommendations:
- HTTPS/TLS for API, Socket.io, and web
- Secure JWT cookie
- Strong JWT secret
- Secret manager for MongoDB/JWT/Gemini/SMTP
- Payment provider webhook and transaction verification
- Server-side session registry/immediate socket disconnect
- Admin MFA
- Dependency upgrade compatibility migration
- CI security tests and npm audit
- CORS allowlist for production domain
- Rate limiting for AI/chat/auth endpoints
- Log monitoring and alerting
- MongoDB network restrictions/backups
- Avoid `NODE_ENV=development` in production

Current temporary payment fallback:
- Admin-only settlement confirmation with reference/evidence
- Not a verified real payment transaction
- Production requires provider webhook or verified transaction lookup

---

## Current Known Limitations

- No real payment provider integration
- No background GPS tracking
- No push notifications
- No hosted universal-link configuration
- Web voice recognition unavailable
- Native voice package deprecated advisory remains
- Gemini high-demand may temporarily fail
- Vehicle document image upload is not implemented
- Ride editing/canceling UI is incomplete
- Shareable live-trip custom scheme is app-only
- Standard Expo Go does not support native voice/cookie/WebView modules
- Web app uses browser cookie credentials

---

## Useful Commands

Backend:

```powershell
cd D:\First_Startup\CampusRide\backend
npm install
npm run dev
npm start
npm test
npm audit --omit=dev
```

Frontend web:

```powershell
cd D:\First_Startup\CampusRide\frontend
npm install
npm run web
npm run export:web
```

Android:

```powershell
cd D:\First_Startup\CampusRide\frontend
npx expo run:android
npm start -- --dev-client
```

Android debug:

```powershell
adb devices -l
adb kill-server
adb start-server
adb devices -l
```

Web static export:

```text
frontend/dist
```
