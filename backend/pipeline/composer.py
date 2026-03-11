def compose_result(
    paragraphs: list[dict],
    scenes: list[dict],
    image_paths: list[str],
    job_id: str,
) -> list[dict]:
    """문단 배열과 삽화 정보를 합쳐서 구조화된 결과물 생성."""
    # 삽화 삽입 위치 매핑: insert_after 인덱스 → (scene, image_path)
    insert_map: dict[int, list[tuple[dict, str, int]]] = {}
    for i, (scene, path) in enumerate(zip(scenes, image_paths)):
        key = scene["insert_after"]
        if key not in insert_map:
            insert_map[key] = []
        insert_map[key].append((scene, path, i))

    result: list[dict] = []
    for p in paragraphs:
        result.append({"type": "text", "content": p["text"]})
        if p["index"] in insert_map:
            for scene, path, idx in insert_map[p["index"]]:
                result.append({
                    "type": "illustration",
                    "image_url": f"/api/jobs/{job_id}/images/{idx}",
                    "scene_summary": scene["scene_summary"],
                    "image_index": idx,
                })

    return result


def compose_html(paragraphs: list[dict], scenes: list[dict], job_id: str) -> str:
    """삽화가 포함된 HTML 파일 생성."""
    result = compose_result(paragraphs, scenes, [f"{i}.png" for i in range(len(scenes))], job_id)

    html_parts = [
        "<!DOCTYPE html>",
        '<html lang="ko">',
        "<head>",
        '<meta charset="UTF-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
        "<title>웹소설 삽화</title>",
        "<style>",
        "body { max-width: 720px; margin: 40px auto; padding: 0 20px; font-family: 'Noto Sans KR', sans-serif; line-height: 1.8; color: #333; background: #fafafa; }",
        "p { margin: 1.2em 0; font-size: 16px; }",
        ".illustration { text-align: center; margin: 2em 0; }",
        ".illustration img { max-width: 100%; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }",
        ".illustration .caption { font-size: 14px; color: #888; margin-top: 8px; }",
        "</style>",
        "</head>",
        "<body>",
    ]

    for item in result:
        if item["type"] == "text":
            for line in item["content"].split("\n"):
                html_parts.append(f"<p>{line}</p>")
        elif item["type"] == "illustration":
            html_parts.append('<div class="illustration">')
            html_parts.append(f'<img src="{item["image_url"]}" alt="{item["scene_summary"]}">')
            html_parts.append(f'<div class="caption">{item["scene_summary"]}</div>')
            html_parts.append("</div>")

    html_parts.extend(["</body>", "</html>"])
    return "\n".join(html_parts)
