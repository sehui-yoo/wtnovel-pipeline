import asyncio
import os
import httpx
import config

LEONARDO_API_BASE = "https://cloud.leonardo.ai/api/rest/v1"


async def generate_image(prompt: str, job_id: str, image_index: int) -> str:
    """Leonardo AI로 이미지를 생성하고 로컬에 저장. 저장된 파일 경로 반환."""
    headers = {
        "Authorization": f"Bearer {config.LEONARDO_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "prompt": prompt,
        "modelId": config.LEONARDO_MODEL_ID,
        "width": 1024,
        "height": 1024,
        "num_images": 1,
    }

    async with httpx.AsyncClient(timeout=120) as http:
        # 1) 생성 요청
        res = await http.post(
            f"{LEONARDO_API_BASE}/generations",
            headers=headers,
            json=payload,
        )
        res.raise_for_status()
        generation_id = res.json()["sdGenerationJob"]["generationId"]

        # 2) 폴링: 완료될 때까지 대기 (최대 120초)
        image_url = None
        for _ in range(60):
            await asyncio.sleep(2)
            poll = await http.get(
                f"{LEONARDO_API_BASE}/generations/{generation_id}",
                headers=headers,
            )
            poll.raise_for_status()
            data = poll.json()["generations_by_pk"]
            status = data.get("status")

            if status == "COMPLETE":
                images = data.get("generated_images", [])
                if images:
                    image_url = images[0]["url"]
                break
            elif status == "FAILED":
                raise RuntimeError(f"Leonardo generation failed: {generation_id}")

        if not image_url:
            raise RuntimeError(f"Leonardo generation timed out: {generation_id}")

        # 3) 이미지 다운로드 & 저장
        job_dir = os.path.join(config.STORAGE_DIR, job_id)
        os.makedirs(job_dir, exist_ok=True)
        file_path = os.path.join(job_dir, f"{image_index}.png")

        img_response = await http.get(image_url)
        with open(file_path, "wb") as f:
            f.write(img_response.content)

    return file_path
