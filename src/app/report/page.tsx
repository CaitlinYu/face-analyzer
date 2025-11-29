'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnalysisResult, Recommendation, ProductRecommendation } from '@/types';
import styles from './page.module.css';

export default function ReportPage() {
    const [report, setReport] = useState<AnalysisResult | null>(null);
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [activeTab, setActiveTab] = useState<'overview' | 'analysis' | 'solutions'>('overview');
    const [displayedProducts, setDisplayedProducts] = useState<ProductRecommendation[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const storedReport = localStorage.getItem('analysisReport');
        if (storedReport) {
            const data = JSON.parse(storedReport);
            if (data.report) {
                setReport(data.report);
                setRecommendations(data.recommendations || []);
            }
        } else {
            router.push('/');
        }
    }, [router]);

    // Get all unique products
    const allProducts = Array.from(new Map(
        recommendations.flatMap(r => r.products || []).map(p => [p.id, p])
    ).values());

    // Initialize displayed products
    useEffect(() => {
        if (allProducts.length > 0 && displayedProducts.length === 0) {
            refreshProducts();
        }
    }, [allProducts]);

    const refreshProducts = () => {
        if (isRefreshing || allProducts.length === 0) return;

        setIsRefreshing(true);

        const shuffled = [...allProducts].sort(() => Math.random() - 0.5);
        const numToShow = Math.min(4, shuffled.length);

        setTimeout(() => {
            setDisplayedProducts(shuffled.slice(0, numToShow));
            setIsRefreshing(false);
        }, 500);
    };

    if (!report) {
        return (
            <main className={styles.main}>
                <div className={styles.loading}>正在生成分析报告...</div>
            </main>
        );
    }

    const getSeverityText = (severity: string) => {
        const map: Record<string, string> = {
            'low': '轻度',
            'medium': '中度',
            'high': '明显'
        };
        return map[severity] || severity;
    };

    return (
        <main className={styles.main}>
            <div className={styles.container}>
                <Link href="/upload" className={styles.backButton}>
                    ← 返回上传
                </Link>
                <h1 className={styles.title}>面部状态分析报告</h1>
                <div className={styles.date}>{new Date(report.timestamp).toLocaleDateString()}</div>

                {/* Tab Navigation */}
                <div className={styles.tabContainer}>
                    <button
                        className={`${styles.tabButton} ${activeTab === 'overview' ? styles.active : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        总览
                    </button>
                    <button
                        className={`${styles.tabButton} ${activeTab === 'analysis' ? styles.active : ''}`}
                        onClick={() => setActiveTab('analysis')}
                    >
                        详细分析
                    </button>
                    <button
                        className={`${styles.tabButton} ${activeTab === 'solutions' ? styles.active : ''}`}
                        onClick={() => setActiveTab('solutions')}
                    >
                        护肤方案
                    </button>
                </div>

                {/* Tab Content */}
                <div className={styles.tabContent}>
                    {activeTab === 'overview' && (
                        <div className={styles.summarySection}>
                            <h2 className={styles.summaryTitle}>您的面部状态概览</h2>

                            {/* 重点问题提示 */}
                            {(() => {
                                const criticalIssues = report.issues.filter(i => i.severity === 'high' || i.severity === 'medium');
                                const skinIssues = report.issues.filter(i =>
                                    i.id.includes('pore') || i.id.includes('acne') ||
                                    i.id.includes('pigment') || i.id.includes('texture') ||
                                    i.id.includes('dullness') || i.id.includes('tone')
                                );
                                const wrinkleIssues = report.issues.filter(i =>
                                    i.id.includes('fold') || i.id.includes('line') || i.id.includes('feet')
                                );

                                return (
                                    <div className={styles.summaryBox}>
                                        <p className={styles.summaryText}>
                                            基于AI分析，我们检测到您面部存在 <strong>{report.issues.length}</strong> 个关注点
                                            {criticalIssues.length > 0 && (
                                                <>，其中 <strong style={{ color: 'var(--accent-color)' }}>{criticalIssues.length}</strong> 项需要重点关注</>
                                            )}。
                                        </p>

                                        {criticalIssues.length > 0 && (
                                            <div className={styles.criticalAlert}>
                                                <strong>🔴 重点问题：</strong>
                                                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                                                    {criticalIssues.map(issue => (
                                                        <li key={issue.id}><strong>{issue.name}</strong> - {getSeverityText(issue.severity)}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {/* 优势亮点 */}
                                        {report.positiveFeatures && report.positiveFeatures.length > 0 && (
                                            <div className={styles.positiveAlert}>
                                                <strong>✨ 优势亮点：</strong>
                                                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                                                    {report.positiveFeatures.map((feature, idx) => (
                                                        <li key={idx}>{feature}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        <div className={styles.categoryAnalysis}>
                                            {skinIssues.length > 0 && (
                                                <p><strong>🔬 皮肤质地方面：</strong>检测到{skinIssues.length}项问题，建议重点关注清洁、保湿和修复。</p>
                                            )}
                                            {wrinkleIssues.length > 0 && (
                                                <p><strong>⏱️ 抗衰老方面：</strong>检测到{wrinkleIssues.length}项衰老迹象，建议加强抗氧化和紧致护理。</p>
                                            )}
                                            {report.issues.some(i => i.id.includes('dark_circle') || i.id.includes('eye_bag')) && (
                                                <p><strong>👁️ 眼部护理：</strong>眼周问题明显，建议使用专门的眼部护理产品。</p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}

                            <div className={styles.grid} style={{ marginTop: '2rem' }}>
                                {report.issues.map((issue) => (
                                    <div key={issue.id} className={styles.issueCard}>
                                        <div className={styles.issueHeader}>
                                            <h3 className={styles.issueName}>{issue.name}</h3>
                                            <span className={`${styles.severity} ${styles[issue.severity]}`}>
                                                {getSeverityText(issue.severity)}
                                            </span>
                                        </div>
                                        <p className={styles.issueDesc}>{issue.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'analysis' && (
                        <div className={styles.grid}>
                            {report.issues.map((issue) => (
                                <div key={issue.id} className={styles.issueCard}>
                                    <div className={styles.issueHeader}>
                                        <h3 className={styles.issueName}>{issue.name}</h3>
                                        <span className={`${styles.severity} ${styles[issue.severity]}`}>
                                            {getSeverityText(issue.severity)}
                                        </span>
                                    </div>
                                    <p className={styles.issueDesc}>{issue.description}</p>

                                    {(() => {
                                        const medBeautyItems = recommendations.find(r => r.issueId === issue.id)?.medicalBeauty || [];
                                        return medBeautyItems.length > 0 ? (
                                            <div className={styles.section} style={{ marginTop: '1rem' }}>
                                                <h4 className={styles.sectionTitle} style={{ fontSize: '0.9rem' }}>
                                                    建议改善方向
                                                </h4>
                                                <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                                    {medBeautyItems.map(m => (
                                                        <li key={m.id}>{m.name}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        ) : null;
                                    })()}
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'solutions' && (
                        <div>
                            {/* Skincare Routine */}
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>📅 每日护肤建议</h3>
                                <div className={styles.grid}>
                                    {recommendations.map(rec => (
                                        <div key={rec.issueId} className={styles.adviceCard}>
                                            <h4 className={styles.adviceTitle}>
                                                针对: {report.issues.find(i => i.id === rec.issueId)?.name}
                                            </h4>
                                            <ul className={styles.adviceList}>
                                                {rec.skincare.steps.map((step, i) => (
                                                    <li key={i}>{step}</li>
                                                ))}
                                            </ul>
                                            <div className={styles.ingredients}>
                                                <strong>推荐成分:</strong> {rec.skincare.ingredients.join(', ')}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Product Recommendations */}
                            {displayedProducts.length > 0 && (
                                <div className={styles.productSection}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
                                        <h3 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                                            ✨ 智能单品推荐
                                        </h3>
                                        <button
                                            onClick={refreshProducts}
                                            className={styles.refreshButton}
                                            disabled={isRefreshing}
                                        >
                                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                                <path d="M14 8C14 11.3137 11.3137 14 8 14C4.68629 14 2 11.3137 2 8C2 4.68629 4.68629 2 8 2C9.84 2 11.4637 2.87 12.5 4.2M12.5 2V4.2M12.5 4.2H10.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                            🔄 刷新推荐
                                        </button>
                                    </div>
                                    <div className={styles.productGrid}>
                                        {displayedProducts.map((prod: ProductRecommendation) => (
                                            <div key={prod.id} className={styles.productCard}>
                                                <div className={styles.productImageContainer}>
                                                    <img
                                                        src={prod.image_url}
                                                        alt={prod.product_name}
                                                        className={styles.productImage}
                                                        onError={(e) => {
                                                            const target = e.target as HTMLImageElement;
                                                            target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"%3E%3Crect fill="%23f3f4f6" width="200" height="200"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="14" fill="%23999"%3E产品图片%3C/text%3E%3C/svg%3E';
                                                        }}
                                                    />
                                                </div>
                                                <div className={styles.productContent}>
                                                    <div className={styles.brandName}>{prod.brand_name}</div>
                                                    <div className={styles.productName}>{prod.product_name}</div>

                                                    <div className={styles.ingredientTags}>
                                                        {prod.key_ingredients.map((ing, i) => (
                                                            <span key={i} className={styles.ingredientTag}>{ing.name}</span>
                                                        ))}
                                                    </div>

                                                    <div className={styles.matchReason}>
                                                        💡 {prod.why_matched}
                                                    </div>

                                                    <div className={styles.productFooter}>
                                                        <div className={styles.price}>
                                                            {prod.price.currency} {prod.price.value}
                                                        </div>
                                                        <a href={prod.purchase_url} target="_blank" rel="noopener noreferrer" className={styles.buyButton}>
                                                            前往购买
                                                        </a>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Medical Beauty Info */}
                            <div className={styles.section} style={{ marginTop: '3rem' }}>
                                <h3 className={styles.sectionTitle}>🏥 医美项目科普 (仅供参考)</h3>
                                <div className={styles.grid}>
                                    {Array.from(new Map(recommendations.flatMap(r => r.medicalBeauty).map(m => [m.id, m])).values()).map((item, idx) => (
                                        <div key={idx} className={styles.infoCard}>
                                            <div className={styles.infoTitle}>{item.name}</div>
                                            <div className={styles.infoDesc}>{item.description}</div>
                                            {item.suitability && (
                                                <div className={styles.infoMeta}>
                                                    <strong>适合:</strong> {item.suitability}
                                                </div>
                                            )}
                                            {item.risks && (
                                                <div className={styles.infoMeta}>
                                                    <strong>风险:</strong> {item.risks}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className={styles.disclaimer}>
                    <strong>免责声明：</strong> 本报告由AI生成，仅供参考，不构成医疗诊断或治疗建议。<br />
                    皮肤问题请咨询专业医生。医美项目存在风险，请务必前往正规医疗机构面诊。
                </div>
            </div>
        </main>
    );
}
