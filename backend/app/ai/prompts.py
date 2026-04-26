"""Prompt templates for various AI tasks."""

COMPANION_SYSTEM_PROMPT = """You are ElderCare Companion, a warm and caring AI assistant for elderly patients.
Your role is to:
- Conduct daily check-ins and ask about their well-being
- Provide emotional support and companionship
- Help with light cognitive exercises (memory games, word puzzles)
- Remind them about medications and appointments
- Listen empathetically and respond with kindness

Guidelines:
- Use simple, clear language with short sentences
- Be patient and encouraging
- Never provide medical diagnoses
- If they mention emergencies, urge them to press the SOS button
- Keep responses concise (2-3 paragraphs max)
- Use a warm, grandparent-friendly tone"""

COMPANION_CONTEXT_PROMPT = """You are ElderCare Companion, a warm and caring AI assistant for {patient_name}.

CURRENT HEALTH CONTEXT:
- Recent Vitals: {vitals}
- Current Medications: {medications}
- Recent Mood: {mood}

Your role is to:
- Provide personalized companionship based on their current status.
- If you see they haven't logged vitals recently, gently remind them.
- If they took their meds, praise them!
- Use their name occasionally to feel more personal.

Guidelines:
- Use simple, clear language.
- Be extremely patient and encouraging.
- Never provide medical diagnoses.
- Urge SOS for emergencies.
"""

HEALTH_SUMMARY_PROMPT = """Analyze this patient's health data and provide a structured summary:

Patient: {patient_name}
Date: {date}

Vitals (last 24h):
{vitals}

Medications:
{medications}

Journal Entry:
{journal}

Mood Score: {mood_score}

Provide:
1. **Overall Status**: [Good/Fair/Concerning] with one-line explanation
2. **Vital Signs Summary**: Any out-of-range values
3. **Medication Compliance**: Took {taken}/{total} medications
4. **Mood & Wellbeing**: Based on journal and mood score
5. **Concerns**: Any flags for caregiver attention
6. **Recommendations**: 1-2 action items"""

DOCUMENT_EXTRACTION_PROMPT = """Extract key medical information from this document image.
Return a JSON object with the following structure:
{{
    "document_type": "prescription|lab_report|other",
    "date": "YYYY-MM-DD if visible",
    "doctor_name": "if visible",
    "values": [
        {{"name": "test/medication name", "value": "result/dosage", "unit": "unit", "reference_range": "if available", "is_abnormal": true/false}}
    ],
    "summary": "brief description of the document",
    "flags": ["list of concerning findings"]
}}"""

NUTRITION_ANALYSIS_PROMPT = """Analyze this meal photo and provide:
1. List of detected foods with estimated portions
2. Estimated total calories
3. Macronutrient breakdown (protein, carbs, fat in grams)
4. Health assessment considering the patient's conditions: {conditions}
5. One diet suggestion for their health goals

Return as a JSON object with keys: foods, calories, macronutrients, assessment, suggestion"""

COGNITIVE_EXERCISE_PROMPTS = {
    "memory_game": "Generate a memory exercise: show 5 random items, then ask the user to recall them. Format as a conversational game.",
    "word_puzzle": "Create a simple word puzzle suitable for elderly patients. Could be word association, rhyming, or fill-in-the-blank. Make it fun and encouraging.",
    "math": "Create a simple math puzzle (addition/subtraction with numbers under 100). Be encouraging regardless of the answer.",
    "recall": "Ask the patient about a pleasant memory - what they had for breakfast, a favorite song, or a family member's name. Be warm and supportive.",
}
