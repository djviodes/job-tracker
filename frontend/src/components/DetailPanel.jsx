import { useState } from "react";
import { statusColor, daysSince } from "../statuses";
import { SOURCES } from "../sources";

export default function DetailPanel({ application, onClose, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (!application) return null;

  function startEditing() {
    setForm({
      company: application.company,
      role_title: application.role_title,
      source: application.source || SOURCES[0],
      job_posting_url: application.job_posting_url || "",
      notes: application.notes || "",
    });
    setError(null);
    setEditing(true);
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.company.trim() || !form.role_title.trim()) {
      setError("Company and role are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdate(application.id, {
        ...form,
        job_posting_url: form.job_posting_url.trim() || null,
        notes: form.notes.trim() || null,
      });
      setEditing(false);
    } catch (err) {
      setError("Couldn't save changes. Check the backend is running.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <form className="panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
          <h2 className="modal__title">Edit application</h2>

          <label className="field">
            <span>Company</span>
            <input
              value={form.company}
              onChange={(e) => update("company", e.target.value)}
              autoFocus
            />
          </label>

          <label className="field">
            <span>Role title</span>
            <input
              value={form.role_title}
              onChange={(e) => update("role_title", e.target.value)}
            />
          </label>

          <label className="field">
            <span>Source</span>
            <select value={form.source} onChange={(e) => update("source", e.target.value)}>
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Job posting URL</span>
            <input
              value={form.job_posting_url}
              onChange={(e) => update("job_posting_url", e.target.value)}
              placeholder="https://"
            />
          </label>

          <label className="field">
            <span>Notes</span>
            <textarea
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              rows={3}
            />
          </label>

          {error && <div className="modal__error">{error}</div>}

          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel__header">
          <div>
            <h2 className="panel__company">{application.company}</h2>
            <div className="panel__role">{application.role_title}</div>
          </div>
          <div className="panel__header-actions">
            <button className="btn btn--ghost" onClick={startEditing}>
              Edit
            </button>
            <button className="btn btn--ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="panel__meta">
          <span>Applied {daysSince(application.date_applied)} days ago</span>
          {application.source && <span>· {application.source}</span>}
          {application.job_posting_url && (
            <a href={application.job_posting_url} target="_blank" rel="noreferrer">
              · Posting ↗
            </a>
          )}
        </div>

        {application.notes && <p className="panel__notes">{application.notes}</p>}

        <h3 className="panel__section-title">History</h3>
        <ul className="timeline">
          {application.status_events.map((event) => (
            <li key={event.id} className="timeline__item">
              <span
                className="timeline__dot"
                style={{ background: statusColor(event.status) }}
              />
              <div>
                <div className="timeline__status">{event.status}</div>
                <div className="timeline__time">
                  {new Date(event.timestamp).toLocaleString()}
                </div>
                {event.notes && <div className="timeline__notes">{event.notes}</div>}
              </div>
            </li>
          ))}
        </ul>

        <button className="btn btn--danger" onClick={() => onDelete(application.id)}>
          Delete application
        </button>
      </div>
    </div>
  );
}