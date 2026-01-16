"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  BarChart3,
  FileText,
  Stethoscope,
  Settings,
  Scale,
} from "lucide-react";
import { CPJPipelineResult } from "@/types/cpj";

interface DiagnosisResultProps {
  result: CPJPipelineResult;
}

export default function DiagnosisResult({ result }: DiagnosisResultProps) {
  const [showDetails, setShowDetails] = useState(false);

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}초`;
  };

  return (
    <div className="w-full space-y-4">
      {/* 최종 진단 결과 */}
      <div className="bg-white rounded-xl border-2 border-lettuce-300 overflow-hidden shadow-md">
        <div className="bg-gradient-to-r from-lettuce-500 to-lettuce-600 text-white px-6 py-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Scale size={24} />
            CPJ 최종 진단 결과
          </h2>
          <p className="text-lettuce-100 text-sm mt-1">
            3단계 파이프라인 분석 완료
          </p>
        </div>
        <div className="p-6">
          <div
            className="prose prose-sm max-w-none prose-headings:text-lettuce-800 prose-strong:text-lettuce-700"
            dangerouslySetInnerHTML={{
              __html: result.stage3.finalAnswer
                .replace(/##\s(.+)/g, '<h3 class="text-lg font-bold mt-4 mb-2 text-lettuce-800">$1</h3>')
                .replace(/###\s(.+)/g, '<h4 class="font-semibold mt-3 mb-1 text-gray-800">$1</h4>')
                .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
                .replace(/\n- /g, "<br/>• ")
                .replace(/\n\d\.\s/g, (match) => `<br/>${match.trim()} `)
                .replace(/\n/g, "<br/>"),
            }}
          />
        </div>
      </div>

      {/* 처리 정보 */}
      <div className="flex flex-wrap items-center justify-between bg-gray-50 rounded-lg px-4 py-3 gap-3">
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <Clock size={16} />
            총 {formatTime(result.processingTime.total)}
          </span>
          <span className="flex items-center gap-1">
            <BarChart3 size={16} />
            캡션 품질: {result.stage1.qualityScore}/10
          </span>
          <span className="flex items-center gap-1">
            <FileText size={16} />
            시도: {result.stage1.attempts}회
          </span>
          <span className="px-2 py-1 bg-lettuce-100 text-lettuce-700 rounded text-xs font-medium">
            {result.stage3.selectedAnswer === "diagnosis" && "진단 중심"}
            {result.stage3.selectedAnswer === "management" && "관리 중심"}
            {result.stage3.selectedAnswer === "combined" && "통합 분석"}
          </span>
        </div>
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="flex items-center gap-1 text-sm text-lettuce-600 hover:text-lettuce-700 font-medium"
        >
          파이프라인 상세
          {showDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* 상세 정보 */}
      {showDetails && (
        <div className="space-y-4">
          {/* Stage 1: 캡션 */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="bg-blue-50 px-4 py-3 border-b border-gray-200 flex items-center gap-2">
              <FileText size={18} className="text-blue-600" />
              <h3 className="font-semibold text-blue-800">
                Stage 1: 이미지 캡션
              </h3>
              <span className="ml-auto text-xs text-blue-600">
                {formatTime(result.processingTime.stage1)} | {result.stage1.attempts}회 시도 | 품질 {result.stage1.qualityScore}/10
              </span>
            </div>
            <div className="p-4 text-sm text-gray-700 whitespace-pre-wrap max-h-64 overflow-y-auto">
              {result.stage1.caption}
            </div>
            {result.stage1.qualityFeedback && (
              <div className="px-4 pb-4">
                <p className="text-xs text-gray-500">
                  품질 피드백: {result.stage1.qualityFeedback}
                </p>
              </div>
            )}
          </div>

          {/* Stage 2: VQA */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="bg-purple-50 px-4 py-3 border-b border-gray-200 flex items-center gap-2">
                <Stethoscope size={18} className="text-purple-600" />
                <h3 className="font-semibold text-purple-800">
                  Stage 2-A: 진단 중심
                </h3>
              </div>
              <div className="p-4 text-sm text-gray-700 whitespace-pre-wrap max-h-72 overflow-y-auto">
                {result.stage2.diagnosisAnswer}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="bg-orange-50 px-4 py-3 border-b border-gray-200 flex items-center gap-2">
                <Settings size={18} className="text-orange-600" />
                <h3 className="font-semibold text-orange-800">
                  Stage 2-B: 관리 중심
                </h3>
              </div>
              <div className="p-4 text-sm text-gray-700 whitespace-pre-wrap max-h-72 overflow-y-auto">
                {result.stage2.managementAnswer}
              </div>
            </div>
          </div>
          <div className="text-center text-xs text-gray-500">
            Stage 2 처리 시간: {formatTime(result.processingTime.stage2)} (병렬 처리)
          </div>

          {/* Stage 3: Judge */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="bg-green-50 px-4 py-3 border-b border-gray-200 flex items-center gap-2">
              <Scale size={18} className="text-green-600" />
              <h3 className="font-semibold text-green-800">
                Stage 3: LLM-as-a-Judge 평가
              </h3>
              <span className="ml-auto text-xs text-green-600">
                {formatTime(result.processingTime.stage3)} | 신뢰도 {result.stage3.confidence}/10
              </span>
            </div>
            <div className="p-4 text-sm text-gray-700">
              <p>
                <strong>선택:</strong>{" "}
                {result.stage3.selectedAnswer === "diagnosis" && "진단 중심 답변"}
                {result.stage3.selectedAnswer === "management" && "관리 중심 답변"}
                {result.stage3.selectedAnswer === "combined" && "통합 답변"}
              </p>
              <p className="mt-2">
                <strong>판단 근거:</strong> {result.stage3.reasoning}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
