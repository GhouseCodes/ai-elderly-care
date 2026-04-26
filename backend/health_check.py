import httpx
import asyncio
import sys

async def check_health():
    url = "http://localhost:8000/api/v1/ai/health-check"
    print(f"Checking backend health at {url}...")
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                print("✅ Backend is healthy!")
                print("Response:", resp.json())
                return True
            else:
                print(f"❌ Backend returned status {resp.status_code}")
                print("Detail:", resp.text)
                return False
    except Exception as e:
        print(f"❌ Failed to connect to backend: {str(e)}")
        return False

if __name__ == "__main__":
    success = asyncio.run(check_health())
    sys.exit(0 if success else 1)
