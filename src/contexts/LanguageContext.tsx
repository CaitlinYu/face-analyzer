'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en' | 'zh';

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const translations = {
    en: {
        // Home page
        'home.title': 'AI Facial Analysis',
        'home.subtitle': 'Professional facial aging detection and personalized skincare recommendations',
        'home.cta': 'Start Analysis',

        // Upload page
        'upload.title': 'Upload Your Photo',
        'upload.gallery': 'Upload from Gallery',
        'upload.camera': 'Take Photo',
        'upload.analyze': 'Start Analysis',
        'upload.analyzing': 'Analyzing...',
        'upload.hint': 'Ensure good lighting, face camera directly, no obstructions',
        'upload.remove': 'Remove photo',
        'upload.privacy': 'Photos are only used for real-time analysis and will not be permanently saved on the server.',
        'upload.cameraError': 'Cannot access camera. Please check permissions or upload from gallery.',
        'upload.analyzeError': 'Analysis failed, please try again',
        'upload.camera.cancel': 'Cancel',
        'upload.camera.capture': '📸 Capture',

        // Report page
        'report.title': 'Facial Analysis Report',
        'report.back': '← Back to Upload',
        'home.back': '← Back to Home',
        'report.tab.overview': 'Overview',
        'report.tab.analysis': 'Analysis',
        'report.tab.solutions': 'Solutions',
        'report.loading': 'Generating analysis report...',

        // Overview
        'overview.title': 'Your Facial Status Overview',
        'overview.summary': 'Based on AI analysis, we detected <strong>{count}</strong> main concerns. Overall status is good, but some areas (such as eye area, nasolabial folds) show mild to moderate aging signs. We recommend focusing on antioxidant and firming care.',
        'severity.low': 'Mild',
        'severity.medium': 'Moderate',
        'severity.high': 'Significant',

        // Analysis
        'analysis.recommendations': 'Suggested Improvement Directions',

        // Solutions
        'solutions.skincare.title': '📅 Daily Skincare Recommendations',
        'solutions.skincare.for': 'For:',
        'solutions.skincare.ingredients': 'Recommended Ingredients:',
        'solutions.products.title': '✨ Smart Product Recommendations',
        'solutions.products.refresh': '🔄 Refresh Products',
        'solutions.medical.title': '🏥 Medical Aesthetics Reference',
        'solutions.medical.subtitle': '(For Reference Only)',
        'solutions.medical.suitable': 'Suitable for:',
        'solutions.medical.risks': 'Risks:',

        // Product card
        'product.price': 'Price',
        'product.buy': 'Buy Now',

        // Disclaimer
        'disclaimer.title': 'Disclaimer:',
        'disclaimer.text': 'This report is AI-generated and for reference only. It does not constitute medical diagnosis or treatment advice. Please consult a professional doctor for skin issues. Medical aesthetic procedures carry risks, please visit certified medical institutions for consultation.',
    },
    zh: {
        // Home page
        'home.title': 'AI 面部分析',
        'home.subtitle': '专业面部衰老检测与个性化护肤建议',
        'home.cta': '开始分析',

        // Upload page
        'upload.title': '上传您的照片',
        'upload.gallery': '相册上传',
        'upload.camera': '拍照分析',
        'upload.analyze': '开始分析',
        'upload.analyzing': '分析中...',
        'upload.hint': '请确保光线充足，正对镜头，无遮挡',
        'upload.remove': '移除照片',
        'upload.privacy': '照片仅用于实时分析，不会永久保存在服务器。',
        'upload.cameraError': '无法访问摄像头，请检查权限或使用相册上传。',
        'upload.analyzeError': '分析失败，请重试',
        'upload.camera.cancel': '取消',
        'upload.camera.capture': '📸 拍摄',

        // Report page
        'report.title': '面部状态分析报告',
        'report.back': '← 返回上传',
        'home.back': '← 返回首页',
        'report.tab.overview': '总览',
        'report.tab.analysis': '详细分析',
        'report.tab.solutions': '护肤方案',
        'report.loading': '正在生成分析报告...',

        // Overview
        'overview.title': '您的面部状态概览',
        'overview.summary': '基于AI分析，我们检测到您面部存在 <strong>{count}</strong> 个主要关注点。整体状态良好，但部分区域（如眼周、法令纹）呈现轻度至中度的衰老迹象。建议重点关注抗氧化与紧致护理。',
        'severity.low': '轻度',
        'severity.medium': '中度',
        'severity.high': '明显',

        // Analysis
        'analysis.recommendations': '建议改善方向',

        // Solutions
        'solutions.skincare.title': '📅 每日护肤建议',
        'solutions.skincare.for': '针对:',
        'solutions.skincare.ingredients': '推荐成分:',
        'solutions.products.title': '✨ 智能单品推荐',
        'solutions.products.refresh': '🔄 刷新推荐',
        'solutions.medical.title': '🏥 医美项目科普',
        'solutions.medical.subtitle': '(仅供参考)',
        'solutions.medical.suitable': '适合:',
        'solutions.medical.risks': '风险:',

        // Product card
        'product.price': '价格',
        'product.buy': '前往购买',

        // Disclaimer
        'disclaimer.title': '免责声明：',
        'disclaimer.text': '本报告由AI生成，仅供参考，不构成医疗诊断或治疗建议。皮肤问题请咨询专业医生。医美项目存在风险，请务必前往正规医疗机构面诊。',
    }
};

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguageState] = useState<Language>('zh'); // 默认中文

    useEffect(() => {
        const saved = localStorage.getItem('language') as Language;
        if (saved && (saved === 'en' || saved === 'zh')) {
            setLanguageState(saved);
        }
    }, []);

    const setLanguage = (lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem('language', lang);
    };

    const t = (key: string): string => {
        const keys = key.split('.');
        let value: any = translations[language];

        for (const k of keys) {
            value = value?.[k];
        }

        return value || key;
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within LanguageProvider');
    }
    return context;
}
