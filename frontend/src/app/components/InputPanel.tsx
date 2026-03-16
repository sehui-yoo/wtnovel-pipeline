"use client";

import { useCallback, useRef, useState } from "react";
import { CreateJobRequest, STYLE_OPTIONS } from "../types";

interface Props {
  onSubmit: (req: CreateJobRequest) => void;
  onSubmitFile: (file: File, maxIllustrations: number, style: string) => void;
  error: string | null;
}

export default function InputPanel({ onSubmit, onSubmitFile, error }: Props) {
  const [text, setText] = useState("");
  const [maxIllustrations, setMaxIllustrations] = useState(3);
  const [style, setStyle] = useState(STYLE_OPTIONS[0].value);
  const [epubFile, setEpubFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  const processFile = useCallback(async (file: File) => {
    const name = file.name.toLowerCase();
    if (name.endsWith(".epub")) {
      setEpubFile(file);
      setText("");
    } else if (name.endsWith(".txt")) {
      setEpubFile(null);
      const content = await file.text();
      setText(content);
    }
  }, []);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) setDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    dragCounter.current = 0;
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const clearEpub = () => {
    setEpubFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = () => {
    if (epubFile) {
      onSubmitFile(epubFile, maxIllustrations, style);
    } else {
      if (!text.trim()) return;
      onSubmit({ text: text.trim(), max_illustrations: maxIllustrations, style });
    }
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

      <div
        className="relative"
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {dragging && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-blue-500 bg-blue-50/80">
            <p className="text-sm font-medium text-blue-600">
              .txt 또는 .epub 파일을 놓으세요
            </p>
          </div>
        )}
        {epubFile ? (
          <div className="w-full h-64 p-4 border border-gray-300 rounded-lg flex flex-col items-center justify-center bg-gray-50">
            <svg className="w-12 h-12 text-blue-500 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <p className="text-sm font-medium text-gray-700">{epubFile.name}</p>
            <p className="text-xs text-gray-400 mt-1">
              {(epubFile.size / 1024).toFixed(1)} KB
            </p>
            <button
              className="mt-3 text-xs text-red-500 hover:text-red-700 underline"
              onClick={clearEpub}
            >
              파일 제거
            </button>
          </div>
        ) : (
          <textarea
            className="w-full h-64 p-4 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm leading-relaxed"
            placeholder="웹소설 텍스트를 붙여넣거나 파일을 드래그하세요..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          className="text-sm text-blue-600 hover:text-blue-800 underline"
          onClick={() => fileRef.current?.click()}
        >
          파일 업로드 (.txt, .epub)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.epub"
          className="hidden"
          onChange={handleFile}
        />
        {!epubFile && text && (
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
        disabled={!epubFile && !text.trim()}
        onClick={handleSubmit}
      >
        삽화 생성 시작
      </button>
    </div>
  );
}
