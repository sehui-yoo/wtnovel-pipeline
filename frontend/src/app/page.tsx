"use client";

import InputPanel from "./components/InputPanel";
import ProgressTracker from "./components/ProgressTracker";
import ResultViewer from "./components/ResultViewer";
import { usePipeline } from "./hooks/usePipeline";

export default function Home() {
  const pipeline = usePipeline();

  return (
    <div className="min-h-screen py-12 px-4">
      {pipeline.phase === "input" && (
        <InputPanel onSubmit={pipeline.start} onSubmitFile={pipeline.startFromFile} error={pipeline.error} />
      )}
      {pipeline.phase === "progress" && (
        <ProgressTracker
          progress={pipeline.progress}
          message={pipeline.message}
          status={pipeline.status}
          scenes={pipeline.scenes}
        />
      )}
      {pipeline.phase === "result" && pipeline.result && (
        <ResultViewer result={pipeline.result} onReset={pipeline.reset} />
      )}
    </div>
  );
}
