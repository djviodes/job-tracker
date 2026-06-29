import { useDroppable } from "@dnd-kit/core";
import Card from "./Card";

export default function Column({ status, applications, onOpenCard }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.key });

  return (
    <div className="column">
      <div className="column__header" style={{ borderTopColor: status.color }}>
        <span className="column__label">{status.label}</span>
        <span className="column__count">{String(applications.length).padStart(2, "0")}</span>
      </div>
      <div ref={setNodeRef} className={`column__body${isOver ? " column__body--over" : ""}`}>
        {applications.map((app) => (
          <Card key={app.id} application={app} onOpen={onOpenCard} />
        ))}
        {applications.length === 0 && <div className="column__empty">Nothing here</div>}
      </div>
    </div>
  );
}
