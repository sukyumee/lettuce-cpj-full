"use client";

import { useState, useCallback } from "react";
import { Leaf, Send, AlertCircle, RefreshCw, Sparkles } from "lucide-react";
import ImageUploader, { ImageData } from "@/components/ImageUploader";
import PipelineProgress, { PipelineStage } from "@/components/PipelineProgress";
import DiagnosisResult from "@/components/DiagnosisResult";
import { CPJPipelineResult } from "@/types/cpj";

interface DiagnosisResultItem {
  imageId: string;
  preview: string;
  result: CPJPipelineResult;
}

export default function Home() {
  const [images, setImages] = useState<ImageData[]>([]);
  const [question, setQuestion] = useState("");
  const [currentStage, setCurrentStage] = useState<PipelineStage>("idle");
  const [results, setResults] = useState<DiagnosisResultItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [timing, setTiming] = useState<{ stage1?: number; stage2?: number; stage3?: number }>({});

  const handleImagesChange = useCallback((newImages: ImageData[]) => {
    setImages(newImages);
    setResults([]);
    setError(null);
    setCurrentStage("idle");
    setTiming({});
  }, []);

  const handleDiagnose = async () => {
    if (images.length === 0) return;

    setError(null);
    setResults([]);
    setCurrentImageIndex(0);
    setTiming({});

    const newResults: DiagnosisResultItem[] = [];

    try {
      for (let i = 0; i < images.length; i++) {
        setCurrentImageIndex(i);
        const image = images[i];

        // Stage 1 시작
        setCurrentStage("stage1");
        setTiming({});

        let response;
        try {
          response = await fetch("/api/diagnose", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              image: image.base64,
              mediaType: image.mediaType,
              question: question || undefined,
            }),
          });
        } catch {
          throw new Error("서버 연결에 실패했습니다.");
        }

        let data;
        try {
          data = await response.json();
        } catch {
          throw new Error(`서버 응답 오류 (상태: ${response.status})`);
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || `이미지 ${i + 1} 진단 중 오류`);
        }

        // 타이밍 업데이트
        if (data.result?.processingTime) {
          setTiming(data.result.processingTime);
        }

        newResults.push({
          imageId: image.id,
          preview: image.preview,
          result: data.result,
        });

        setResults([...newResults]);
      }

      setCurrentStage("complete");
    } catch (err) {
      setCurrentStage("error");
      setError(err instanceof Error ? err.message : "알 수 없는 오류");
      console.error("Diagnosis error:", err);
    }
  };

  const handleReset = () => {
    setImages([]);
    setQuestion("");
    setCurrentStage("idle");
    setResults([]);
    setError(null);
    setCurrentImageIndex(0);
    setTiming({});
  };

  const isProcessing =
    currentStage !== "idle" &&
    currentStage !== "complete" &&
    currentStage !== "error";

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* 헤더 */}
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-lettuce-500 to-lettuce-600 rounded-full shadow-lg">
              <Leaf size={36} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-lettuce-800">
                CPJ 유러피안 양상추 진단
              </h1>
              <div className="flex items-center justify-center gap-2 mt-1">
                <Sparkles size={14} className="text-lettuce-500" />
                <span className="text-sm text-gray-600">
                  Caption-Prompted Judgment Framework
                </span>
              </div>
            </div>
          </div>
          <p className="text-gray-500 text-sm">
            3단계 AI 파이프라인: 캡션 생성 → 이중 VQA → LLM-as-a-Judge
          </p>
        </header>

        <div className="space-y-6">
          {/* 이미지 업로더 */}
          <section className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              1. 양상추 이미지 업로드 (최대 5장)
            </h2>
            <ImageUploader
              onImagesChange={handleImagesChange}
              disabled={isProcessing}
              maxImages={5}
            />
          </section>

          {/* 질문 입력 */}
          <section className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              2. 질문 입력 (선택사항)
            </h2>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="예: 이 양상추의 잎 끝이 갈색으로 변한 원인이 무엇인가요?"
              className="w-full h-24 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lettuce-500 focus:ring-2 focus:ring-lettuce-200 outline-none transition-all resize-none"
              disabled={isProcessing}
            />
          </section>

          {/* 진단 버튼 */}
          <div className="flex gap-4">
            <button
              onClick={handleDiagnose}
              disabled={images.length === 0 || isProcessing}
              className={`
                flex-1 flex items-center justify-center gap-2 py-4 rounded-xl font-semibold text-lg
                transition-all duration-300
                ${
                  images.length === 0 || isProcessing
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-gradient-to-r from-lettuce-500 to-lettuce-600 text-white hover:from-lettuce-600 hover:to-lettuce-700 shadow-lg hover:shadow-xl"
                }
              `}
            >
              {isProcessing ? (
                <>
                  <RefreshCw size={24} className="animate-spin" />
                  CPJ 파이프라인 실행 중... ({currentImageIndex + 1}/{images.length})
                </>
              ) : (
                <>
                  <Send size={24} />
                  {images.length > 0
                    ? `${images.length}장 CPJ 진단 시작`
                    : "진단 시작"}
                </>
              )}
            </button>
            {(results.length > 0 || error) && (
              <button
                onClick={handleReset}
                className="px-6 py-4 rounded-xl font-semibold text-lettuce-600 border-2 border-lettuce-500 hover:bg-lettuce-50 transition-all"
              >
                새로 시작
              </button>
            )}
          </div>

          {/* 파이프라인 진행 상황 */}
          {isProcessing && (
            <div>
              {images.length > 1 && (
                <p className="text-sm text-gray-600 mb-2 text-center">
                  이미지 {currentImageIndex + 1}/{images.length} 처리 중
                </p>
              )}
              <PipelineProgress currentStage={currentStage} timing={timing} />
            </div>
          )}

          {/* 에러 메시지 */}
          {error && (
            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6">
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="text-red-500 flex-shrink-0 mt-0.5"
                  size={24}
                />
                <div>
                  <h3 className="font-semibold text-red-800">오류 발생</h3>
                  <p className="text-red-600 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* 진단 결과 */}
          {results.length > 0 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-gray-800">
                CPJ 진단 결과 ({results.length}장)
              </h2>
              {results.map((item, index) => (
                <div
                  key={item.imageId}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-2xl shadow-lg p-6"
                >
                  <div className="flex items-start gap-4 mb-4">
                    <img
                      src={item.preview}
                      alt={`양상추 ${index + 1}`}
                      className="w-28 h-28 object-cover rounded-xl border-2 border-lettuce-200 shadow"
                    />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">
                        이미지 {index + 1}
                      </h3>
                      <div className="text-sm text-gray-500 mt-1 space-y-1">
                        <p>
                          총 처리 시간:{" "}
                          {(item.result.processingTime.total / 1000).toFixed(1)}초
                        </p>
                        <p className="text-xs">
                          Stage1: {(item.result.processingTime.stage1 / 1000).toFixed(1)}s |
                          Stage2: {(item.result.processingTime.stage2 / 1000).toFixed(1)}s |
                          Stage3: {(item.result.processingTime.stage3 / 1000).toFixed(1)}s
                        </p>
                      </div>
                    </div>
                  </div>
                  <DiagnosisResult result={item.result} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 푸터 */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p className="font-medium">
            CPJ (Caption-Prompted Judgment) Framework
          </p>
          <p className="mt-1">
            Stage 1: Caption + Quality Eval | Stage 2: Dual VQA | Stage 3:
            LLM-as-a-Judge
          </p>
          <p className="mt-2 text-xs">Powered by Claude API | Vercel Pro 60s</p>
        </footer>
      </div>
    </main>
  );
}
