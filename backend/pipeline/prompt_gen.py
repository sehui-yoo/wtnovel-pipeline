import json
import os
import anthropic
import config


def _load_prompt() -> str:
    path = os.path.join(os.path.dirname(__file__), "..", "prompts", "image_prompt.txt")
    with open(path, "r") as f:
        return f.read()


async def generate_image_prompt(
    scene: dict,
    paragraphs: list[dict],
    style: str = config.DEFAULT_STYLE,
) -> dict:
    """장면 정보를 바탕으로 Leonardo AI용 이미지 프롬프트를 생성."""
    idx = scene["insert_after"]
    # 주변 문맥 (앞뒤 2문단)
    start = max(0, idx - 1)
    end = min(len(paragraphs), idx + 3)
    context_text = "\n\n".join(p["text"] for p in paragraphs[start:end])

    system_prompt = _load_prompt()
    user_message = (
        f"## 장면 정보\n"
        f"- 요약: {scene['scene_summary']}\n"
        f"- 시각 요소: {scene['visual_elements']}\n"
        f"- 분위기: {scene['mood']}\n"
        f"- 스타일: {style}\n\n"
        f"## 주변 원문\n{context_text}"
    )

    client = anthropic.AsyncAnthropic(api_key=config.ANTHROPIC_API_KEY)
    response = await client.messages.create(
        model=config.CLAUDE_MODEL,
        max_tokens=1024,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = response.content[0].text
    if "```json" in raw:
        raw = raw.split("```json")[1].split("```")[0]
    elif "```" in raw:
        raw = raw.split("```")[1].split("```")[0]

    return json.loads(raw.strip())
