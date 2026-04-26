import httpx
import asyncio

async def main():
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get("http://localhost:11434/api/tags")
            print(f"Ollama Tags: {resp.status_code}")
            print(resp.json())
        except Exception as e:
            print(f"Error checking Ollama: {e}")

if __name__ == "__main__":
    asyncio.run(main())
