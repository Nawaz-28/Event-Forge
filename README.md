# EventForge

A full-stack event creation and registration platform built with Node.js, Express, SQLite, HTML, CSS, and JavaScript.

## Features
- Create events with title, description, date, location, and capacity
- Browse events with attendee counts and available spots
- Register attendees by name and email
- Prevent duplicate registrations per event/email
- Enforce event capacity
- View attendee lists and cancel registrations

## Run locally
Requires Node.js 22 (see `.node-version`).

```bash
npm install
npm start
```

Open http://localhost:3000.

## API
- `GET /api/health` — service health
- `GET /api/events` — list events
- `POST /api/events` — create an event
- `POST /api/events/:id/register` — register an attendee
- `GET /api/events/:id/registrations` — list attendees
- `DELETE /api/registrations/:id` — cancel a registration

## Render deployment
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Root directory: leave blank (all app files are at repository root)

## Project structure
```text
Event-Forge/
├── server.js
├── package.json
├── index.html
├── style.css
├── app.js
├── .node-version
└── .gitignore
```

The Express server serves the root-level frontend files and exposes the API under `/api`.

## Storage note
SQLite stores data in `database.sqlite`. Render's default filesystem may be ephemeral, so database contents can reset after a restart or redeploy unless a persistent disk is configured. For production, add persistent storage and organizer authentication before handling real attendee data.
