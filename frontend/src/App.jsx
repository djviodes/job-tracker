import { useEffect, useState } from "react";
import Board from "./components/Board";
import StatsView from "./components/StatsView";
import NewApplicationModal from "./components/NewApplicationModal";
import DetailPanel from "./components/DetailPanel";
import { api } from "./api";

export default function App() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [view, setView] = useState("board");

  useEffect(() => {
    loadApplications();
  }, []);

  async function loadApplications() {
    try {
      setLoadError(null);
      const data = await api.listApplications();
      setApplications(data);
    } catch (err) {
      setLoadError("Can't reach the backend. Is the API running on port 8000?");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(payload) {
    const created = await api.createApplication(payload);
    setApplications((apps) => [created, ...apps]);
  }

  async function handleUpdate(id, payload) {
    const updated = await api.updateApplication(id, payload);
    setApplications((apps) => apps.map((a) => (a.id === id ? updated : a)));
    setSelectedApp((current) => (current && current.id === id ? updated : current));
  }

  async function handleMoveStatus(id, newStatus) {
    // Optimistic update so the drag feels instant; reconciled by the server response.
    setApplications((apps) =>
      apps.map((a) => (a.id === id ? { ...a, current_status: newStatus } : a))
    );
    try {
      const updated = await api.moveStatus(id, newStatus);
      setApplications((apps) => apps.map((a) => (a.id === id ? updated : a)));
      setSelectedApp((current) => (current && current.id === id ? updated : current));
    } catch (err) {
      loadApplications(); // roll back to server truth on failure
    }
  }

  async function handleDelete(id) {
    await api.deleteApplication(id);
    setApplications((apps) => apps.filter((a) => a.id !== id));
    setSelectedApp(null);
  }

  const totalCount = applications.length;
  const activeCount = applications.filter(
    (a) => !["Rejected", "Withdrawn"].includes(a.current_status)
  ).length;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__title">
          <span className="topbar__name">Job Tracker</span>
          <span className="topbar__stats">
            {activeCount} active · {totalCount} total
          </span>
        </div>
        <div className="topbar__actions">
          <div className="view-toggle">
            <button
              className={`view-toggle__btn${view === "board" ? " view-toggle__btn--active" : ""}`}
              onClick={() => setView("board")}
            >
              Board
            </button>
            <button
              className={`view-toggle__btn${view === "stats" ? " view-toggle__btn--active" : ""}`}
              onClick={() => setView("stats")}
            >
              Stats
            </button>
          </div>
          <button className="btn btn--primary" onClick={() => setShowNewModal(true)}>
            + Add application
          </button>
        </div>
      </header>

      <main className="main">
        {loading && <div className="status-message">Loading…</div>}
        {loadError && <div className="status-message status-message--error">{loadError}</div>}
        {!loading && !loadError && view === "board" && (
          <Board
            applications={applications}
            onMoveStatus={handleMoveStatus}
            onOpenCard={setSelectedApp}
          />
        )}
        {!loading && !loadError && view === "stats" && <StatsView />}
      </main>

      {showNewModal && (
        <NewApplicationModal onClose={() => setShowNewModal(false)} onCreate={handleCreate} />
      )}

      {selectedApp && (
        <DetailPanel
          application={selectedApp}
          onClose={() => setSelectedApp(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}