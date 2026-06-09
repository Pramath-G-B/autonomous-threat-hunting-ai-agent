from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.models.models import ThreatReport
from app.schemas.schemas import ThreatReportResponse
from app.services.report_generator import generate_report_from_anomalies

router = APIRouter()

@router.post("/generate", response_model=ThreatReportResponse)
def generate_report(db: Session = Depends(get_db)):
    try:
        report = generate_report_from_anomalies(db)
        if not report:
            raise HTTPException(status_code=400, detail="Not enough anomalous data to generate a report.")
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/", response_model=List[ThreatReportResponse])
def get_reports(db: Session = Depends(get_db)):
    reports = db.query(ThreatReport).order_by(ThreatReport.created_at.desc()).all()
    return reports
