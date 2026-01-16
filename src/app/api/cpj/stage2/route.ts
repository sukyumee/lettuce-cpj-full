import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import {
  STAGE2_DIAGNOSIS_SYSTEM,
  STAGE2_DIAGNOSIS_USER,
  STAGE2_MANAGEMENT_SYSTEM,
  STAGE2_MANAGEMENT_USER,
} from "@/lib/prompts";
import { VQAResult } from "@/types/cpj";

/**
 * Stage 2: Dual VQA (Visual Question Answering)
 * - 진단 중심 답변 생성
 * - 관리 중심 답변 생성
 * - 두 답변을 병렬로 처리
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { caption, question } = await request.json();

    if (!caption) {
      return NextResponse.json(
        { success: false, error: "캡션이 필요합니다." },
        { status: 400 }
      );
    }

    console.log("[Stage 2] Starting Dual VQA...");

    // 이중 VQA: 진단 중심과 관리 중심 답변을 병렬로 생성
    const [diagnosisAnswer, managementAnswer] = await Promise.all([
      callClaude(
        STAGE2_DIAGNOSIS_SYSTEM,
        STAGE2_DIAGNOSIS_USER(caption, question)
      ),
      callClaude(
        STAGE2_MANAGEMENT_SYSTEM,
        STAGE2_MANAGEMENT_USER(caption, question)
      ),
    ]);

    console.log("[Stage 2] Dual VQA completed");

    const result: VQAResult = {
      diagnosisAnswer,
      managementAnswer,
    };

    return NextResponse.json({
      success: true,
      result,
      processingTime: Date.now() - startTime,
    });
  } catch (error) {
    console.error("[Stage 2] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Stage 2 처리 중 오류",
      },
      { status: 500 }
    );
  }
}
