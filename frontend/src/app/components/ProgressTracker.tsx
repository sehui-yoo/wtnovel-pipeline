"use client";

import { SceneSummary } from "../types";

interface Props {
  progress: number;
  message: string;
  status: string;
  scenes: SceneSummary[];
}

const STEPS = [
  { key: "parsing", label: "텍스트 분석" },
  { key: "analyzing", label: "삽화 위치 선정" },
  { key: "generating_prompts", label: "이미지 프롬프트 생성" },
  { key: "generating_images", label: "이미지 생성" },
  { key: "composing", label: "결과물 조합" },
];

function getStepState(
  stepKey: string,
  currentStatus: string,
): "done" | "active" | "pending" {
  const order = STEPS.map((s) => s.key);
  const currentIdx = order.indexOf(currentStatus);
  const stepIdx = order.indexOf(stepKey);
  if (stepIdx < currentIdx) return "done";
  if (stepIdx === currentIdx) return "active";
  return "pending";
}

export default function ProgressTracker({
  progress,
  message,
  status,
  scenes,
}: Props) {
  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-xl font-bold text-center mb-6">생성 진행 중...</h2>

      <div className="space-y-3 mb-8">
        {STEPS.map((step) => {
          const state = getStepState(step.key, status);
          return (
            <div key={step.key} className="flex items-center gap-3">
              <span className="text-lg w-6 text-center">
                {state === "done" && "✅"}
                {state === "active" && "🔄"}
                {state === "pending" && "⬜"}
              </span>
              <span
                className={`text-sm ${
                  state === "pending" ? "text-gray-400" : "text-gray-700"
                } ${state === "active" ? "font-medium" : ""}`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mb-4">
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-blue-600 h-3 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-sm text-gray-500 mt-2 text-center">{message}</p>
      </div>

      {scenes.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium text-blue-800 mb-2">
            선정된 장면:
          </p>
          <ul className="space-y-1">
            {scenes.map((scene, i) => (
              <li key={i} className="text-sm text-blue-700">
                {i + 1}. {scene.scene_summary}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
