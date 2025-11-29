export type Severity = 'low' | 'medium' | 'high' | 'none';

export interface FacialIssue {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  subtypes?: string[];
}

export interface SkincareAdvice {
  steps: string[];
  ingredients: string[];
  lifestyle: string[];
}

export interface MedicalBeautyInfo {
  id: string;
  name: string;
  description: string;
  suitability: string;
  risks: string;
  disclaimer: string;
}

export interface ProductRecommendation {
  id: string;
  brand_name: string;
  product_name: string;
  category: string;
  targeted_issues: string[];
  suitable_skin_types: string[];
  key_ingredients: { name: string; role: string }[];
  why_matched: string;
  image_url: string;
  purchase_url: string;
  price: {
    value: number;
    currency: string;
  };
  safety_notes?: string;
}

export interface AnalysisResult {
  issues: FacialIssue[];
  positiveFeatures?: string[]; // 优势亮点
  timestamp: string;
}

export interface Recommendation {
  issueId: string;
  skincare: SkincareAdvice;
  medicalBeauty: MedicalBeautyInfo[];
  products?: ProductRecommendation[]; // Added products
}
