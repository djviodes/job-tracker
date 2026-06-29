import { daysSince } from "../statuses";

export default function CardVisual({ application }) {
  return (
    <>
      <div className="card__company">{application.company}</div>
      <div className="card__role">{application.role_title}</div>
      <div className="card__meta">
        <span className="card__days">{daysSince(application.date_applied)}d</span>
        {application.source && <span className="card__source">{application.source}</span>}
      </div>
    </>
  );
}
