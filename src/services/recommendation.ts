import { FacialIssue, Recommendation, MedicalBeautyInfo, SkincareAdvice, ProductRecommendation } from '@/types';
import knowledgeBase from '@/config/knowledge_base.json';

// Type definition for the knowledge base structure
interface KnowledgeBase {
    issues: Record<string, any>;
    medical_beauty_treatments: Record<string, any>;
    products: ProductRecommendation[];
}

const kb = knowledgeBase as KnowledgeBase;

export class RecommendationEngine {
    generateRecommendations(issues: FacialIssue[]): Recommendation[] {
        return issues.map((issue) => {
            const issueConfig = kb.issues[issue.id];
            if (!issueConfig) {
                return this.createFallbackRecommendation(issue);
            }

            // Logic to merge advice from multiple subtypes
            // For simplicity in demo, we take the primary subtype or the first one
            const primarySubtype = issue.subtypes?.[0] || 'default';
            const subtypeConfig = issueConfig.subtypes[primarySubtype];

            if (!subtypeConfig) {
                return this.createFallbackRecommendation(issue);
            }

            // Map Medical Beauty Treatments with PRIORITIZATION
            const allMedicalBeauty: (MedicalBeautyInfo & { priority: number })[] = (subtypeConfig.medical_beauty_refs || []).map(
                (refId: string) => {
                    const treatment = kb.medical_beauty_treatments[refId];
                    // Priority based on severity and treatment type
                    let priority = 0;
                    if (issue.severity === 'high') priority += 3;
                    else if (issue.severity === 'medium') priority += 2;
                    else priority += 1;

                    // Boost priority for minimally invasive treatments
                    if (refId.includes('filler') || refId.includes('botox')) priority += 1;

                    return {
                        id: refId,
                        priority,
                        ...treatment,
                    };
                }
            );

            // Sort by priority and limit to top 2-3 treatments
            const maxTreatments = issue.severity === 'high' ? 3 : 2;
            const medicalBeauty: MedicalBeautyInfo[] = allMedicalBeauty
                .sort((a, b) => b.priority - a.priority)
                .slice(0, maxTreatments)
                .map(({ priority, ...treatment }) => treatment);

            // Map Skincare Advice
            const skincare: SkincareAdvice = {
                steps: subtypeConfig.skincare.steps,
                ingredients: subtypeConfig.skincare.ingredients,
                lifestyle: subtypeConfig.skincare.lifestyle,
            };

            // Map Products with RANDOMIZATION
            // Filter products that target this issue
            const matchingProducts = kb.products.filter(p =>
                p.targeted_issues.includes(issue.id)
            );

            // Randomly select 2-4 products (not all of them)
            const numProducts = Math.min(
                matchingProducts.length,
                Math.floor(Math.random() * 3) + 2 // 2-4 products
            );

            const recommendedProducts = matchingProducts
                .sort(() => Math.random() - 0.5) // Shuffle
                .slice(0, numProducts);

            return {
                issueId: issue.id,
                skincare,
                medicalBeauty,
                products: recommendedProducts
            };
        });
    }

    private createFallbackRecommendation(issue: FacialIssue): Recommendation {
        return {
            issueId: issue.id,
            skincare: { steps: [], ingredients: [], lifestyle: [] },
            medicalBeauty: [],
            products: []
        };
    }
}
