# 🎮 Collect It - Pokémon TCG Collection Manager

**A premium, free, open-source platform for managing your Pokémon Trading Card Game collection.**

[![Status](https://img.shields.io/badge/Status-Active-brightgreen)]()
[![License](https://img.shields.io/badge/License-MIT-blue)]()
[![Built with](https://img.shields.io/badge/Built%20with-React%20%2B%20Firebase-yellow)]()

## ✨ Features

- 📱 **Responsive Web App** - Works on desktop, tablet, mobile
- 🔐 **Secure Authentication** - Google Sign-In via Firebase
- 💾 **Cloud Database** - Real-time Firestore syncing
- 💰 **Real-Time Valuations** - Prices from PokéBeach, TCGPlayer
- ⚖️ **Trade Evaluator** - Fair trade detection with AI verdicts
- 📊 **Portfolio Tracking** - Monitor collection value over time
- 🤖 **Digital Grading** - AI-powered card condition estimates (coming soon)
- 🎯 **Collection Management** - Organize cards into custom collections
- 📈 **Market Insights** - Historical price tracking

## 🚀 Get Started in 5 Minutes

### Quick Start

```bash
# 1. Clone repo
git clone https://github.com/yourusername/Collect-it.git
cd Collect-it

# 2. Install dependencies
npm install

# 3. Update Firebase config (see SETUP.md)
# Edit frontend/src/firebase.js with your credentials

# 4. Run frontend
npm run frontend
# Opens http://localhost:5173
```

**That's it!** Sign in with Google and start managing your collection.

For detailed setup instructions, see [SETUP.md](./SETUP.md).

---

## 🏗️ Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Next-gen bundler
- **React Router** - Client-side routing
- **Firebase SDK** - Auth & Firestore

### Backend
- **Firebase Authentication** - Google Sign-In
- **Firestore** - NoSQL database
- **Cloud Functions** - Serverless computing
- **Cloud Scheduler** - Automated tasks

### Free APIs
- **Pokémon TCG API** - Card data (free, no API key)
- **PokéBeach** - Community pricing
- **TCGPlayer** - Market data (scraped)
- **Bulbapedia** - Reference data

---

## 📊 Architecture Overview

```
React Frontend
    ↓
Firebase Auth (Google Sign-In)
    ↓
Firestore Database
    ↓
Cloud Functions
    ↓
Free APIs (Pokémon TCG, PokéBeach, TCGPlayer)
```

---

## 📁 Project Structure

```
collect-it/
├── frontend/              # React web application
│   ├── src/
│   │   ├── pages/        # Dashboard, Collections, TradeEvaluator
│   │   ├── components/   # Reusable React components
│   │   ├── styles/       # CSS stylesheets
│   │   ├── firebase.js   # Firebase config
│   │   └── App.jsx       # Main app
│   └── package.json
├── functions/             # Firebase Cloud Functions
│   ├── index.js          # Pricing aggregation
│   └── package.json
├── firestore-rules/       # Security & indexes
│   └── firestore.rules   # Firestore security
├── ARCHITECTURE.md        # System design
├── SETUP.md               # Setup guide
└── package.json
```

---

## 🔥 Key Screens

### Dashboard
- Portfolio snapshot
- Collections preview
- Quick actions

### Collections
- Create & manage collections
- Add cards with auto-search
- Track individual card values

### Trade Evaluator
- Compare cards side-by-side
- Real-time fairness verdict (🟢 Fair / 🟡 Gain / 🔴 Loss)
- Send trade proposals

---

## 💾 Database Schema (Firestore)

**Collections:**
- `users/{userId}` - User profiles & stats
- `collections/{collectionId}` - User collections with subcollection of cards
- `cards/{tcgCardId}` - Shared card catalog with pricing
- `pendingTrades/{tradeId}` - Trade proposals between users
- `valuations/{id}` - Portfolio value history

---

## 🔌 APIs

All **100% FREE** - no credit card required:

| API | Purpose | Limit |
|-----|---------|-------|
| Pokémon TCG API | Card data | Free (1000/day public, unlimited with key) |
| PokéBeach | Pricing | Free (~100/min) |
| TCGPlayer | Market prices | Free (scraped) |
| Firebase | Database & Auth | Free tier (1GB, 50K reads/day) |

---

## 🛡️ Security

- Firestore security rules enforce user ownership
- Google OAuth 2.0 authentication
- HTTPS only communication
- No sensitive data in frontend config

---

## 🚀 Deployment

### Frontend (Firebase Hosting)
```bash
npm run build
firebase deploy --only hosting
```

### Cloud Functions
```bash
firebase deploy --only functions
```

---

## 📖 Documentation

- **[SETUP.md](./SETUP.md)** - Detailed setup guide
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Technical architecture

---

## 🤝 Contributing

Contributions welcome! Fork, create a feature branch, and submit a PR.

---

## 📝 License

MIT License - see [LICENSE](./LICENSE) for details.

---

## 🎯 Roadmap

- [ ] Image upload & card scanning
- [ ] AI-powered grading
- [ ] Mobile app (React Native)
- [ ] Trade notifications
- [ ] Portfolio analytics
- [ ] Dark mode
- [ ] Community marketplace

---

**Built with ❤️ for Pokémon TCG collectors.** 🎮