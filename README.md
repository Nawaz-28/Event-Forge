# EventForge

A full-stack event creation and registration platform built with Node.js, Express, SQLite, HTML, CSS, and JavaScript.

## Features
- Create events with title, description, date, location, and capacity
- Browse events with live attendee counts and available spots
- Register attendees by name and email
- Prevent duplicate registrations per event/email
- Enforce event capacity
- View event attendee list
- Cancel registration using registration ID plus email
- SQLite data storage
- Responsive polished frontend connected to the backend API

## Run locally
Requires Node.js 18+.

```bash
npm install
npm start
```

Visit http://localhost:3000

## API
- `GET /api/health` — server status
- `GET /api/events` — list events
- `POST /api/events` — create event
- `POST /api/events/:id/register` — register attendee
- `GET /api/events/:id/registrations` — list attendees
- `DELETE /api/registrations/:id` — cancel registration

## Deployment
Build command: `npm install`  
Start command: `npm start`  
Root directory: blank if files are in repository root.

SQLite is stored in `database.sqlite`. Hosting platforms with ephemeral storage may reset local database contents after restarts/redeploys. For persistent production data, configure a persistent disk or managed database.

## Structure
```text
EventForge/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server.js
├── package.json
├── .gitignore
└── README.md
```

Demo project note: event creation and attendee-list access are open. Production use should add organizer authentication and stronger attendee privacy controls.
