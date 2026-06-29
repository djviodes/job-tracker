# Job Tracker

A Kanban-style tracker for job applications: log where each application stands (Applied,
Screening, Interview, Offer, Rejected, Withdrawn), drag cards between stages, and keep a
full history of every status change instead of just a current snapshot.

This is the first piece of a larger job-search tool. A scraper/skill-extraction pipeline
is planned as a second component sharing the same database; the `posting_id` column on
`Application` is reserved for that future link.

## How this was built

This project was built with AI-assisted ("vibe coded") development, disclosed deliberately
rather than presented as hand-written line by line. The architecture decisions, schema
design, and review judgment are mine; an AI assistant generated most of the implementation
from those decisions. See "Decisions worth knowing about" below for what that judgment
looked like in practice.

## Stack

- **Backend**: FastAPI, SQLAlchemy, Postgres
- **Frontend**: React (Vite), @dnd-kit for drag-and-drop
- **Tests**: Vitest + React Testing Library (frontend), manual curl verification (backend)

## Running it

### Backend + database (Docker)

```
docker compose up --build
```

This starts Postgres on `5432` and the API on `8000`. Tables are created automatically on
first boot.

### Frontend (local dev server)

```
cd frontend
npm install
cp .env.example .env
npm run dev
```

Opens on `http://localhost:5173`. The CORS config on the backend only allows that origin
right now -- update `backend/app/main.py` if you serve the frontend elsewhere.

### Running the frontend tests

```
cd frontend
npm install
npx vitest run
```

These tests hit the real backend over HTTP rather than mocking fetch, so the backend +
Postgres need to be running first (`docker compose up` in another terminal, or run
`uvicorn app.main:app --reload` locally against a local Postgres). Tests clean up the
`ClickHouse` test fixture they create, so repeated runs won't pile up junk data.

**Known gap**: these tests cover data flow (create, view history, validate, delete) but
not the literal drag gesture. dnd-kit's collision detection depends on real
`getBoundingClientRect()` values, which jsdom doesn't provide, so dragging a card between
columns needs a manual check in an actual browser.

## Decisions worth knowing about

**Status history is a separate table, not a single field.** `Application.current_status`
is denormalized for fast board reads, but every change is also logged to `StatusEvent`
with a timestamp. That's what makes future analytics possible (time-to-rejection,
interview conversion rate) without retrofitting anything -- the data's there from day one.

**Interview is one stage, not several.** Companies run wildly different interview
processes (one call vs. five rounds), so a fixed number of interview stages would mean
constantly working around a model that doesn't match reality. The history table already
captures however many times a card moves through Interview if it needs to.

**The drag-click conflict was a real bug, not a test artifact.** Cards are draggable
(`useDraggable`) and clickable (open detail panel) on the same element. Without a pointer
movement threshold, dnd-kit's sensor can swallow a plain click as a drag attempt. Fixed
with `activationConstraint: { distance: 8 }` on the PointerSensor in `Board.jsx` -- a
small intentional movement is now required before a drag registers, so simple clicks open
the panel reliably.

**Cards use a `DragOverlay`, not an in-place transform.** The first pass applied dnd-kit's
`transform` directly to the dragged card, which left it visually pinned to the board while
dnd-kit's built-in edge auto-scroll kicked in -- so dragging toward a far column looked like
the whole board scrolling sideways rather than the card lifting and following the cursor.
`Board.jsx` now renders a `DragOverlay`, a floating clone that's portaled outside the
board's scroll container and follows the pointer directly, while the original card just
dims in place (`.card--placeholder`) as a placeholder. `CardVisual.jsx` holds the shared
markup so the real card and the overlay clone don't duplicate JSX.

**No Alembic yet.** Tables are created via `Base.metadata.create_all()` on startup, which
is fine for a single-developer MVP but won't survive a real schema change cleanly. Worth
migrating before this gets a second contributor or a production deployment.
