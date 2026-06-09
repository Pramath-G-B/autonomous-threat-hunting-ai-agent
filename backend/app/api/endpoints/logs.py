from fastapi import APIRouter, Depends, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.models.models import Log
from app.schemas.schemas import LogResponse
from app.services.log_parser import parse_and_store_logs
from app.services.ai_engine import run_anomaly_detection

router = APIRouter()

@router.post("/upload")
async def upload_logs(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    contents = await file.read()
    # Process logs
    logs_inserted = parse_and_store_logs(contents.decode('utf-8'), file.filename, db)
    
    # Trigger anomaly detection in background
    background_tasks.add_task(run_anomaly_detection, db)
    
    return {"message": f"Successfully uploaded and parsed {logs_inserted} logs. Anomaly detection is running in the background."}

@router.get("/", response_model=List[LogResponse])
def get_logs(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    logs = db.query(Log).order_by(Log.timestamp.desc()).offset(skip).limit(limit).all()
    return logs
