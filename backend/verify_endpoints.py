import httpx
import asyncio
import sys

BASE_URL = "http://localhost:8000/api/v1"

async def test_flow():
    async with httpx.AsyncClient(timeout=30.0) as client:
        print("Starting API Verification...")
        
        # 1. Health Check
        try:
            resp = await client.get(f"{BASE_URL}/ai/health-check")
            print(f"Health Check: {resp.status_code} - {resp.json()}")
        except Exception as e:
            print(f"Health Check Failed: {e}")

        # 2. Auth - Register
        email = "test_user@example.com"
        password = "password123"
        try:
            resp = await client.post(f"{BASE_URL}/auth/register", json={
                "email": email,
                "password": password,
                "first_name": "Test",
                "last_name": "User",
                "role": "patient"
            })
            if resp.status_code in (201, 400):
                print(f"Register: {resp.status_code} (Expected 201 or 400 if exists)")
                if resp.status_code == 400:
                    # Login if already exists
                    resp = await client.post(f"{BASE_URL}/auth/login", json={"email": email, "password": password})
            else:
                print(f"Register Failed: {resp.status_code} - {resp.text}")
                return

            token = resp.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            print("Auth Successful")
        except Exception as e:
            print(f"Auth Test Failed: {e}")
            return

        # 3. Patient Profile
        try:
            resp = await client.get(f"{BASE_URL}/patients/me/profile", headers=headers)
            print(f"Patient Profile: {resp.status_code}")
        except Exception as e:
            print(f"Patient Profile Failed: {e}")

        # 4. AI Chat
        try:
            resp = await client.post(f"{BASE_URL}/ai/chat", headers=headers, json={"message": "Hello, how are you?"})
            print(f"AI Chat: {resp.status_code}")
            if resp.status_code == 200:
                print(f"AI Reply: {resp.json()['reply'][:50]}...")
        except Exception as e:
            print(f"AI Chat Failed: {e}")

        # 5. Vitals
        try:
            resp = await client.post(f"{BASE_URL}/vitals/", headers=headers, json={
                "vital_type": "heart_rate",
                "value": 72,
                "unit": "bpm"
            })
            print(f"Record Vital: {resp.status_code}")
        except Exception as e:
            print(f"Vital Record Failed: {e}")

        # 6. Nutrition Analysis
        try:
            resp = await client.post(f"{BASE_URL}/nutrition/", headers=headers, json={
                "meal_type": "lunch",
                "detected_foods": "Chicken salad and a glass of water",
                "water_intake_ml": 250
            })
            print(f"Log Nutrition: {resp.status_code} - {resp.json().get('ai_suggestion', 'No suggestion')[:50]}...")
        except Exception as e:
            print(f"Nutrition Log Failed: {e}")

        # 7. Analyze Meal (New Endpoint)
        try:
            resp = await client.post(f"{BASE_URL}/nutrition/analyze-meal?description=I had a burger and fries", headers=headers)
            print(f"Analyze Meal: {resp.status_code} - {resp.json().get('analysis', 'No result')[:50]}...")
        except Exception as e:
            print(f"Analyze Meal Failed: {e}")

        print("Verification Complete.")

if __name__ == "__main__":
    asyncio.run(test_flow())
