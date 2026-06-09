from sqlalchemy.orm import Session
from app.models.models import Log
from sklearn.ensemble import IsolationForest
from sentence_transformers import SentenceTransformer
import numpy as np
import re

# Lazy loading model
_model = None

def get_sentence_transformer():
    global _model
    if _model is None:
        _model = SentenceTransformer('all-MiniLM-L6-v2')
    return _model

def calculate_heuristic_score(log: Log) -> float:
    score = 0.0
    
    # 1. Severity Weighting
    severity_weights = {
        "CRITICAL": 5.0,
        "ERROR": 4.0,
        "WARNING": 3.0,
        "INFO": 1.0
    }
    score += severity_weights.get(log.severity.upper(), 1.0)
    
    # 2. Event Type Weighting
    high_risk_events = ["login_failed", "unauthorized_access", "port_scan", "outbound_traffic", "privilege_escalation", "malware"]
    if log.event_type.lower() in high_risk_events:
        score += 3.0
    elif log.event_type.lower() == "dhcp_renewal":
        score -= 2.0  # Downweight normal noisy events
        
    # 3. Suspicious Keyword Detection
    suspicious_keywords = [
        r"brute\s*force", r"miner", r"unauthorized", r"port\s*scan",
        r"reverse\s*shell", r"malware", r"privilege\s*escalation",
        r"command\s*and\s*control", r"c2", r"outbound\s*traffic"
    ]
    message_lower = log.message.lower()
    for kw in suspicious_keywords:
        if re.search(kw, message_lower):
            score += 2.0
            
    return score

def run_anomaly_detection(db: Session):
    """
    Fetches logs, generates embeddings, and runs Isolation Forest combined with heuristics.
    """
    # Incremental processing: fetch logs where anomaly_score is null
    unprocessed_logs = db.query(Log).filter(Log.anomaly_score == None).all()
    if not unprocessed_logs:
        return

    # 4. Frequency Detection (Failed logins from same IP)
    # We will do a simple pass over unprocessed logs (ideally this should query recent history too)
    ip_failure_counts = {}
    for log in unprocessed_logs:
        if log.event_type.lower() == "login_failed":
            # Extract IP from source or message (simple regex)
            ip_match = re.search(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', log.source + " " + log.message)
            if ip_match:
                ip = ip_match.group(0)
                ip_failure_counts[ip] = ip_failure_counts.get(ip, 0) + 1

    model = get_sentence_transformer()
    
    # Generate embeddings only for logs that need it
    messages = [log.message for log in unprocessed_logs]
    embeddings = model.encode(messages)
    
    # Update embeddings
    for i, log in enumerate(unprocessed_logs):
        log.embedding = embeddings[i].tolist()

    # Isolation Forest on a recent window to maintain baseline
    # Fetch up to 1000 recent logs (including already processed ones) to fit IF
    recent_logs = db.query(Log).order_by(Log.timestamp.desc()).limit(1000).all()
    if len(recent_logs) >= 10:
        recent_embeddings = np.array([l.embedding for l in recent_logs if l.embedding])
        
        if len(recent_embeddings) >= 10:
            clf = IsolationForest(contamination=0.05, random_state=42)
            clf.fit(recent_embeddings)
            
            # Predict for unprocessed
            if len(embeddings) > 0:
                preds = clf.predict(embeddings)
                if_scores = clf.decision_function(embeddings)
                
                # Normalize IF scores to a positive range, invert so lower is more anomalous
                # decision_function: <0 is anomaly, >0 is normal
                # We want higher score = more anomalous
                anom_scores = -1 * if_scores
                
                for i, log in enumerate(unprocessed_logs):
                    heuristic_score = calculate_heuristic_score(log)
                    
                    # Apply frequency penalty
                    ip_match = re.search(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', log.source + " " + log.message)
                    if ip_match and log.event_type.lower() == "login_failed":
                        if ip_failure_counts.get(ip_match.group(0), 0) >= 3:
                            heuristic_score += 3.0
                            
                    # Combine IF anomaly score (scaled) with heuristic score
                    final_score = heuristic_score + float(anom_scores[i] * 2) 
                    
                    log.anomaly_score = final_score
                    # Threshold for anomaly: e.g. final_score > 4.0
                    log.is_anomaly = bool(final_score > 4.0)

    else:
        # Fallback if not enough logs for IF
        for log in unprocessed_logs:
            heuristic_score = calculate_heuristic_score(log)
            ip_match = re.search(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', log.source + " " + log.message)
            if ip_match and log.event_type.lower() == "login_failed":
                if ip_failure_counts.get(ip_match.group(0), 0) >= 3:
                    heuristic_score += 3.0
            
            log.anomaly_score = heuristic_score
            log.is_anomaly = bool(heuristic_score > 4.0)
            
    db.commit()
