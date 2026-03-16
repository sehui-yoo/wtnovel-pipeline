import os
import re
import tempfile

import ebooklib
from bs4 import BeautifulSoup
from ebooklib import epub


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


def extract_text_from_epub(file_bytes: bytes) -> str:
    """EPUB 파일 바이트에서 텍스트를 추출한다."""
    tmp_fd, tmp_path = tempfile.mkstemp(suffix=".epub")
    try:
        os.write(tmp_fd, file_bytes)
        os.close(tmp_fd)
        book = epub.read_epub(tmp_path)
    finally:
        os.unlink(tmp_path)
    texts: list[str] = []

    for item in book.get_items_of_type(ebooklib.ITEM_DOCUMENT):
        soup = BeautifulSoup(item.get_content(), "lxml")
        # 스크립트/스타일 태그 제거
        for tag in soup(["script", "style"]):
            tag.decompose()

        # <p>, <div>, <h1>~<h6> 태그 기준으로 문단 추출
        block_tags = soup.find_all(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6"])
        if block_tags:
            for tag in block_tags:
                text = tag.get_text(strip=True)
                if text:
                    texts.append(text)
                    texts.append("")  # 각 문단 사이에 빈 줄 → parse_text()가 개별 문단으로 분리
        else:
            # 블록 태그가 없으면 전체 텍스트 추출
            body_text = soup.get_text(separator="\n", strip=True)
            if body_text:
                texts.append(body_text)
                texts.append("")

    return "\n".join(texts).strip()
