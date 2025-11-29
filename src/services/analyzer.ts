import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { FacialIssue } from '@/types';

export interface FaceAnalyzer {
    analyze(imageBuffer: Buffer): Promise<FacialIssue[] | { issues: FacialIssue[], positiveFeatures: string[] }>;
}

// Google Gemini Vision 分析器（推荐）
export class GeminiFaceAnalyzer implements FaceAnalyzer {
    private genAI: GoogleGenerativeAI;

    constructor() {
        const apiKey = process.env.GEMINI_API_KEY || '';
        this.genAI = new GoogleGenerativeAI(apiKey);
    }

    async analyze(imageBuffer: Buffer): Promise<{ issues: FacialIssue[], positiveFeatures: string[] }> {
        try {
            // Use gemini-1.5-pro - simpler model name
            const model = this.genAI.getGenerativeModel({
                model: "gemini-1.5-pro"
            });

            const prompt = `You are a professional dermatologist providing medical and cosmetic skin analysis for healthcare purposes.

Analyze this facial photo for skin health and aesthetic concerns. Identify both areas that need improvement and positive aspects.

**Categories to check:**
- Eye area: dark_circles, tear_trough_eye_bags
- Wrinkles: nasolabial_folds, marionette_lines, crows_feet, forehead_lines  
- Contour: jawline_definition, midface_volume, submental_fullness
- Texture: enlarged_pores, skin_texture, acne_marks
- Pigmentation: pigmentation, uneven_skin_tone, dullness
- Other: facial_symmetry

Return ONLY a JSON object (no code blocks or extra text):
{
  "issues": [
    {
      "id": "issue_id",
      "name": "中文名称",
      "description": "专业详细描述（50-80字）",
      "severity": "low/medium/high",
      "subtypes": ["default"]
    }
  ],
  "positiveFeatures": [
    "皮肤整体水润度佳",
    "面部轮廓清晰"
  ]
}

Requirements:
- issues: 3-6 real observed problems
- positiveFeatures: 2-4 good aspects  
- Sort issues by severity
- Be specific and professional
- Direct JSON output only`;

            const imagePart = {
                inlineData: {
                    data: imageBuffer.toString('base64'),
                    mimeType: 'image/jpeg'
                }
            };

            const result = await model.generateContent([prompt, imagePart]);
            const response = await result.response;
            const text = response.text();

            console.log('Gemini Raw Response:', text);

            // 提取 JSON
            let jsonString = text;
            const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (codeBlockMatch) {
                jsonString = codeBlockMatch[1].trim();
            } else {
                const objectMatch = text.match(/\{[\s\S]*\}/);
                if (objectMatch) {
                    jsonString = objectMatch[0];
                }
            }

            const parsedData = JSON.parse(jsonString);

            // 验证数据
            const validatedIssues = (parsedData.issues || []).filter((issue: any) =>
                issue.id && issue.name && issue.description && issue.severity
            ).map((issue: any) => ({
                ...issue,
                subtypes: issue.subtypes || ['default']
            }));

            return {
                issues: validatedIssues,
                positiveFeatures: parsedData.positiveFeatures || []
            };

        } catch (error) {
            console.error('Gemini Vision Analysis Error:', error);
            return {
                issues: [{
                    id: 'analysis_error',
                    name: '分析失败',
                    description: 'Gemini Vision API调用失败：' + (error as Error).message,
                    severity: 'low',
                    subtypes: ['default']
                }],
                positiveFeatures: []
            };
        }
    }
}

// GPT-4 Vision 分析器（备选）
export class GPT4FaceAnalyzer implements FaceAnalyzer {
    private openai: OpenAI;

