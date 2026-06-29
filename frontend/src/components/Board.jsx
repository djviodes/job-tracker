import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import Column from "./Column";
import CardVisual from "./CardVisual";
import { STATUSES, statusColor } from "../statuses";

export default function Board({ applications, onMoveStatus, onOpenCard }) {
  // Without an activation distance, dnd-kit treats any pointerdown as a
  // potential drag start, which can swallow plain clicks on a card. 8px
  // of movement is enough to distinguish "click to open" from "drag to move".
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const [activeId, setActiveId] = useState(null);

  function handleDragStart(event) {
    setActiveId(event.active.id);
  }

  function handleDragEnd(event) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const applicationId = active.id;
    const newStatus = over.id;
    const application = applications.find((a) => a.id === applicationId);

    if (application && application.current_status !== newStatus) {
      onMoveStatus(applicationId, newStatus);
    }
  }

  const activeApplication = applications.find((a) => a.id === activeId);

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="board">
        {STATUSES.map((status) => (
          <Column
            key={status.key}
            status={status}
            applications={applications.filter((a) => a.current_status === status.key)}
            onOpenCard={onOpenCard}
          />
        ))}
      </div>

      {/* Renders in a portal, decoupled from the board's scroll container --
          this is what actually follows the cursor, independent of any
          auto-scroll happening underneath it. */}
      <DragOverlay>
        {activeApplication ? (
          <div
            className="card card--overlay"
            style={{ borderLeftColor: statusColor(activeApplication.current_status) }}
          >
            <CardVisual application={activeApplication} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
