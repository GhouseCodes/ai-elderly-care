"""Ollama client for LLaMA 3 chat, summarization, and analysis."""
import httpx
import json
from typing import Optional, List, AsyncGenerator
from ..core.config import get_settings

settings = get_settings()


class OllamaClient:
    """Async client for Ollama API (v0.20.3 compatible)."""

    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL
        self.model = settings.OLLAMA_MODEL
        self.vision_model = settings.OLLAMA_VISION_MODEL

    async def generate(self, prompt: str, system: str = None, model: str = None) -> str:
        """Generate a completion from Ollama."""
        payload = {
            "model": model or self.model,
            "prompt": prompt,
            "stream": False,
        }
        if system:
            payload["system"] = system

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(f"{self.base_url}/api/generate", json=payload)
                resp.raise_for_status()
                return resp.json().get("response", "")
            except Exception as e:
                return f"AI service unavailable: {str(e)}"

    async def chat(self, messages: List[dict], system: str = None, model: str = None) -> str:
        """Chat completion with message history."""
        chat_messages = []
        if system:
            chat_messages.append({"role": "system", "content": system})
        chat_messages.extend(messages)

        payload = {
            "model": model or self.model,
            "messages": chat_messages,
            "stream": False,
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(f"{self.base_url}/api/chat", json=payload)
                resp.raise_for_status()
                return resp.json().get("message", {}).get("content", "")
            except Exception as e:
                return f"AI service unavailable: {str(e)}"

    async def analyze_image(self, image_base64: str, prompt: str) -> str:
        """Analyze an image using the vision model (LLaVA)."""
        payload = {
            "model": self.vision_model,
            "prompt": prompt,
            "images": [image_base64],
            "stream": False,
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(f"{self.base_url}/api/generate", json=payload)
                resp.raise_for_status()
                return resp.json().get("response", "")
            except Exception as e:
                return f"Vision AI unavailable: {str(e)}"

    async def summarize_health(self, patient_data: dict) -> str:
        """Generate a health summary for a patient."""
        system = """You are a medical AI assistant helping caregivers understand patient health status.
        Provide clear, concise summaries. Flag any concerns. Use simple language."""

        prompt = f"""Summarize this patient's health data:
        Vitals: {json.dumps(patient_data.get('vitals', []))}
        Medications: {json.dumps(patient_data.get('medications', []))}
        Recent Journal: {patient_data.get('journal', 'No entries')}
        Mood Trend: {patient_data.get('mood', 'Unknown')}

        Provide:
        1. Overall status (good/fair/concerning)
        2. Key highlights
        3. Any concerns or flags
        4. Recommended actions"""

        return await self.generate(prompt, system=system)

    async def generate_pre_visit_summary(self, patient_data: dict) -> str:
        """Generate 'what to tell your doctor' summary."""
        system = "You are a helpful medical assistant preparing a patient for a doctor visit."
        prompt = f"""Based on this patient's recent health data, create a brief summary of things to discuss with the doctor:

        Recent Vitals: {json.dumps(patient_data.get('vitals', []))}
        Current Medications: {json.dumps(patient_data.get('medications', []))}
        Recent Symptoms/Journal: {patient_data.get('journal', 'None')}
        Concerns: {patient_data.get('concerns', 'None')}

        Format as a simple numbered list the patient can read to their doctor."""

        return await self.generate(prompt, system=system)

    async def interpret_lab_results(self, extracted_data: dict) -> str:
        """Interpret lab results and flag abnormal values."""
        system = "You are a medical AI. Interpret lab results in simple language. Flag any abnormal values clearly."
        prompt = f"""Interpret these lab results:
        {json.dumps(extracted_data)}

        For each value:
        1. State if it's normal, low, or high
        2. Explain what it means in simple terms
        3. Flag any values that need immediate attention"""

        return await self.generate(prompt, system=system)

    async def suggest_care_interventions(self, patient_history: dict) -> str:
        """AI-suggested care plan interventions."""
        system = "You are a clinical care planning assistant. Suggest evidence-based interventions."
        prompt = f"""Based on this patient history, suggest care plan interventions:
        Conditions: {patient_history.get('conditions', 'None')}
        Current Medications: {json.dumps(patient_history.get('medications', []))}
        Recent Vitals Trends: {json.dumps(patient_history.get('vital_trends', []))}
        Risk Tier: {patient_history.get('risk_tier', 'unknown')}

        Suggest 3-5 specific interventions with rationale."""

        return await self.generate(prompt, system=system)

    async def generate_shift_handoff(self, shift_data: dict) -> str:
        """Auto-draft shift handoff summary."""
        system = "You are a nursing handoff assistant. Create clear, structured handoff notes."
        prompt = f"""Create a shift handoff summary:
        Patient: {shift_data.get('patient_name', 'Unknown')}
        Shift: {shift_data.get('shift', 'Unknown')}
        Events: {json.dumps(shift_data.get('events', []))}
        Medications Given: {json.dumps(shift_data.get('meds_given', []))}
        Vitals: {json.dumps(shift_data.get('vitals', []))}
        Notes: {shift_data.get('notes', 'None')}

        Format as a structured handoff note with: Status, Key Events, Pending Tasks, Concerns."""

        return await self.generate(prompt, system=system)

    async def check_health(self) -> bool:
        """Check if Ollama is available."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
                return resp.status_code == 200
        except Exception:
            return False


# Singleton
ollama_client = OllamaClient()
