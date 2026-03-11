"use client";

import { useState } from "react";
import { getImageUrl, regenerateImage } from "../lib/api";

interface Props {
  jobId: string;
  imageIndex: number;
  sceneSummary: string;
}

export default function IllustrationCard({
  jobId,
  imageIndex,
  sceneSummary,
}: Props) {
  const [regenerating, setRegenerating] = useState(false);
  const [version, setVersion] = useState(0);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await regenerateImage(jobId, imageIndex);
      setVersion((v) => v + 1);
    } catch {
      // ignore
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="my-8 flex flex-col items-center">
      <img
        src={`${getImageUrl(jobId, imageIndex)}?v=${version}`}
        alt={sceneSummary}
        className="max-w-full rounded-lg shadow-lg"
      />
      <p className="text-sm text-gray-500 mt-2 italic">{sceneSummary}</p>
      <button
        className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline disabled:text-gray-400"
        onClick={handleRegenerate}
        disabled={regenerating}
      >
        {regenerating ? "재생성 중..." : "다시 생성"}
      </button>
    </div>
  );
}