    constructor() {
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY,
        });
    }

    async analyze(imageBuffer: Buffer): Promise<{ issues: FacialIssue[], positiveFeatures: string[] }> {
        try {
            const base64Image = imageBuffer.toString('base64');

            // 修改提示词：强调美容咨询，非医疗诊断，以通过OpenAI审核
            const prompt = `You are a professional Beauty and Skincare Advisor. 
            
**TASK:** Provide a cosmetic analysis of the facial skin in the image to recommend skincare products.
**IMPORTANT:** 
- This is for **COSMETIC PURPOSES ONLY**. 
- **DO NOT** provide medical diagnoses or medical advice.
- **DO NOT** identify the person. Focus ONLY on skin attributes.
- If the image is not clear or not a face, return an empty analysis.

Analyze the following cosmetic attributes:

**1. Eye Area (Cosmetic):**
- Dark circles (pigmentation/shadows)
- Eye bags (puffiness)

**2. Aging Signs (Cosmetic):**
- Nasolabial folds (smile lines)
- Marionette lines
- Crows feet (fine lines)
- Forehead lines

**3. Contours:**
- Jawline definition
- Facial volume
- Double chin

**4. Skin Texture:**
- Pores visibility
- Skin roughness
- Acne marks/blemishes (cosmetic view)

**5. Tone & Color:**
- Pigmentation/Spots
- Uneven skin tone
- Dullness/Radiance

**6. Symmetry:**
- General facial balance

**OUTPUT FORMAT:**
Return a pure JSON object (no markdown, no code blocks):
{
  "issues": [
    {
      "id": "issue_id_from_list_above",
      "name": "Chinese Name",
      "description": "Professional cosmetic description (50-80 words). Focus on appearance.",
      "severity": "low/medium/high",
      "subtypes": ["default"]
    }
  ],
  "positiveFeatures": [
    "List 2-4 good skin attributes (e.g., 'Good hydration', 'Even tone')"
  ]
}

**REQUIREMENTS:**
- Identify 3-6 cosmetic concerns.
- Sort by severity.
- JSON ONLY.`;

            const response = await this.openai.chat.completions.create({
                model: "gpt-4o",
                messages: [
                    {
                        role: "system",
                        content: "You are a helpful beauty advisor. You analyze skin for cosmetic product recommendations. You do not provide medical advice."
                    },
                    {
                        role: "user",
                        content: [
                            { type: "text", text: prompt },
                            {
                                type: "image_url",
                                image_url: {
                                    url: `data:image/jpeg;base64,${base64Image}`,
                                    detail: "high"
                                }
                            }
                        ]
                    }
                ],
                max_tokens: 2000,
                temperature: 0.3,
            });

            const content = response.choices[0].message.content;
            if (!content) {
                throw new Error('No response from GPT-4');
            }

            console.log('GPT-4 Raw Response:', content);

            // 尝试多种方式提取 JSON
            let jsonString = content;

            const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (codeBlockMatch) {
                jsonString = codeBlockMatch[1].trim();
            } else {
                const objectMatch = content.match(/\{[\s\S]*\}/);
                const arrayMatch = content.match(/\[[\s\S]*\]/);
                if (objectMatch) {
                    jsonString = objectMatch[0];
                } else if (arrayMatch) {
                    jsonString = arrayMatch[0];
                }
            }

            const parsedData = JSON.parse(jsonString);

            // 处理两种格式
            let issues: FacialIssue[];
            if (Array.isArray(parsedData)) {
                issues = parsedData;
            } else if (parsedData.issues && Array.isArray(parsedData.issues)) {
                issues = parsedData.issues;
            } else {
                throw new Error('GPT-4 response has invalid structure');
            }

            const validatedIssues = issues.filter(issue =>
                issue.id && issue.name && issue.description && issue.severity
            ).map(issue => ({
                ...issue,
                subtypes: issue.subtypes || ['default']
            }));

            return {
                issues: validatedIssues,
                positiveFeatures: parsedData.positiveFeatures || []
            };

        } catch (error) {
            console.error('GPT-4 Vision Analysis Error:', error);
            throw error; // Throw error to trigger fallback in the route handler
        }
    }
}

