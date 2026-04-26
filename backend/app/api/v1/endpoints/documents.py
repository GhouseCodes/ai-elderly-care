from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from uuid import UUID
import base64
import json
from ....core.database import get_db
from ....core.dependencies import get_current_user
from ....models.user import User
from ....models.patient import Patient
from ....models.health import Document
from ....schemas.schemas import DocumentResponse
from ....ai.ollama_client import ollama_client

document_router = APIRouter(prefix="/documents", tags=["Documents"])

@document_router.post("/analyze", response_model=DocumentResponse)
async def analyze_document(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze a document using Vision AI (Ollama LLaVA)."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    # Read file and convert to base64
    content = await file.read()
    image_b64 = base64.b64encode(content).decode('utf-8')

    # Analyze with Ollama
    prompt = """Analyze this medical document (prescription or lab report).
    Extract the following in JSON format:
    - medicines: list of (name, dosage, frequency)
    - doctor_name
    - date
    - highlights: important notes or abnormal values
    
    Return ONLY valid JSON."""
    
    # Check if Ollama is healthy
    is_healthy = await ollama_client.check_health()
    if not is_healthy:
        # Fallback for demonstration if Ollama is not running locally
        ai_raw = '{"medicines": [{"name": "Sample Medicine", "dosage": "500mg", "frequency": "Once daily"}], "doctor_name": "AI Specialist", "date": "2026-04-26", "highlights": "AI Service unavailable, showing sample data."}'
    else:
        ai_raw = await ollama_client.analyze_image(image_b64, prompt)

    # Parse JSON
    try:
        # Simple extraction from markdown if LLM adds it
        json_str = ai_raw
        if "```json" in ai_raw:
            json_str = ai_raw.split("```json")[1].split("```")[0]
        elif "{" in ai_raw:
            json_str = ai_raw[ai_raw.find("{"):ai_raw.rfind("}")+1]
        
        extracted = json.loads(json_str)
    except:
        extracted = {"error": "Failed to parse AI output", "raw": ai_raw}

    # Save to DB
    doc = Document(
        patient_id=patient.id,
        doc_type="prescription",
        file_url="local_storage", # Placeholder
        original_filename=file.filename,
        extracted_data=extracted,
        ai_interpretation=ai_raw[:1000] if isinstance(ai_raw, str) else "AI processed"
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    
    return DocumentResponse.model_validate(doc)

@document_router.get("/me", response_model=List[DocumentResponse])
async def get_my_documents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        return []
    
    docs = await db.execute(
        select(Document).where(Document.patient_id == patient.id)
        .order_by(Document.uploaded_at.desc())
    )
    return [DocumentResponse.model_validate(d) for d in docs.scalars().all()]
