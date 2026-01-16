"use client";

import { CheckCircle, Circle, Loader2, AlertCircle } from "lucide-react";

export type PipelineStage = "idle" | "stage1" | "stage2" | "stage3" | "complete" | "error";

interface PipelineProgressProps {
  currentStage: PipelineStage;
  timing?: {
    stage1?: number;
    stage2?: number;
    stage3?: number;
  };
}

const stages = [
  {
    id: "stage1",
    label: "Stage 1",
    title: "캡션 생성",
    description: "이미지 분석 + 품질 평가",
  },
  {
    id: "stage2",
    label: "Stage 2",
    title: "이중 VQA",
    description: "진단 + 관리 분석",
  },
  {
    id: "stage3",
    label: "Stage 3",
    title: "Judge",
    description: "최종 답변 생성",
  },
];

export default function PipelineProgress({
  currentStage,
  timing,
}: PipelineProgressProps) {
  const getStageStatus = (stageId: string) => {
    const stageOrder = ["idle", "stage1", "stage2", "stage3", "complete"];
    const currentIndex = stageOrder.indexOf(currentStage);
    const stageIndex = stageOrder.indexOf(stageId);

    if (currentStage === "error") return "error";
    if (stageIndex < currentIndex || currentStage === "complete") return "complete";
    if (stageIndex === currentIndex) return "active";
    return "pending";
  };

  const formatTime = (ms?: number) => {
    if (!ms) return "";
    return `${(ms / 1000).toFixed(1)}s`;
  };

  if (currentStage === "idle") return null;

  return (
    <div className="w-full py-6 px-4 bg-white rounded-xl shadow-sm">
      <div className="flex items-center justify-between">
        {stages.map((stage, index) => {
          const status = getStageStatus(stage.id);
          const time = timing?.[stage.id as keyof typeof timing];

          return (
            <div key={stage.id} className="flex items-center flex-1">
              {/* Stage Circle & Info */}
              <div className="flex flex-col items-center">
                <div
                  className={`
                    w-14 h-14 rounded-full flex items-center justify-center
                    transition-all duration-300 shadow-sm
                    ${status === "complete" ? "bg-lettuce-500 text-white" : ""}
                    ${status === "active" ? "bg-lettuce-100 border-3 border-lettuce-500 animate-pulse-stage" : ""}
                    ${status === "pending" ? "bg-gray-100 border-2 border-gray-300" : ""}
                    ${status === "error" ? "bg-red-100 border-2 border-red-500" : ""}
                  `}
                >
                  {status === "complete" && <CheckCircle size={28} />}
                  {status === "active" && (
                    <Loader2 size={28} className="text-lettuce-600 animate-spin" />
                  )}
                  {status === "pending" && (
                    <Circle size={28} className="text-gray-400" />
                  )}
                  {status === "error" && (
                    <AlertCircle size={28} className="text-red-500" />
                  )}
                </div>

                <div className="mt-3 text-center">
                  <p
                    className={`
                      text-xs font-bold uppercase tracking-wide
                      ${status === "complete" ? "text-lettuce-600" : ""}
                      ${status === "active" ? "text-lettuce-600" : ""}
                      ${status === "pending" ? "text-gray-400" : ""}
                      ${status === "error" ? "text-red-500" : ""}
                    `}
                  >
                    {stage.label}
                  </p>
                  <p
                    className={`
                      text-sm font-semibold mt-1
                      ${status === "active" ? "text-lettuce-700" : "text-gray-700"}
                    `}
                  >
                    {stage.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {stage.description}
                  </p>
                  {time && status === "complete" && (
                    <p className="text-xs text-lettuce-600 mt-1 font-medium">
                      {formatTime(time)}
                    </p>
                  )}
                </div>
              </div>

              {/* Connector Line */}
              {index < stages.length - 1 && (
                <div
                  className={`
                    flex-1 h-1 mx-3 rounded transition-all duration-500
                    ${getStageStatus(stages[index + 1].id) !== "pending" ? "bg-lettuce-500" : "bg-gray-200"}
                  `}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
