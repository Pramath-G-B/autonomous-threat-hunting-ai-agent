from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime
import uuid

class LogBase(BaseModel):
    timestamp: datetime
    source: str
    severity: str
    event_type: str
    message: str

class LogCreate(LogBase):
    pass

class LogResponse(LogBase):
    id: uuid.UUID
    anomaly_score: Optional[float]
    is_anomaly: bool

    class Config:
        from_attributes = True

class ThreatReportBase(BaseModel):
    summary: str
    risk_level: str
    indicators: Any
    recommendations: Any
    correlated_log_ids: List[str]

class ThreatReportCreate(ThreatReportBase):
    pass

class ThreatReportResponse(ThreatReportBase):
    id: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True
