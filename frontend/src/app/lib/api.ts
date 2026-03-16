import { CreateJobRequest, JobResult, SSEEvent } from "../types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createJob(req: CreateJobRequest): Promise<string> {
  const res = await fetch(`${API_BASE}/api/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error("Failed to create job");
  const data = await res.json();
  return data.job_id;
}

export async function createJobFromFile(
  file: File,
  maxIllustrations: number,
  style: string,
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("max_illustrations", String(maxIllustrations));
  formData.append("style", style);

  const res = await fetch(`${API_BASE}/api/jobs/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error("Failed to create job from file");
  const data = await res.json();
  return data.job_id;
}

export function subscribeToEvents(
  jobId: string,
  onEvent: (event: SSEEvent) => void,
  onError: (error: Error) => void,
): () => void {
  const eventSource = new EventSource(`${API_BASE}/api/jobs/${jobId}/events`);

  eventSource.onmessage = (e) => {
    try {
      const event: SSEEvent = JSON.parse(e.data);
      if (event.type === "keepalive") return;
      onEvent(event);
    } catch {
      // ignore parse errors
    }
  };

  eventSource.onerror = () => {
    onError(new Error("SSE connection error"));
    eventSource.close();
  };

  return () => eventSource.close();
}

export async function getResult(jobId: string): Promise<JobResult> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}/result`);
  if (!res.ok) throw new Error("Failed to get result");
  return res.json();
}

export async function regenerateImage(
  jobId: string,
  imageIndex: number,
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/api/jobs/${jobId}/regenerate/${imageIndex}`,
    { method: "POST" },
  );
  if (!res.ok) throw new Error("Failed to regenerate image");
}

export function getImageUrl(jobId: string, imageIndex: number): string {
  return `${API_BASE}/api/jobs/${jobId}/images/${imageIndex}`;
}

export function getDownloadUrl(jobId: string): string {
  return `${API_BASE}/api/jobs/${jobId}/download`;
}
