import json
import os
import anthropic
import config


def _load_prompt() -> str:
    path = os.path.join(os.path.dirname(__file__), "..", "prompts", "scene_analysis.txt")
    with open(path, "r") as f:
        return f.read()


async def analyze_scenes(
    paragraphs: list[dict],
    max_illustrations: int = config.DEFAULT_ILLUSTRATIONS,
) -> list[dict]:
    """텍스트를 분석하여 삽화를 넣을 장면과 위치를 선정."""
    full_text = ""
    for p in paragraphs:
        full_text += f"[문단 {p['index']}]\n{p['text']}\n\n"

    system_prompt = _load_prompt()
    user_message = (
        f"아래 웹소설 텍스트에서 삽화를 넣기에 가장 좋은 장면 {max_illustrations}개를 선정해주세요.\n\n"
        f"{full_text}"
    )

    client = anthropic.AsyncAnthropic(api_key=config.ANTHROPIC_API_KEY)
    response = await client.messages.create(
        model=config.CLAUDE_MODEL,
        max_tokens=2048,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = response.content[0].text
    # JSON 블록 추출
    if "```json" in raw:
        raw = raw.split("```json")[1].split("```")[0]
    elif "```" in raw:
        raw = raw.split("```")[1].split("```")[0]

    scenes = json.loads(raw.strip())
    # 인덱스 범위 유효성 검사
    max_idx = len(paragraphs) - 1
    scenes = [s for s in scenes if 0 <= s["insert_after"] <= max_idx]
    return scenes[:max_illustrations]
