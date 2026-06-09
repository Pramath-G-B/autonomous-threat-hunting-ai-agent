from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db.database import get_db
from app.models.models import Log

router = APIRouter()

@router.get("/metrics")
def get_metrics(db: Session = Depends(get_db)):
    total_logs = db.query(Log).count()
    anomalies = db.query(Log).filter(Log.is_anomaly == True).count()
    critical_logs = db.query(Log).filter(Log.severity == "CRITICAL").count()
    
    risk_score = 0
    if total_logs > 0:
        risk_score = min(100, int((anomalies / total_logs) * 100 * 5)) # simple heuristic
        
    return {
        "total_logs": total_logs,
        "threats_detected": anomalies,
        "critical_alerts": critical_logs,
        "risk_score": risk_score
    }

@router.get("/trend")
def get_anomaly_trend(db: Session = Depends(get_db)):
    logs = db.query(Log.timestamp, Log.is_anomaly).all()
    
    trend = {}
    for log in logs:
        date_str = log.timestamp.strftime("%Y-%m-%d")
        if date_str not in trend:
            trend[date_str] = {"date": date_str, "total": 0, "anomalies": 0}
        trend[date_str]["total"] += 1
        if log.is_anomaly:
            trend[date_str]["anomalies"] += 1
            
    result = list(trend.values())
    result.sort(key=lambda x: x["date"])
    return result
