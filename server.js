const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "database.sqlite");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    event_date TEXT NOT NULL,
    location TEXT NOT NULL,
    capacity INTEGER NOT NULL CHECK(capacity > 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    registered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,
    UNIQUE(event_id, email)
  );
`);

app.use(express.json({ limit: "20kb" }));
// Serve only the public frontend files; keep server and database files private.
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});
app.get("/style.css", (_req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});
app.get("/app.js", (_req, res) => {
  res.sendFile(path.join(__dirname, "app.js"));
});

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}
function validEmail(email) {
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
}
function getEventWithStats(event) {
  const registered = db.prepare(
    "SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?"
  ).get(event.id).count;
  return { ...event, registered, available: Math.max(0, event.capacity - registered) };
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "EventForge" });
});

app.get("/api/events", (_req, res) => {
  const events = db.prepare("SELECT * FROM events ORDER BY event_date ASC, id DESC").all();
  res.json(events.map(getEventWithStats));
});

app.post("/api/events", (req, res) => {
  const title = clean(req.body.title);
  const description = clean(req.body.description);
  const eventDate = clean(req.body.eventDate);
  const location = clean(req.body.location);
  const capacity = Number(req.body.capacity);

  if (!title || !description || !eventDate || !location) {
    return res.status(400).json({ error: "Please complete all event fields." });
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) {
    return res.status(400).json({ error: "Capacity must be a whole number from 1 to 100000." });
  }
  if (Number.isNaN(Date.parse(eventDate))) {
    return res.status(400).json({ error: "Please enter a valid event date and time." });
  }

  const result = db.prepare(`
    INSERT INTO events (title, description, event_date, location, capacity)
    VALUES (?, ?, ?, ?, ?)
  `).run(title, description, eventDate, location, capacity);

  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(getEventWithStats(event));
});

app.post("/api/events/:id/register", (req, res) => {
  const eventId = Number(req.params.id);
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();

  if (!Number.isInteger(eventId) || eventId < 1) {
    return res.status(400).json({ error: "Invalid event ID." });
  }
  if (!name || name.length > 100 || !validEmail(email) || email.length > 200) {
    return res.status(400).json({ error: "Please enter a valid name and email." });
  }

  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
  if (!event) return res.status(404).json({ error: "Event not found." });

  const count = db.prepare("SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?").get(eventId).count;
  if (count >= event.capacity) return res.status(409).json({ error: "This event is full." });

  try {
    const result = db.prepare(
      "INSERT INTO registrations (event_id, name, email) VALUES (?, ?, ?)"
    ).run(eventId, name, email);
    res.status(201).json({
      message: "Registration successful!",
      registrationId: Number(result.lastInsertRowid),
      eventTitle: event.title
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: "This email is already registered for this event." });
    }
    console.error(error);
    res.status(500).json({ error: "Could not complete registration." });
  }
});

app.get("/api/events/:id/registrations", (req, res) => {
  const eventId = Number(req.params.id);
  const event = db.prepare("SELECT id, title FROM events WHERE id = ?").get(eventId);
  if (!event) return res.status(404).json({ error: "Event not found." });

  const registrations = db.prepare(`
    SELECT id, name, email, registered_at AS registeredAt
    FROM registrations WHERE event_id = ? ORDER BY registered_at DESC
  `).all(eventId);
  res.json({ event, registrations });
});

app.delete("/api/registrations/:id", (req, res) => {
  const registrationId = Number(req.params.id);
  const email = clean(req.body.email).toLowerCase();
  if (!Number.isInteger(registrationId) || registrationId < 1 || !validEmail(email)) {
    return res.status(400).json({ error: "Enter a valid registration ID and email." });
  }
  const result = db.prepare("DELETE FROM registrations WHERE id = ? AND email = ?")
    .run(registrationId, email);
  if (!result.changes) {
    return res.status(404).json({ error: "Registration not found. Check ID and email." });
  }
  res.json({ message: "Registration cancelled." });
});

// Serve the homepage from the repository root.
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});
app.listen(PORT, () => console.log(`EventForge running on port ${PORT}`));
