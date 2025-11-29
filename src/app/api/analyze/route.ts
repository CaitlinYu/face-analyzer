import { NextRequest, NextResponse } from 'next/server';
import { GPT4FaceAnalyzer, GeminiFaceAnalyzer, MockFaceAnalyzer } from '@/services/analyzer';
import { RecommendationEngine } from '@/services/recommendation';
import { AnalysisResult } from '@/types';

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('image') as File;

        if (!file) {
            return NextResponse.json(
                { error: 'No file uploaded' },
                { status: 400 }
            );
        }

        // Step 4 - Select and call Face Analyzer based on configuration
        // Default to 'gpt4' as per user request, but allow 'gemini' if configured
        const analyzerType = process.env.ANALYZER_TYPE || 'gpt4';
        console.log(`Using primary analyzer: ${analyzerType}`);

        let analysisResult;
        let usedAnalyzer = analyzerType;

        try {
            // Try primary analyzer
            const analyzer = analyzerType === 'gemini'
                ? new GeminiFaceAnalyzer()
                : new GPT4FaceAnalyzer();

            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            analysisResult = await analyzer.analyze(buffer);
        } catch (error) {
            console.error(`Primary analyzer (${analyzerType}) failed:`, error);
            console.log('Falling back to Mock Analyzer...');

            // Fallback to Mock Analyzer
            const mockAnalyzer = new MockFaceAnalyzer();
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            // Mock analyzer returns array, we need to wrap it
            const mockIssues = await mockAnalyzer.analyze(buffer);
            analysisResult = {
                issues: mockIssues,
                positiveFeatures: generateMockPositiveFeatures()
            };
            usedAnalyzer = 'mock (fallback)';
        }

        // 处理分析结果
        let issues: any[];
        let positiveFeatures: string[] = [];

        if (Array.isArray(analysisResult)) {
            // 旧格式（仅数组）
            issues = analysisResult;
            positiveFeatures = generateMockPositiveFeatures();
        } else {
            // 新格式（对象）
            issues = (analysisResult as any).issues || [];
            positiveFeatures = (analysisResult as any).positiveFeatures || [];

            // 如果是错误对象（id='analysis_error'），也切换到 Mock
            if (issues.length === 1 && issues[0].id === 'analysis_error') {
                console.log('Analysis error detected, switching to Mock Analyzer...');
                const mockAnalyzer = new MockFaceAnalyzer();
                const arrayBuffer = await file.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                const mockIssues = await mockAnalyzer.analyze(buffer);
                issues = mockIssues;
                positiveFeatures = generateMockPositiveFeatures();
                usedAnalyzer = 'mock (fallback from error)';
            }
        }

        // Generate Recommendations
        const engine = new RecommendationEngine();
        const recommendations = engine.generateRecommendations(issues);

        const report: AnalysisResult = {
            issues,
            positiveFeatures: positiveFeatures.length > 0 ? positiveFeatures : undefined,
            timestamp: new Date().toISOString(),
        };

        return NextResponse.json({
            message: 'Analysis complete',
            filename: file.name,
            analyzer: usedAnalyzer,
            report,
            recommendations
        });
    } catch (error) {
        console.error('Error processing request:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

// 生成Mock分析器的优势亮点
function generateMockPositiveFeatures(): string[] {
    const allPositives = [
        "皮肤整体水润度良好，角质层健康",
        "面部轮廓线条清晰，结构匀称",
        "肤色相对均匀，无大面积色素沉着",
        "眼周肌肤弹性尚可，无明显松弛",
        "T区油脂分泌平衡，不油不干",
        "面部对称性良好，五官协调",
        "皮肤底子不错，基础条件较好"
    ];

    // 随机选择2-3个
    const shuffled = allPositives.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.floor(Math.random() * 2) + 2);
}
