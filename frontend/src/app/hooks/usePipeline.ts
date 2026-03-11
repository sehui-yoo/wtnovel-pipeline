"use client";

import { useCallback, useRef, useState } from "react";
import {
  AppPhase,
  CreateJobRequest,
  JobResult,
  SceneSummary,
  SSEEvent,
} from "../types";
import { createJob, getResult, subscribeToEvents } from "../lib/api";

interface PipelineState {
  phase: AppPhase;
  jobId: string | null;
  status: string;
  progress: number;
  message: string;
  scenes: SceneSummary[];
  result: JobResult | null;
  error: string | null;
}

export function usePipeline() {
  const [state, setState] = useState<PipelineState>({
    phase: "input",
    jobId: null,
    status: "",
    progress: 0,
    message: "",
    scenes: [],
    result: null,
    error: null,
  });
  const unsubRef = useRef<(() => void) | null>(null);

  const start = useCallback(async (req: CreateJobRequest) => {
    setState((s) => ({
      ...s,
      phase: "progress",
      error: null,
      progress: 0,
      message: "작업 생성 중...",
      scenes: [],
      result: null,
    }));

    try {
      const jobId = await createJob(req);
      setState((s) => ({ ...s, jobId }));

      const unsub = subscribeToEvents(
        jobId,
        async (event: SSEEvent) => {
          setState((s) => ({
            ...s,
            status: event.status,
            progress: event.progress,
            message: event.message,
            scenes: event.scenes ?? s.scenes,
            error: event.error ?? null,
          }));

          if (event.status === "completed") {
            const result = await getResult(jobId);
            setState((s) => ({ ...s, phase: "result", result }));
            unsub();
          } else if (event.status === "failed") {
            setState((s) => ({
              ...s,
              phase: "input",
              error: event.error ?? "알 수 없는 오류가 발생했습니다.",
            }));
            unsub();
          }
        },
        (err) => {
          setState((s) => ({
            ...s,
            phase: "input",
            error: err.message,
          }));
        },
      );
      unsubRef.current = unsub;
    } catch (err) {
      setState((s) => ({
        ...s,
        phase: "input",
        error: err instanceof Error ? err.message : "작업 생성 실패",
      }));
    }
  }, []);

  const reset = useCallback(() => {
    unsubRef.current?.();
    setState({
      phase: "input",
      jobId: null,
      status: "",
      progress: 0,
      message: "",
      scenes: [],
      result: null,
      error: null,
    });
  }, []);

  return { ...state, start, reset };
}
