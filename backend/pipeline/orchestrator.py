import asyncio
import uuid
from dataclasses import dataclass, field
from enum import Enum

from pipeline.reader import parse_text
from pipeline.analyzer import analyze_scenes
from pipeline.prompt_gen import generate_image_prompt
from pipeline.image_gen import generate_image
from pipeline.composer import compose_result


class JobStatus(str, Enum):
    PENDING = "pending"
    PARSING = "parsing"
    ANALYZING = "analyzing"
    GENERATING_PROMPTS = "generating_prompts"
    GENERATING_IMAGES = "generating_images"
    COMPOSING = "composing"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class JobState:
    job_id: str
    status: JobStatus = JobStatus.PENDING
    progress: int = 0
    message: str = ""
    paragraphs: list[dict] = field(default_factory=list)
    scenes: list[dict] = field(default_factory=list)
    image_prompts: list[dict] = field(default_factory=list)
    image_paths: list[str] = field(default_factory=list)
    result: list[dict] = field(default_factory=list)
    error: str | None = None


# 인메모리 작업 저장소
jobs: dict[str, JobState] = {}
# SSE 이벤트 큐
job_events: dict[str, asyncio.Queue] = {}


def create_job() -> str:
    job_id = uuid.uuid4().hex[:12]
    jobs[job_id] = JobState(job_id=job_id)
    job_events[job_id] = asyncio.Queue()
    return job_id


async def _emit(job_id: str, state: JobState):
    """SSE 이벤트 발행."""
    event = {
        "status": state.status.value,
        "progress": state.progress,
        "message": state.message,
    }
    if state.scenes:
        event["scenes"] = [
            {"scene_summary": s["scene_summary"], "insert_after": s["insert_after"]}
            for s in state.scenes
        ]
    if state.status == JobStatus.COMPLETED:
        event["illustration_count"] = len(state.image_paths)
    if state.error:
        event["error"] = state.error

    queue = job_events.get(job_id)
    if queue:
        await queue.put(event)


async def run_pipeline(
    job_id: str,
    text: str,
    max_illustrations: int = 3,
    style: str = "anime style illustration",
):
    state = jobs[job_id]
    try:
        # Step 1: 텍스트 파싱
        state.status = JobStatus.PARSING
        state.progress = 5
        state.message = "텍스트 분석 중..."
        await _emit(job_id, state)

        state.paragraphs = parse_text(text)
        state.progress = 10
        state.message = f"{len(state.paragraphs)}개 문단 파싱 완료"
        await _emit(job_id, state)

        # Step 2: 장면 분석
        state.status = JobStatus.ANALYZING
        state.progress = 15
        state.message = "AI가 삽화 장면을 선정하고 있습니다..."
        await _emit(job_id, state)

        state.scenes = await analyze_scenes(state.paragraphs, max_illustrations)
        state.progress = 35
        state.message = f"삽화 위치 {len(state.scenes)}곳 선정 완료"
        await _emit(job_id, state)

        # Step 3: 이미지 프롬프트 생성
        state.status = JobStatus.GENERATING_PROMPTS
        state.progress = 40
        state.message = "이미지 프롬프트 생성 중..."
        await _emit(job_id, state)

        for i, scene in enumerate(state.scenes):
            prompt_data = await generate_image_prompt(scene, state.paragraphs, style)
            state.image_prompts.append(prompt_data)
            state.progress = 40 + int(15 * (i + 1) / len(state.scenes))
            await _emit(job_id, state)

        state.progress = 55
        state.message = "이미지 프롬프트 생성 완료"
        await _emit(job_id, state)

        # Step 4: 이미지 생성 (병렬)
        state.status = JobStatus.GENERATING_IMAGES
        state.message = "이미지 생성 중..."
        await _emit(job_id, state)

        async def gen_one(idx: int, prompt_data: dict) -> str:
            path = await generate_image(prompt_data["prompt"], job_id, idx)
            state.progress = 55 + int(35 * (idx + 1) / len(state.image_prompts))
            state.message = f"이미지 생성 중... ({idx + 1}/{len(state.image_prompts)})"
            await _emit(job_id, state)
            return path

        tasks = [gen_one(i, p) for i, p in enumerate(state.image_prompts)]
        state.image_paths = await asyncio.gather(*tasks)

        # Step 5: 결과물 조합
        state.status = JobStatus.COMPOSING
        state.progress = 95
        state.message = "결과물 조합 중..."
        await _emit(job_id, state)

        state.result = compose_result(
            state.paragraphs, state.scenes, state.image_paths, job_id
        )

        state.status = JobStatus.COMPLETED
        state.progress = 100
        state.message = "완료!"
        await _emit(job_id, state)

    except Exception as e:
        state.status = JobStatus.FAILED
        state.error = str(e)
        state.message = f"오류 발생: {e}"
        await _emit(job_id, state)
