# ElderCare AI — Full-Stack Elderly Healthcare Platform

A comprehensive AI-powered elderly health care platform with two products:
- **Patient Mobile App** (React Native + Expo)
- **Caregiver/Nurse Web Dashboard** (React + Vite + FastAPI)

## Quick Start (Docker - Recommended)

The easiest way to run the entire backend and web dashboard is via Docker Compose.

### 1. Launch the Stack
```bash
docker compose up --build -d
```
This starts:
- **Web Dashboard**: [http://localhost](http://localhost) (Port 80)
- **Backend API**: [http://localhost:8000/api/v1](http://localhost:8000/api/v1)
- **API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **MinIO Console**: [http://localhost:9001](http://localhost:9001)

### 2. Setup Ollama
Ensure **Ollama** is running on your **host machine** with the required models:
```bash
ollama pull llama3
ollama serve
```
The Docker containers connect to Ollama via `host.docker.internal:11434`.

---

## Mobile App Setup

### 1. Install Dependencies
```bash
cd mobile
npm install
```

### 2. Configure API URL
The mobile app is configured to connect to your host's local IP (`192.168.1.103`). If your IP changes, update it in `mobile/services/api.js`.

### 3. Start Expo
```bash
npx expo start
```
Scan the QR code with the **Expo Go** app on your phone. Ensure your phone and computer are on the same Wi-Fi network.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native + Expo SDK 52 |
| Web Dashboard | React 18 + Vite |
| Backend | FastAPI (Python 3.12) |
| Database | PostgreSQL 16 + pgvector |
| Cache/Queue | Redis 7 + Celery 5 |
| AI | Ollama (LLaMA 3) |
| Storage | MinIO |

## Project Structure

- `backend/`: FastAPI application and Celery tasks.
- `dashboard/`: React web dashboard for caregivers.
- `mobile/`: React Native application for patients.
- `docker-compose.yml`: Orchestration for all services.
- `docker.env`: Environment variables for the Docker environment.
