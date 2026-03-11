from pydantic import BaseModel


class CreateJobRequest(BaseModel):
    text: str
    max_illustrations: int = 3
    style: str = "anime style illustration"


class CreateJobResponse(BaseModel):
    job_id: str


class JobStatusResponse(BaseModel):
    job_id: str
    status: str
    progress: int
    message: str
