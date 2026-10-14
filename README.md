# LnF LDCE (Lost and Found LDCE)

Lost and Found management platform built specifically for students and staff of **L.D. College of Engineering (LDCE)**, Ahmedabad.

---

## Project Overview

LnF LDCE streamlines reporting and recovering lost items across the LDCE campus.
- **Lost an Item**: Students and staff can report details, location on campus, description, and date.
- **Found an Item**: Finders can post found items, department/block found, and safe custody location.
- **Feed & Filter**: Browse campus posts by category, department/building, date, and status.
- **Item Resolution**: Verified return workflow with reputation points and leaderboard.

---

## Architecture

```
LnF-LDCE/
├── client/          # Frontend application (React + Vite + Tailwind CSS + Lucide Icons)
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   └── ui/
│   │   ├── context/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/          # Backend API (Node.js + Express)
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── uploads/
│   ├── server.js
│   └── package.json
│
├── .gitignore
├── .env.example
└── README.md
```

---

## Getting Started

### 1. Frontend Setup
```bash
cd client
npm install
npm run dev
```
The frontend will start at `http://localhost:5173`.

### 2. Backend Setup
```bash
cd server
npm install
npm run dev
```
The backend API runs at `http://localhost:5000`.
