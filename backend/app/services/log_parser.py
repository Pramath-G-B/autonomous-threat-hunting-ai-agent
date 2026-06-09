import pandas as pd
from io import StringIO
from sqlalchemy.orm import Session
from app.models.models import Log
from datetime import datetime
import json

def parse_and_store_logs(file_content: str, filename: str, db: Session) -> tuple[int, int]:
    """
    Parses CSV logs and stores them in the DB.
    Assumes CSV format: timestamp,source,severity,event_type,message
    Returns (imported_count, skipped_count)
    """
    try:
        # Using pandas for easy CSV parsing
        df = pd.read_csv(StringIO(file_content))
        
        # Verify required columns
        required_cols = ['timestamp', 'source', 'severity', 'event_type', 'message']
        if not all(col in df.columns for col in required_cols):
            raise ValueError(f"CSV must contain columns: {required_cols}")

        logs_to_insert = []
        skipped = 0
        
        for _, row in df.iterrows():
            try:
                dt = pd.to_datetime(row['timestamp']).to_pydatetime()
            except:
                dt = datetime.utcnow()
                
            source = str(row['source'])
            message = str(row['message'])
            
            # Deduplication Check
            existing = db.query(Log).filter(
                Log.timestamp == dt,
                Log.source == source,
                Log.message == message
            ).first()
            
            if existing:
                skipped += 1
                continue

            log = Log(
                timestamp=dt,
                source=source,
                severity=str(row['severity']),
                event_type=str(row['event_type']),
                message=message
            )
            logs_to_insert.append(log)
            
        if logs_to_insert:
            # Batch size optimization
            db.bulk_save_objects(logs_to_insert)
            db.commit()
            
        return len(logs_to_insert), skipped
    except Exception as e:
        db.rollback()
        print(f"Error parsing logs: {e}")
        return 0, 0
