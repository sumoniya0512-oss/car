import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("parking.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS parking_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    license_plate TEXT NOT NULL,
    vehicle_type TEXT NOT NULL,
    entry_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    exit_time DATETIME,
    fee REAL,
    status TEXT DEFAULT 'active'
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/parking/active", (req, res) => {
    const entries = db.prepare("SELECT * FROM parking_entries WHERE status = 'active' ORDER BY entry_time DESC").all();
    res.json(entries);
  });

  app.post("/api/parking/entry", (req, res) => {
    const { licensePlate, vehicleType } = req.body;
    if (!licensePlate || !vehicleType) {
      return res.status(400).json({ error: "Missing license plate or vehicle type" });
    }

    const info = db.prepare("INSERT INTO parking_entries (license_plate, vehicle_type) VALUES (?, ?)").run(licensePlate, vehicleType);
    res.json({ id: info.lastInsertRowid, status: "success" });
  });

  app.post("/api/parking/exit", (req, res) => {
    const { id } = req.body;
    const entry = db.prepare("SELECT * FROM parking_entries WHERE id = ?").get(id);
    
    if (!entry) {
      return res.status(404).json({ error: "Entry not found" });
    }

    const exitTime = new Date().toISOString();
    const entryTime = new Date(entry.entry_time);
    const durationMs = new Date().getTime() - entryTime.getTime();
    const durationHours = Math.ceil(durationMs / (1000 * 60 * 60));
    
    // Simple fee calculation: $5 per hour
    const fee = durationHours * 5;

    db.prepare("UPDATE parking_entries SET exit_time = ?, fee = ?, status = 'completed' WHERE id = ?")
      .run(exitTime, fee, id);

    res.json({ id, fee, durationHours, status: "success" });
  });

  app.get("/api/parking/stats", (req, res) => {
    const activeCount = db.prepare("SELECT COUNT(*) as count FROM parking_entries WHERE status = 'active'").get().count;
    const totalToday = db.prepare("SELECT COUNT(*) as count FROM parking_entries WHERE date(entry_time) = date('now')").get().count;
    const revenueToday = db.prepare("SELECT SUM(fee) as total FROM parking_entries WHERE date(exit_time) = date('now')").get().total || 0;
    
    res.json({ activeCount, totalToday, revenueToday });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
