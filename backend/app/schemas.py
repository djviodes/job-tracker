from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict

from .models import StatusEnum


class StatusEventBase(BaseModel):
    status: StatusEnum
    notes: Optional[str] = None


class StatusEventCreate(StatusEventBase):
    pass


class StatusEventOut(StatusEventBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    timestamp: datetime


class ApplicationBase(BaseModel):
    company: str
    role_title: str
    job_posting_url: Optional[str] = None
    notes: Optional[str] = None
    source: Optional[str] = None


class ApplicationCreate(ApplicationBase):
    date_applied: Optional[datetime] = None  # defaults to "now" server-side if omitted


class ApplicationUpdate(BaseModel):
    company: Optional[str] = None
    role_title: Optional[str] = None
    job_posting_url: Optional[str] = None
    notes: Optional[str] = None
    source: Optional[str] = None


class ApplicationOut(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    date_applied: datetime
    current_status: StatusEnum
    status_events: List[StatusEventOut] = []


class FunnelStage(BaseModel):
    status: StatusEnum
    count: int
    pct_of_total: float


class SourceBreakdown(BaseModel):
    source: str
    total: int
    reached_interview: int
    reached_offer: int
    interview_rate: float
    offer_rate: float


class AnalyticsOut(BaseModel):
    total_applications: int
    funnel: List[FunnelStage]
    by_source: List[SourceBreakdown]