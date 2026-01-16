import { NextRequest, NextResponse } from "next/server";
import { callClaudeWithImage, callClaude } from "@/lib/claude";
import {
  STAGE1_CAPTION_SYSTEM,
  STAGE1_CAPTION_USER,
  STAGE1_QUALITY_SYSTEM,
  STAGE1_QUALITY_USER,
} from "@/lib/prompts";
import { CaptionResult } from "@/types/cpj";

const MAX_ATTEMPTS = 3;
const MIN_QUALITY_SCORE = 8;

/**
 * Stage 1: Caption Generation + Quality Evaluation
 * - 이미지에서 캡션 생성
 * - 품질 평가 (8점 미만 시 재생성, 최대 3회)
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { image, mediaType = "image/jpeg" } = await request.json();

    if (!image) {
      return NextResponse.json(
        { success: false, error: "이미지가 필요합니다." },
        { status: 400 }
      );
    }

    let attempts = 0;
    let caption = "";
    let qualityScore = 0;
    let qualityFeedback = "";

    // 품질 점수가 8점 이상이 될 때까지 재생성 (최대 3회)
    while (attempts < MAX_ATTEMPTS && qualityScore < MIN_QUALITY_SCORE) {
      attempts++;
      console.log(`[Stage 1] Caption attempt ${attempts}/${MAX_ATTEMPTS}`);

      // 1. 캡션 생성
      caption = await callClaudeWithImage(
        STAGE1_CAPTION_SYSTEM,
        STAGE1_CAPTION_USER,
        image,
        mediaType
      );

      // 2. 품질 평가
      const qualityResponse = await callClaude(
        STAGE1_QUALITY_SYSTEM,
        STAGE1_QUALITY_USER(caption)
      );

      // JSON 파싱
      try {
        const jsonMatch = qualityResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          qualityScore = parsed.score || 0;
          qualityFeedback = parsed.feedback || "";
          console.log(`[Stage 1] Quality score: ${qualityScore}/10`);
        }
      } catch {
        // 파싱 실패 시 기본 점수
        qualityScore = 7;
        qualityFeedback = "품질 평가 파싱 실패";
      }

      // 8점 이상이면 종료
      if (qualityScore >= MIN_QUALITY_SCORE) {
        console.log(`[Stage 1] Quality threshold met at attempt ${attempts}`);
        break;
      }
    }

    const result: CaptionResult = {
      caption,
      qualityScore,
      qualityFeedback,
      attempts,
    };

    return NextResponse.json({
      success: true,
      result,
      processingTime: Date.now() - startTime,
    });
  } catch (error) {
    console.error("[Stage 1] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Stage 1 처리 중 오류",
      },
      { status: 500 }
    );
  }
}
