from sqlalchemy.orm import Session
from app.models.models import Log
from typing import List
from datetime import timedelta
import re

def extract_ip(text: str) -> str:
    match = re.search(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', text)
    return match.group(0) if match else None

def extract_user(text: str) -> str:
    # Look for 'user X', 'for X', 'user=X'
    match = re.search(r'(?:user|for|user=)\s*([a-zA-Z0-9_-]+)', text, re.IGNORECASE)
    return match.group(1) if match else None

def correlate_anomalies(db: Session, time_window_minutes=10) -> List[List[Log]]:
    """
    Groups anomalous logs into incidents (attack chains) based on time proximity, shared IP, or user.
    """
    # Get all unprocessed anomalies (for MVP, let's just correlate recent ones, say last 100)
    anomalies = db.query(Log).filter(Log.is_anomaly == True).order_by(Log.timestamp.desc()).limit(100).all()
    
    if not anomalies:
        return []
        
    # Sort chronologically for correlation
    anomalies.sort(key=lambda x: x.timestamp)
    
    incidents = []
    
    for log in anomalies:
        log_ip = extract_ip(log.source + " " + log.message)
        log_user = extract_user(log.message)
        
        placed = False
        # Try to place log into an existing incident
        for incident in incidents:
            last_log = incident[-1]
            time_diff = abs((log.timestamp - last_log.timestamp).total_seconds()) / 60.0
            
            # If within time window
            if time_diff <= time_window_minutes:
                # Check for shared attributes
                incident_ips = {extract_ip(l.source + " " + l.message) for l in incident}
                incident_users = {extract_user(l.message) for l in incident}
                
                if (log_ip and log_ip in incident_ips) or (log_user and log_user in incident_users):
                    incident.append(log)
                    placed = True
                    break
        
        if not placed:
            # Start new incident
            incidents.append([log])
            
    # Filter out incidents with only 1 log if we want to be strict, but for now we report all.
    return incidents
