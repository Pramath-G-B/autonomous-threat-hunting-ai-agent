# Autonomous Threat Hunting AI Agent

An AI-powered cybersecurity platform that proactively hunts for threats by analyzing system, authentication, and network logs. It leverages machine learning (Isolation Forest) to detect anomalies and a Local LLM (Llama 3 via Ollama) to generate human-readable threat intelligence reports.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Recharts
- **Backend:** Python FastAPI, SQLAlchemy, scikit-learn, sentence-transformers
- **Database:** PostgreSQL
- **AI/LLM:** Llama 3 (via local Ollama deployment)

## Prerequisites
1. **Docker and Docker Compose:** To run the database, frontend, and backend.
2. **Ollama:** You must have [Ollama](https://ollama.com/) installed on your host machine to run Llama 3 locally.
   - Install Ollama.
   - Run `ollama pull llama3`.
   - Ensure Ollama is running (default port `11434`).

## Setup and Running

1. Clone this repository or navigate to the directory.
2. Run Docker Compose:
   ```bash
   docker-compose up --build
   ```
3. Access the applications:
   - **Frontend:** [http://localhost:5173](http://localhost:5173)
   - **Backend API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

## Usage
1. Navigate to the **Upload Logs** page on the frontend.
2. Upload the `data/sample_logs.csv` file to simulate ingestion of system events.
3. The AI engine will parse the logs, generate embeddings, and run an Isolation Forest anomaly detection algorithm in the background.
4. Go to the **Dashboard** and **Analytics** pages to view the detected threats and metrics.
5. Go to the **Reports** page and click "Generate New Report". The backend will gather the anomalous logs, send them to your local Ollama instance, and generate a comprehensive threat report.
