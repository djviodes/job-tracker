import { useDraggable } from "@dnd-kit/core";
import CardVisual from "./CardVisual";
import { statusColor } from "../statuses";

// No transform/translate here -- the DragOverlay in Board.jsx handles the
// floating visual that follows the cursor. This element just dims in place
// as a placeholder while dragging, decoupled from the board's scroll layout.
export default function Card({ application, onOpen }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: application.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ borderLeftColor: statusColor(application.current_status) }}
      className={`card${isDragging ? " card--placeholder" : ""}`}
      {...listeners}
      {...attributes}
      onClick={() => onOpen(application)}
      role="button"
      tabIndex={0}
    >
      <CardVisual application={application} />
    </div>
  );
}
