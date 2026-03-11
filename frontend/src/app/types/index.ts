export interface CreateJobRequest {
  text: string;
  max_illustrations: number;
  style: string;
}

export interface SSEEvent {
  status: string;
  progress: number;
  message: string;
  scenes?: SceneSummary[];
  illustration_count?: number;
  error?: string;
  type?: string; // keepalive
}

export interface SceneSummary {
  scene_summary: string;
  insert_after: number;
}

export interface ResultParagraph {
  type: "text" | "illustration";
  content?: string;
  image_url?: string;
  scene_summary?: string;
  image_index?: number;
}

export interface JobResult {
  job_id: string;
  paragraphs: ResultParagraph[];
  illustration_count: number;
}

export type AppPhase = "input" | "progress" | "result";

export const STYLE_OPTIONS: { label: string; value: string }[] = [
  { label: "애니메이션", value: "anime style illustration, vibrant colors" },
  { label: "수채화", value: "watercolor painting, soft dreamy atmosphere" },
  { label: "판타지", value: "epic fantasy illustration, detailed and dramatic" },
  { label: "로맨스", value: "soft romantic illustration, pastel tones, gentle lighting" },
  { label: "다크 판타지", value: "dark fantasy illustration, moody atmospheric" },
];
