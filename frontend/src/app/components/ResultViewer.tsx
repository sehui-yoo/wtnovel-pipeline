"use client";

import { JobResult } from "../types";
import { getDownloadUrl } from "../lib/api";
import IllustrationCard from "./IllustrationCard";

interface Props {
  result: JobResult;
  onReset: () => void;
}

export default function ResultViewer({ result, onReset }: Props) {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">결과물</h2>
        <div className="flex gap-3">
          <a
            href={getDownloadUrl(result.job_id)}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            HTML 다운로드
          </a>
          <button
            className="px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            onClick={onReset}
          >
            새로 만들기
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6 leading-relaxed">
        {result.paragraphs.map((item, i) => {
          if (item.type === "text") {
            return (
              <div key={i}>
                {item.content?.split("\n").map((line, j) => (
                  <p key={j} className="my-3 text-gray-800">
                    {line}
                  </p>
                ))}
              </div>
            );
          }
          if (item.type === "illustration" && item.image_index !== undefined) {
            return (
              <IllustrationCard
                key={i}
                jobId={result.job_id}
                imageIndex={item.image_index}
                sceneSummary={item.scene_summary ?? ""}
              />
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
