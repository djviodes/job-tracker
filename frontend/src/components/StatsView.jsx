import { useEffect, useState } from "react";
import { api } from "../api";
import { statusColor } from "../statuses";

export default function StatsView() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .getAnalytics()
      .then(setData)
      .catch(() => setError("Couldn't load analytics. Is the backend running?"));
  }, []);

  if (error) return <div className="status-message status-message--error">{error}</div>;
  if (!data) return <div className="status-message">Loading…</div>;

  if (data.total_applications === 0) {
    return (
      <div className="status-message">
        No applications yet -- add a few and stats will show up here.
      </div>
    );
  }

  return (
    <div className="stats">
      <section className="stats__section">
        <h2 className="stats__title">Funnel</h2>
        <p className="stats__subtitle">
          Of {data.total_applications} application{data.total_applications === 1 ? "" : "s"},
          how many ever reached each stage.
        </p>
        <div className="funnel">
          {data.funnel.map((stage) => (
            <div className="funnel__row" key={stage.status}>
              <span className="funnel__label">{stage.status}</span>
              <div className="funnel__track">
                <div
                  className="funnel__fill"
                  style={{
                    width: `${stage.pct_of_total}%`,
                    background: statusColor(stage.status),
                  }}
                />
              </div>
              <span className="funnel__value">
                {stage.count} <span className="funnel__pct">({stage.pct_of_total}%)</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="stats__section">
        <h2 className="stats__title">By source</h2>
        <p className="stats__subtitle">
          Interview and offer reach rate for each lead source -- evidence for whether cold
          applications are worth the time relative to warm paths.
        </p>
        <table className="source-table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Applications</th>
              <th>Reached interview</th>
              <th>Reached offer</th>
            </tr>
          </thead>
          <tbody>
            {data.by_source.map((row) => (
              <tr key={row.source}>
                <td>{row.source}</td>
                <td className="source-table__num">{row.total}</td>
                <td className="source-table__num">
                  {row.reached_interview}{" "}
                  <span className="source-table__pct">({row.interview_rate}%)</span>
                </td>
                <td className="source-table__num">
                  {row.reached_offer}{" "}
                  <span className="source-table__pct">({row.offer_rate}%)</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}