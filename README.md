# Vayunotics MERN Stack (MongoDB Atlas + Express + React + Vite + Three.js)

## Structure
- `server/` — Express API + Mongoose schemas (`Product`, `Inquiry`) configured for **MongoDB Atlas**
- `client/` — React 18 + Vite + Three.js (`OBJLoader` + `MTLLoader` + `RoomEnvironment`) loading real `.obj`/`.mtl` CAD PCBs and real Vayunotics hardware photography

## Quick Start
1. **Configure MongoDB Atlas** in `server/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/vayunotics?retryWrites=true&w=majority
   PORT=5000
   CORS_ORIGIN=http://localhost:5173
   ```
2. **Seed Atlas (optional — `/api/products` also auto-seeds on first request)**:
   ```bash
   cd server
   npm run seed
   ```
3. **Run Backend & Frontend**:
   ```bash
   # Terminal 1
   cd server && npm run dev

   # Terminal 2
   cd client && npm run dev
   ```
   Open `http://localhost:5173`.
