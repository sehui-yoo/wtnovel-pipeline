"use client";

import { useRef, useState } from "react";
import { CreateJobRequest, STYLE_OPTIONS } from "../types";

interface Props {
  onSubmit: (req: CreateJobRequest) => void;
  error: string | null;
}

export default function InputPanel({ onSubmit, error }: Props) {
  const [text, setText] = useState("");
  const [maxIllustrations, setMaxIllustrations] = useState(3);
  const [style, setStyle] = useState(STYLE_OPTIONS[0].value);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    setText(content);
  };

  const handleSubmit = () => {
    if (!text.trim()) return;
    onSubmit({ text: text.trim(), max_illustrations: maxIllustrations, style });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-center mb-2">
        웹소설 삽화 생성기
      </h1>
      <p className="text-center text-gray-500 mb-8">
        AI가 소설을 읽고 적절한 위치에 삽화를 자동으로 생성합니다
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <textarea
        className="w-full h-64 p-4 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm leading-relaxed"
        placeholder="웹소설 텍스트를 붙여넣으세요..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <div className="mt-3 flex items-center gap-2">
        <button
          className="text-sm text-blue-600 hover:text-blue-800 underline"
          onClick={() => fileRef.current?.click()}
        >
          파일 업로드 (.txt)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt"
          className="hidden"
          onChange={handleFile}
        />
        {text && (
          <span className="text-xs text-gray-400 ml-auto">
            {text.length.toLocaleString()}자
          </span>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            삽화 개수
          </label>
          <div className="flex gap-2">
            {[2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  maxIllustrations === n
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                onClick={() => setMaxIllustrations(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            이미지 스타일
          </label>
          <select
            className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
          >
            {STYLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        className="mt-8 w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
        disabled={!text.trim()}
        onClick={handleSubmit}
      >
        삽화 생성 시작
      </button>
    </div>
  );
}
