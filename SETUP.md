# Collect It - Quick Start Guide

Welcome to **Collect It** - A premium Pokémon TCG collection management platform built with React, Firebase, and free APIs.

## 🚀 Quick Setup (5 minutes)

### Prerequisites
- Node.js 18+ (install from [nodejs.org](https://nodejs.org))
- npm or yarn
- A Google account
- Firebase account (free tier)

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create Project"
3. Enter project name (e.g., "collect-it")
4. Disable Google Analytics (optional)
5. Click "Create Project" and wait for setup

### Step 2: Set Up Firebase

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Copy your Web App Configuration:
   - API Key
   - Auth Domain
   - Project ID
   - Storage Bucket
   - Messaging Sender ID
   - App ID

3. Go to **Authentication** tab:
   - Click "Get Started"
   - Select "Google" provider
   - Enable it and add your email as test user
   - Save

4. Go to **Firestore Database**:
   - Click "Create Database"
   - Start in **production mode**
   - Select region closest to you
   - Click "Create"

### Step 3: Update Frontend Config

Edit `/frontend/src/firebase.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### Step 4: Install Dependencies & Run

```bash
# Install all dependencies
npm install

# Start frontend (runs on http://localhost:5173)
npm run frontend
```

The app should open automatically. Sign in with Google!

---

## 📦 Project Structure

```
collect-it/
├── frontend/                 # React web app
│   ├── src/
│   │   ├── pages/           # Dashboard, Collections, TradeEvaluator
│   │   ├── components/      # Reusable UI components
│   │   ├── services/        # API service calls
│   │   ├── styles/          # CSS stylesheets
│   │   ├── firebase.js      # Firebase configuration
│   │   └── App.jsx          # Main app component
│   ├── public/              # Static assets
│   └── package.json
│
├── functions/               # Firebase Cloud Functions
│   ├── index.js            # Pricing aggregation & sync functions
│   └── package.json
│
├── firestore-rules/         # Security rules & indexes
│   ├── firestore.rules      # Firestore security
│   └── firestore.indexes.json
│
├── ARCHITECTURE.md          # Detailed system design
├── firebase.json            # Firebase configuration
├── .firebaserc              # Firebase project reference
└── package.json             # Root workspace config
```

---

## 🔧 Deploying Cloud Functions (Optional)

Once you have the frontend working, you can deploy the pricing functions:

### Prerequisites
```bash
npm install -g firebase-tools
firebase login
firebase init functions  # if not already done
```

### Deploy
```bash
# Update .firebaserc with your project ID first
cd functions
npm install
cd ..
firebase deploy --only functions
```

Functions will be available immediately:
- `aggregatePrices()` - Called from frontend
- `syncCardCatalog()` - Runs daily
- `scheduledPriceUpdate()` - Runs every 12 hours

---

## 📊 Features Implemented

### Dashboard ✅
- Portfolio snapshot (total value, card count, collections)
- Quick action buttons
- Collections grid with valuation
- Responsive design

### Collections 🔧 *In Progress*
- Create new collections
- View all collections
- Add cards to collections
- Edit collection details

### Trade Evaluator ✅
- Add cards to both sides
- Real-time fairness evaluation
- Trade verdict (🟢 Fair / 🟡 Gain / 🔴 Loss)
- Add notes to trade proposal

### Authentication ✅
- Google Sign-In via Firebase
- Automatic redirect to dashboard
- User profile display

---

## 🔌 API Integration

### Free APIs Used
| API | Purpose | Status |
|-----|---------|--------|
| Pokémon TCG API (pokemontcg.io) | Card data & images | ✅ Integrated |
| PokéBeach (pkmncards.io) | Pricing data | ✅ Cloud Function |
| TCGPlayer (Scraping) | Market prices | ✅ Cloud Function |
| Google Auth | Authentication | ✅ Integrated |
| Firebase Firestore | Database | ✅ Integrated |

### How Pricing Works
1. Frontend requests card price: `aggregatePrices({ cardName, setName, tcgCardId })`
2. Cloud Function queries multiple free sources in parallel
3. Returns **weighted average** with confidence score
4. Results cached for 12 hours in Firestore
5. User sees price breakdown with sources

---

## 🛡️ Security

All Firestore data is protected by security rules:
- Users can only see/edit their own collections
- Public collections are read-only for others
- Card catalog is read-only
- Trade data is only accessible to both parties

---

## 📝 Environment Variables (Optional)

Create a `.env` file in frontend directory (not required for basic setup):

```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_PROJECT_ID=your_project_id
```

---

## 🐛 Troubleshooting

### **Problem: "Firebase config is undefined"**
- Solution: Make sure you updated `/frontend/src/firebase.js` with your actual Firebase credentials

### **Problem: "Google Sign-In not working"**
- Solution: Go to Firebase Console > Authentication > Google provider and ensure it's enabled

### **Problem: Port 5173 already in use**
- Solution: Run `npm run frontend -- --port 5174` to use different port

### **Problem: Firestore giving permission errors**
- Solution: Make sure Firestore is in "Production Mode" and security rules are deployed

---

## 🚀 Next Steps

1. **Add Backend Services:**
   - Deploy Cloud Functions for pricing
   - Set up Cloud Scheduler for daily syncs

2. **Enhance Frontend:**
   - Add card search with Pokémon TCG API
   - Implement image upload for card scanning
   - Add portfolio charts with Chart.js

3. **Mobile App:**
   - Export to React Native for iOS/Android
   - Add camera integration for card scanning

4. **Production Ready:**
   - Enable HTTPS
   - Set up custom domain
   - Configure Firebase hosting
   - Add error monitoring (Sentry)

---

## 📚 Useful Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [React Router Guide](https://reactrouter.com/)
- [Pokémon TCG API Docs](https://docs.pokemontcg.io/)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/start)

---

## 💬 Support

For issues or questions:
1. Check the [ARCHITECTURE.md](./ARCHITECTURE.md) for technical details
2. Review Firebase Console logs
3. Check browser console for errors (F12)

---

**Happy collecting! 🎮**
