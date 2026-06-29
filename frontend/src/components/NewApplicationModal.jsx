import { useState } from "react";
import { SOURCES } from "../sources";

export default function NewApplicationModal({ onClose, onCreate }) {
  const [form, setForm] = useState({
    company: "",
    role_title: "",
    source: SOURCES[0],
    job_posting_url: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.company.trim() || !form.role_title.trim()) {
      setError("Company and role are required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        ...form,
        job_posting_url: form.job_posting_url.trim() || null,
        notes: form.notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError("Couldn't save this application. Check the backend is running.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2 className="modal__title">Add application</h2>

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
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? "Saving…" : "Add application"}
          </button>
        </div>
      </form>
    </div>
  );
}