import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  return NextResponse.json({
    status: "ok",
    version: "1.0.0",
    framework: "CPJ (Caption-Prompted Judgment)",
    pipeline: {
      stage1: "Caption Generation + Quality Evaluation",
      stage2: "Dual VQA (Diagnosis + Management)",
      stage3: "LLM-as-a-Judge",
    },
    apiKeyConfigured: !!apiKey,
    apiKeyPrefix: apiKey ? apiKey.substring(0, 12) + "..." : null,
    maxDuration: "60s (Vercel Pro)",
    timestamp: new Date().toISOString(),
  });
}
