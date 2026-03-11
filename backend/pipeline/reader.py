import re


def parse_text(raw_text: str) -> list[dict]:
    """텍스트를 문단 배열로 파싱. 빈 줄 기준으로 분리."""
    lines = raw_text.strip().split("\n")
    paragraphs: list[dict] = []
    current: list[str] = []

    for line in lines:
        stripped = line.strip()
        if stripped == "":
            if current:
                paragraphs.append({
                    "index": len(paragraphs),
                    "text": "\n".join(current),
                })
                current = []
        else:
            current.append(stripped)

    if current:
        paragraphs.append({
            "index": len(paragraphs),
            "text": "\n".join(current),
        })

    return paragraphs
