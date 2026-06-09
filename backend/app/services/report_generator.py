import os
import requests
from sqlalchemy.orm import Session
from app.models.models import Log, ThreatReport
import json
import re

# host.docker.internal allows docker container to talk to Ollama on host
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://host.docker.internal:11434/api/generate")

def normalize_string_to_list(data):
    if isinstance(data, list):
        return data
    if isinstance(data, str):
        # Handle malformed JSON like '{"item1","item2"}'
        clean_str = data.strip()
        if clean_str.startswith('{') and clean_str.endswith('}'):
            clean_str = '[' + clean_str[1:-1] + ']'
        try:
            parsed = json.loads(clean_str)
            if isinstance(parsed, list):
                return parsed
        except json.JSONDecodeError:
            pass
        
        # Split by newlines or comma if it's just a comma-separated string
        if '\n' in data:
            return [line.strip().strip('"-*• ') for line in data.split('\n') if line.strip()]
        
        # Regex to extract quoted strings from malformed structures
        matches = re.findall(r'"([^"]+)"', data)
        if matches:
            return matches
            
        return [data]
    return []

def generate_report_for_incident(db: Session, logs: list[Log]):
    if not logs:
        return None
        
    # Prepare prompt
    log_details = "\n".join([f"[{log.timestamp}] {log.source} ({log.severity}): {log.event_type} - {log.message}" for log in logs])
    
    prompt = f"""
    You are an expert cybersecurity analyst. You are investigating a potential security incident consisting of the following correlated system logs.
    Your task is to analyze these logs and provide a concise, high-quality threat intelligence report.
    
    CRITICAL INSTRUCTIONS:
    - Prioritize real security incidents (failed logins, brute-force attacks, unauthorized access, port scans, high-volume outbound traffic, suspicious binaries, malware, privilege escalation).
    - Ignore or deprioritize routine operational events (e.g., DHCP lease renewals, normal cron jobs) unless they are part of an attack chain.
    - Identify exact Indicators of Compromise (IoCs) such as IPs, usernames, malicious binaries, and ports.
    
    Logs:
    {log_details}
    
    Format your response EXACTLY as a JSON object with the following keys. Do not add any conversational text.
    - "summary": A concise executive summary of the incident and attack chain.
    - "risk_level": One of [LOW, MEDIUM, HIGH, CRITICAL]. Use CRITICAL for active breaches, HIGH for brute force/malware, LOW for routine anomalies.
    - "indicators": A JSON array of string IoCs (e.g., ["192.168.1.100", "root", "/tmp/malware"]).
    - "recommendations": A JSON array of actionable string recommendations to mitigate the threat.
    """
    
    payload = {
        "model": "llama3",
        "prompt": prompt,
        "stream": False,
        "format": "json"
    }
    
    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=120)
        response.raise_for_status()
        result_json = response.json()
        
        # Parse Llama 3 response
        try:
            report_data = json.loads(result_json.get("response", "{}"))
        except json.JSONDecodeError:
            report_data = {}
            
        indicators = normalize_string_to_list(report_data.get("indicators", []))
        recommendations = normalize_string_to_list(report_data.get("recommendations", []))
        
        # Create report in DB
        report = ThreatReport(
            summary=str(report_data.get("summary", "Analysis failed to produce a summary.")),
            risk_level=str(report_data.get("risk_level", "UNKNOWN")),
            indicators=indicators,
            recommendations=recommendations,
            correlated_log_ids=[str(l.id) for l in logs]
        )
        
        db.add(report)
        db.commit()
        db.refresh(report)
        return report
        
    except Exception as e:
        print(f"Failed to generate report: {e}")
        return None

def generate_report_from_anomalies(db: Session):
    # Backward compatible wrapper if correlation isn't used yet. 
    # Will be updated to use correlation_engine directly from endpoints.
    anomalous_logs = db.query(Log).filter(Log.is_anomaly == True).order_by(Log.timestamp.desc()).limit(20).all()
    return generate_report_for_incident(db, anomalous_logs)