// Mock 分析器（开发测试用）
export class MockFaceAnalyzer implements FaceAnalyzer {
    async analyze(imageBuffer: Buffer): Promise<FacialIssue[]> {
        await new Promise((resolve) => setTimeout(resolve, 1500));

        const possibleIssues = [
            { id: 'dark_circles', name: '黑眼圈', subtypes: ['pigmented', 'structural'], probability: 0.65, severityRange: ['low', 'medium', 'high'] as const, category: 'eye' },
            { id: 'tear_trough_eye_bags', name: '泪沟与眼袋', subtypes: ['default'], probability: 0.45, severityRange: ['low', 'medium', 'high'] as const, category: 'eye' },
            { id: 'nasolabial_folds', name: '法令纹', subtypes: ['default'], probability: 0.55, severityRange: ['low', 'medium', 'high'] as const, category: 'wrinkle' },
            { id: 'marionette_lines', name: '木偶纹', subtypes: ['default'], probability: 0.35, severityRange: ['low', 'medium'] as const, category: 'wrinkle' },
            { id: 'crows_feet', name: '鱼尾纹', subtypes: ['default'], probability: 0.40, severityRange: ['low', 'medium'] as const, category: 'wrinkle' },
            { id: 'forehead_lines', name: '抬头纹', subtypes: ['default'], probability: 0.38, severityRange: ['low', 'medium', 'high'] as const, category: 'wrinkle' },
            { id: 'jawline_definition', name: '下颌线清晰度', subtypes: ['default'], probability: 0.42, severityRange: ['low', 'medium'] as const, category: 'contour' },
            { id: 'midface_volume', name: '面颊饱满度', subtypes: ['default'], probability: 0.45, severityRange: ['low', 'medium'] as const, category: 'contour' },
            { id: 'submental_fullness', name: '双下巴', subtypes: ['default'], probability: 0.28, severityRange: ['low', 'medium'] as const, category: 'contour' },
            { id: 'enlarged_pores', name: '毛孔粗大', subtypes: ['default'], probability: 0.60, severityRange: ['low', 'medium', 'high'] as const, category: 'texture' },
            { id: 'skin_texture', name: '肤质粗糙', subtypes: ['default'], probability: 0.50, severityRange: ['low', 'medium'] as const, category: 'texture' },
            { id: 'acne_marks', name: '痘印/痘疤', subtypes: ['default'], probability: 0.45, severityRange: ['low', 'medium', 'high'] as const, category: 'texture' },
            { id: 'pigmentation', name: '色素沉着/斑点', subtypes: ['default'], probability: 0.55, severityRange: ['low', 'medium', 'high'] as const, category: 'pigment' },
            { id: 'uneven_skin_tone', name: '肤色不均', subtypes: ['default'], probability: 0.52, severityRange: ['low', 'medium'] as const, category: 'pigment' },
            { id: 'dullness', name: '肤色暗沉', subtypes: ['default'], probability: 0.48, severityRange: ['low', 'medium'] as const, category: 'pigment' },
            { id: 'facial_symmetry', name: '面部对称性', subtypes: ['default'], probability: 0.25, severityRange: ['low'] as const, category: 'other' }
        ];

        const numIssues = Math.floor(Math.random() * 4) + 3;
        const categories: Record<string, typeof possibleIssues> = {};
        possibleIssues.forEach(issue => {
            if (!categories[issue.category]) categories[issue.category] = [];
            categories[issue.category].push(issue);
        });

        const selectedIssues: typeof possibleIssues = [];
        Object.keys(categories).forEach(cat => {
            const categoryIssues = categories[cat].filter(i => Math.random() < i.probability);
            if (categoryIssues.length > 0) {
                selectedIssues.push(categoryIssues[Math.floor(Math.random() * categoryIssues.length)]);
            }
        });

        const shuffled = selectedIssues
            .concat(possibleIssues.filter(i => !selectedIssues.includes(i) && Math.random() < i.probability))
            .sort(() => Math.random() - 0.5)
            .slice(0, numIssues);

        const detectedIssues: FacialIssue[] = shuffled.map(issue => ({
            id: issue.id,
            name: issue.name,
            description: `检测到${issue.name}问题，建议关注护理。`,
            severity: issue.severityRange[Math.floor(Math.random() * issue.severityRange.length)],
            subtypes: issue.subtypes.slice(0, Math.floor(Math.random() * issue.subtypes.length) + 1)
        }));

        return detectedIssues.sort((a, b) => {
            const severityOrder: Record<string, number> = { 'high': 0, 'medium': 1, 'low': 2 };
            return severityOrder[a.severity] - severityOrder[b.severity];
        });
    }
}
