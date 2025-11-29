'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import styles from './LanguageToggle.module.css';

export default function LanguageToggle() {
    const { language, setLanguage } = useLanguage();

    return (
        <div className={styles.languageToggle}>
            <button
                className={`${styles.langButton} ${language === 'en' ? styles.active : ''}`}
                onClick={() => setLanguage('en')}
            >
                EN
            </button>
            <button
                className={`${styles.langButton} ${language === 'zh' ? styles.active : ''}`}
                onClick={() => setLanguage('zh')}
            >
                中文
            </button>
        </div>
    );
}
