import asyncio
import json
import os

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, StreamingResponse

import config
from api.schemas import CreateJobRequest, CreateJobResponse
from pipeline.orchestrator import (
    JobStatus,
    create_job,
    job_events,
    jobs,
    run_pipeline,
)
from pipeline.composer import compose_html
from pipeline.prompt_gen import generate_image_prompt
from pipeline.image_gen import generate_image
from pipeline.reader import extract_text_from_epub

router = APIRouter()


@router.post("/jobs", response_model=CreateJobResponse)
async def create_pipeline_job(req: CreateJobRequest, bg: BackgroundTasks):
    job_id = create_job()
    bg.add_task(run_pipeline, job_id, req.text, req.max_illustrations, req.style)
    return CreateJobResponse(job_id=job_id)


@router.post("/jobs/upload", response_model=CreateJobResponse)
async def create_pipeline_job_from_file(
    bg: BackgroundTasks,
    file: UploadFile = File(...),
    max_illustrations: int = Form(3),
    style: str = Form("anime style illustration"),
):
    """EPUB 또는 TXT 파일을 업로드하여 파이프라인 작업 생성."""
    file_bytes = await file.read()
    filename = (file.filename or "").lower()

    if filename.endswith(".epub"):
        text = extract_text_from_epub(file_bytes)
    elif filename.endswith(".txt"):
        text = file_bytes.decode("utf-8")
    else:
        raise HTTPException(400, "지원하지 않는 파일 형식입니다. .epub 또는 .txt 파일만 가능합니다.")

    if not text.strip():
        raise HTTPException(400, "파일에서 텍스트를 추출할 수 없습니다.")

    job_id = create_job()
    bg.add_task(run_pipeline, job_id, text, max_illustrations, style)
    return CreateJobResponse(job_id=job_id)


@router.get("/jobs/{job_id}/events")
async def job_events_stream(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")

    async def event_generator():
        queue = job_events[job_id]
        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=60)
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                if event.get("status") in (JobStatus.COMPLETED.value, JobStatus.FAILED.value):
                    break
            except asyncio.TimeoutError:
                yield f"data: {json.dumps({'type': 'keepalive'})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


@router.get("/jobs/{job_id}/result")
async def get_job_result(job_id: str):
    state = jobs.get(job_id)
    if not state:
        raise HTTPException(404, "Job not found")
    if state.status != JobStatus.COMPLETED:
        raise HTTPException(400, f"Job not completed yet: {state.status.value}")
    return {
        "job_id": job_id,
        "paragraphs": state.result,
        "illustration_count": len(state.image_paths),
    }


@router.get("/jobs/{job_id}/images/{idx}")
async def get_image(job_id: str, idx: int):
    file_path = os.path.join(config.STORAGE_DIR, job_id, f"{idx}.png")
    if not os.path.exists(file_path):
        raise HTTPException(404, "Image not found")
    return FileResponse(file_path, media_type="image/png")


@router.post("/jobs/{job_id}/regenerate/{idx}")
async def regenerate_image(job_id: str, idx: int):
    state = jobs.get(job_id)
    if not state:
        raise HTTPException(404, "Job not found")
    if state.status != JobStatus.COMPLETED:
        raise HTTPException(400, "Job not completed yet")
    if idx >= len(state.scenes):
        raise HTTPException(400, "Invalid image index")

    scene = state.scenes[idx]
    prompt_data = await generate_image_prompt(scene, state.paragraphs)
    new_path = await generate_image(prompt_data["prompt"], job_id, idx)
    state.image_paths[idx] = new_path
    state.image_prompts[idx] = prompt_data

    return {"message": "Regenerated", "image_url": f"/api/jobs/{job_id}/images/{idx}"}


@router.get("/jobs/{job_id}/download")
async def download_html(job_id: str):
    state = jobs.get(job_id)
    if not state:
        raise HTTPException(404, "Job not found")
    if state.status != JobStatus.COMPLETED:
        raise HTTPException(400, "Job not completed yet")

    html = compose_html(state.paragraphs, state.scenes, job_id)
    return HTMLResponse(content=html, headers={
        "Content-Disposition": f"attachment; filename=novel_{job_id}.html"
    })
