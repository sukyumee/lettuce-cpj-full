import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { STAGE3_JUDGE_SYSTEM, STAGE3_JUDGE_USER } from "@/lib/prompts";
import { JudgeResult } from "@/types/cpj";

/**
 * Stage 3: LLM-as-a-Judge
 * - 두 VQA 답변을 평가
 * - 최적의 답변 선택 또는 통합
 * - 최종 답변 생성
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { caption, diagnosisAnswer, managementAnswer, question } =
      await request.json();

    if (!caption || !diagnosisAnswer || !managementAnswer) {
      return NextResponse.json(
        { success: false, error: "캡션과 두 가지 답변이 모두 필요합니다." },
        { status: 400 }
      );
    }

    console.log("[Stage 3] Starting LLM-as-a-Judge...");

    // LLM-as-a-Judge로 최종 답변 선택/통합
    const judgeResponse = await callClaude(
      STAGE3_JUDGE_SYSTEM,
      STAGE3_JUDGE_USER(caption, diagnosisAnswer, managementAnswer, question)
    );

    console.log("[Stage 3] Judge evaluation completed");

    let result: JudgeResult;

    try {
      // JSON 파싱
      const jsonMatch = judgeResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        result = {
          selectedAnswer: parsed.selection || "combined",
          finalAnswer: parsed.finalAnswer || judgeResponse,
          reasoning: parsed.reasoning || "",
          confidence: parsed.confidence || 7,
        };
      } else {
        // JSON이 아닌 경우 전체 응답 사용
        result = {
          selectedAnswer: "combined",
          finalAnswer: judgeResponse,
          reasoning: "자동 통합",
          confidence: 7,
        };
      }
    } catch {
      // 파싱 실패 시 전체 응답 사용
      result = {
        selectedAnswer: "combined",
        finalAnswer: judgeResponse,
        reasoning: "자동 통합",
        confidence: 7,
      };
    }

    return NextResponse.json({
      success: true,
      result,
      processingTime: Date.now() - startTime,
    });
  } catch (error) {
    console.error("[Stage 3] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Stage 3 처리 중 오류",
      },
      { status: 500 }
    );
  }
}
