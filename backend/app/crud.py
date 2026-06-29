from datetime import datetime
from typing import List, Optional

from sqlalchemy.orm import Session

from . import models, schemas


def create_application(db: Session, payload: schemas.ApplicationCreate) -> models.Application:
    date_applied = payload.date_applied or datetime.utcnow()

    application = models.Application(
        company=payload.company,
        role_title=payload.role_title,
        job_posting_url=payload.job_posting_url,
        notes=payload.notes,
        source=payload.source,
        date_applied=date_applied,
        current_status=models.StatusEnum.APPLIED,
    )
    db.add(application)
    db.flush()  # get application.id before creating the dependent StatusEvent

    # Every application starts its life with an "Applied" event so the
    # history table is never empty -- this is what the time-in-stage
    # analytics will eventually be computed from.
    first_event = models.StatusEvent(
        application_id=application.id,
        status=models.StatusEnum.APPLIED,
        timestamp=date_applied,
    )
    db.add(first_event)
    db.commit()
    db.refresh(application)
    return application


def get_applications(db: Session) -> List[models.Application]:
    return db.query(models.Application).order_by(models.Application.date_applied.desc()).all()


def get_application(db: Session, application_id: int) -> Optional[models.Application]:
    return db.query(models.Application).filter(models.Application.id == application_id).first()


def update_application(
    db: Session, application: models.Application, payload: schemas.ApplicationUpdate
) -> models.Application:
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(application, field, value)
    db.commit()
    db.refresh(application)
    return application


def delete_application(db: Session, application: models.Application) -> None:
    db.delete(application)
    db.commit()


def add_status_event(
    db: Session, application: models.Application, payload: schemas.StatusEventCreate
) -> models.Application:
    """Logs a new status event AND updates the denormalized current_status.

    This is the single write path for moving a card on the Kanban board --
    drag-and-drop in the frontend should call this, not a raw PATCH on
    current_status, so the history table can never drift out of sync with
    what the board displays.
    """
    event = models.StatusEvent(
        application_id=application.id,
        status=payload.status,
        notes=payload.notes,
    )
    db.add(event)
    application.current_status = payload.status
    db.commit()
    db.refresh(application)
    return application


# Funnel stages in progress order. Rejected/Withdrawn are outcomes, not
# progress stages, so they're excluded here -- they show up in by_source
# as the complement of interview/offer rates instead.
FUNNEL_STAGES = [
    models.StatusEnum.APPLIED,
    models.StatusEnum.SCREENING,
    models.StatusEnum.INTERVIEW,
    models.StatusEnum.OFFER,
]


def get_analytics(db: Session) -> dict:
    """Computes the funnel and source breakdown from the StatusEvent log.

    Aggregated in Python rather than SQL -- at personal-job-search data
    volumes (dozens to low hundreds of rows) this is simpler to read and
    test than equivalent CASE-based SQL, with no real performance cost.
    Worth revisiting if this ever needs to scale past a single user's data.

    "Reached stage X" means there's an explicit StatusEvent for X in that
    application's history -- not inferred from later stages, since the
    board lets a card get dragged directly between non-adjacent columns.
    """
    applications = db.query(models.Application).all()
    total_applications = len(applications)

    events = db.query(models.StatusEvent.application_id, models.StatusEvent.status).all()
    reached_by_app: dict[int, set] = {}
    for app_id, status in events:
        reached_by_app.setdefault(app_id, set()).add(status)

    # Funnel: how many applications ever reached each progress stage.
    funnel = []
    for stage in FUNNEL_STAGES:
        count = sum(1 for statuses in reached_by_app.values() if stage in statuses)
        pct = (count / total_applications * 100) if total_applications else 0.0
        funnel.append({"status": stage, "count": count, "pct_of_total": round(pct, 1)})

    # Source breakdown: interview/offer reach rate per lead source.
    by_source_buckets: dict[str, dict] = {}
    for app in applications:
        source = app.source or "Unspecified"
        bucket = by_source_buckets.setdefault(
            source, {"total": 0, "reached_interview": 0, "reached_offer": 0}
        )
        bucket["total"] += 1
        statuses = reached_by_app.get(app.id, set())
        if models.StatusEnum.INTERVIEW in statuses:
            bucket["reached_interview"] += 1
        if models.StatusEnum.OFFER in statuses:
            bucket["reached_offer"] += 1

    by_source = []
    for source, bucket in sorted(by_source_buckets.items(), key=lambda kv: -kv[1]["total"]):
        total = bucket["total"]
        by_source.append(
            {
                "source": source,
                "total": total,
                "reached_interview": bucket["reached_interview"],
                "reached_offer": bucket["reached_offer"],
                "interview_rate": round(bucket["reached_interview"] / total * 100, 1) if total else 0.0,
                "offer_rate": round(bucket["reached_offer"] / total * 100, 1) if total else 0.0,
            }
        )

    return {
        "total_applications": total_applications,
        "funnel": funnel,
        "by_source": by_source,
    }