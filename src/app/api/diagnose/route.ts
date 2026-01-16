import { NextRequest, NextResponse } from "next/server";
import { callClaudeWithImage, callClaude } from "@/lib/claude";
import {
  STAGE1_CAPTION_SYSTEM,
  STAGE1_CAPTION_USER,
  STAGE1_QUALITY_SYSTEM,
  STAGE1_QUALITY_USER,
  STAGE2_DIAGNOSIS_SYSTEM,
  STAGE2_DIAGNOSIS_USER,
  STAGE2_MANAGEMENT_SYSTEM,
  STAGE2_MANAGEMENT_USER,
  STAGE3_JUDGE_SYSTEM,
  STAGE3_JUDGE_USER,
} from "@/lib/prompts";
import {
  CPJPipelineResult,
  CaptionResult,
  VQAResult,
  JudgeResult,
} from "@/types/cpj";

const MAX_CAPTION_ATTEMPTS = 3;
const MIN_QUALITY_SCORE = 8;

/**
 * CPJ Full Pipeline: 3단계 통합 진단 API
 *
 * Stage 1: Caption Generation + Quality Evaluation
 * Stage 2: Dual VQA (Diagnosis + Management)
 * Stage 3: LLM-as-a-Judge
 */
export async function POST(request: NextRequest) {
  const totalStartTime = Date.now();
  const timing = { stage1: 0, stage2: 0, stage3: 0, total: 0 };

  try {
    const { image, question, mediaType = "image/jpeg" } = await request.json();

    if (!image) {
      return NextResponse.json(
        { success: false, error: "이미지가 필요합니다." },
        { status: 400 }
      );
    }

    console.log("========== CPJ Pipeline Start ==========");

    // ========================================
    // STAGE 1: Caption Generation + Quality Evaluation
    // ========================================
    const stage1Start = Date.now();
    console.log("[Stage 1] Starting Caption Generation...");

    let captionAttempts = 0;
    let caption = "";
    let qualityScore = 0;
    let qualityFeedback = "";

    while (
      captionAttempts < MAX_CAPTION_ATTEMPTS &&
      qualityScore < MIN_QUALITY_SCORE
    ) {
      captionAttempts++;
      console.log(`[Stage 1] Attempt ${captionAttempts}/${MAX_CAPTION_ATTEMPTS}`);

      // 캡션 생성
      caption = await callClaudeWithImage(
        STAGE1_CAPTION_SYSTEM,
        STAGE1_CAPTION_USER,
        image,
        mediaType
      );

      // 품질 평가
      const qualityResponse = await callClaude(
        STAGE1_QUALITY_SYSTEM,
        STAGE1_QUALITY_USER(caption)
      );

      try {
        const jsonMatch = qualityResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          qualityScore = parsed.score || 0;
          qualityFeedback = parsed.feedback || "";
        }
      } catch {
        qualityScore = 7;
        qualityFeedback = "품질 평가 파싱 실패";
      }

      console.log(`[Stage 1] Quality Score: ${qualityScore}/10`);
    }

    const stage1Result: CaptionResult = {
      caption,
      qualityScore,
      qualityFeedback,
      attempts: captionAttempts,
    };
    timing.stage1 = Date.now() - stage1Start;
    console.log(`[Stage 1] Completed in ${timing.stage1}ms`);

    // ========================================
    // STAGE 2: Dual VQA
    // ========================================
    const stage2Start = Date.now();
    console.log("[Stage 2] Starting Dual VQA...");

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

    const stage2Result: VQAResult = {
      diagnosisAnswer,
      managementAnswer,
    };
    timing.stage2 = Date.now() - stage2Start;
    console.log(`[Stage 2] Completed in ${timing.stage2}ms`);

    // ========================================
    // STAGE 3: LLM-as-a-Judge
    // ========================================
    const stage3Start = Date.now();
    console.log("[Stage 3] Starting LLM-as-a-Judge...");

    const judgeResponse = await callClaude(
      STAGE3_JUDGE_SYSTEM,
      STAGE3_JUDGE_USER(caption, diagnosisAnswer, managementAnswer, question)
    );

    let stage3Result: JudgeResult;

    try {
      const jsonMatch = judgeResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        stage3Result = {
          selectedAnswer: parsed.selection || "combined",
          finalAnswer: parsed.finalAnswer || judgeResponse,
          reasoning: parsed.reasoning || "",
          confidence: parsed.confidence || 7,
        };
      } else {
        stage3Result = {
          selectedAnswer: "combined",
          finalAnswer: judgeResponse,
          reasoning: "자동 통합",
          confidence: 7,
        };
      }
    } catch {
      stage3Result = {
        selectedAnswer: "combined",
        finalAnswer: judgeResponse,
        reasoning: "자동 통합",
        confidence: 7,
      };
    }

    timing.stage3 = Date.now() - stage3Start;
    timing.total = Date.now() - totalStartTime;
    console.log(`[Stage 3] Completed in ${timing.stage3}ms`);
    console.log(`========== CPJ Pipeline Complete: ${timing.total}ms ==========`);

    // ========================================
    // 최종 결과 반환
    // ========================================
    const result: CPJPipelineResult = {
      stage1: stage1Result,
      stage2: stage2Result,
      stage3: stage3Result,
      processingTime: timing,
    };

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("[CPJ Pipeline] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "CPJ 파이프라인 처리 중 오류가 발생했습니다.",
        processingTime: {
          ...timing,
          total: Date.now() - totalStartTime,
        },
      },
      { status: 500 }
    );
  }
}
