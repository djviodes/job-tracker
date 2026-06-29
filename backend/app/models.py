import enum
from datetime import datetime

from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy import Enum as SAEnum
from sqlalchemy.orm import relationship

from .database import Base


class StatusEnum(str, enum.Enum):
    APPLIED = "Applied"
    SCREENING = "Screening"
    INTERVIEW = "Interview"
    OFFER = "Offer"
    REJECTED = "Rejected"
    WITHDRAWN = "Withdrawn"


# Order matters here -- it defines left-to-right column order on the Kanban
# board. Rejected/Withdrawn are terminal states and get pinned to the end.
KANBAN_COLUMN_ORDER = [
    StatusEnum.APPLIED,
    StatusEnum.SCREENING,
    StatusEnum.INTERVIEW,
    StatusEnum.OFFER,
    StatusEnum.REJECTED,
    StatusEnum.WITHDRAWN,
]


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    company = Column(String, nullable=False)
    role_title = Column(String, nullable=False)
    date_applied = Column(DateTime, nullable=False, default=datetime.utcnow)

    # Denormalized for fast Kanban reads -- kept in sync with the latest
    # StatusEvent every time a status change is written (see crud.add_status_event).
    current_status = Column(
        SAEnum(StatusEnum), nullable=False, default=StatusEnum.APPLIED
    )

    job_posting_url = Column(String, nullable=True)
    notes = Column(Text, nullable=True)

    # Where this lead came from -- LinkedIn, referral, cold application, recruiter outreach.
    source = Column(String, nullable=True)

    # No FK constraint yet -- the scraper/postings table doesn't exist.
    # This becomes a real ForeignKey("postings.id") once that project lands.
    posting_id = Column(Integer, nullable=True)

    status_events = relationship(
        "StatusEvent",
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="StatusEvent.timestamp",
    )


class StatusEvent(Base):
    __tablename__ = "status_events"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False)
    status = Column(SAEnum(StatusEnum), nullable=False)
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow)
    notes = Column(Text, nullable=True)

    application = relationship("Application", back_populates="status_events")
