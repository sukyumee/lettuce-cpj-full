/**
 * CPJ (Caption-Prompted Judgment) Framework 타입 정의
 *
 * 3단계 파이프라인:
 * - Stage 1: Caption Generation + Quality Evaluation
 * - Stage 2: Dual VQA (Diagnosis + Management)
 * - Stage 3: LLM-as-a-Judge
 */

// ========== Stage 1: Caption ==========
export interface CaptionResult {
  caption: string;
  qualityScore: number;
  qualityFeedback: string;
  attempts: number;
}

export interface CaptionRequest {
  image: string;
  mediaType?: string;
}

// ========== Stage 2: VQA ==========
export interface VQAResult {
  diagnosisAnswer: string;
  managementAnswer: string;
}

export interface VQARequest {
  caption: string;
  question?: string;
}

// ========== Stage 3: Judge ==========
export interface JudgeResult {
  selectedAnswer: "diagnosis" | "management" | "combined";
  finalAnswer: string;
  reasoning: string;
  confidence: number;
}

export interface JudgeRequest {
  caption: string;
  diagnosisAnswer: string;
  managementAnswer: string;
  question?: string;
}

// ========== 전체 파이프라인 ==========
export interface CPJPipelineResult {
  stage1: CaptionResult;
  stage2: VQAResult;
  stage3: JudgeResult;
  processingTime: {
    stage1: number;
    stage2: number;
    stage3: number;
    total: number;
  };
}

export interface DiagnoseRequest {
  image: string;
  mediaType?: string;
  question?: string;
}

export interface DiagnoseResponse {
  success: boolean;
  result?: CPJPipelineResult;
  error?: string;
}

// ========== 유러피안 양상추 관련 ==========
export interface LettuceCondition {
  name: string;
  nameKo: string;
  severity: "low" | "medium" | "high" | "critical";
  category: "physiological" | "disease" | "pest" | "nutrient";
  description: string;
}

export const LETTUCE_CONDITIONS: LettuceCondition[] = [
  // 생리장해
  { name: "Tip Burn", nameKo: "팁번", severity: "medium", category: "physiological", description: "칼슘 결핍, 고온, 저습도로 인한 잎 끝 갈변" },
  { name: "Bolting", nameKo: "볼팅/추대", severity: "high", category: "physiological", description: "고온/장일 스트레스로 인한 조기 개화" },
  { name: "Etiolation", nameKo: "도장", severity: "medium", category: "physiological", description: "광량 부족으로 인한 웃자람" },

  // 영양 결핍
  { name: "Nitrogen Deficiency", nameKo: "질소 결핍", severity: "medium", category: "nutrient", description: "전체적인 황화, 생육 저하" },
  { name: "Calcium Deficiency", nameKo: "칼슘 결핍", severity: "high", category: "nutrient", description: "신엽 기형, 팁번" },
  { name: "Iron Deficiency", nameKo: "철 결핍", severity: "medium", category: "nutrient", description: "신엽 엽맥간 황화" },
  { name: "Magnesium Deficiency", nameKo: "마그네슘 결핍", severity: "low", category: "nutrient", description: "구엽 엽맥간 황화" },

  // 병해
  { name: "Sclerotinia", nameKo: "균핵병", severity: "critical", category: "disease", description: "흰색 균사, 물러짐, 균핵 형성" },
  { name: "Gray Mold", nameKo: "잿빛곰팡이병", severity: "high", category: "disease", description: "회색 곰팡이, 갈변, 물러짐" },
  { name: "Downy Mildew", nameKo: "노균병", severity: "high", category: "disease", description: "잎 뒷면 흰색 포자, 앞면 황화" },
  { name: "Bacterial Soft Rot", nameKo: "세균성 연부병", severity: "critical", category: "disease", description: "물러짐, 악취, 빠른 확산" },

  // 충해
  { name: "Aphids", nameKo: "진딧물", severity: "medium", category: "pest", description: "생장점/잎 뒷면 집중, 그을음병 유발" },
  { name: "Thrips", nameKo: "총채벌레", severity: "medium", category: "pest", description: "은색 반점, 잎 변형" },
];
