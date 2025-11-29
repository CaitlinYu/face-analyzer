import Link from 'next/link';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h1 className={styles.title}>AI 面部美容分析</h1>
        <p className={styles.description}>
          上传照片，获取基于 AI 的面部状态分析与科学护肤建议。
        </p>

        <div className={styles.disclaimer}>
          <p className={styles.disclaimerTitle}>⚠️ 免责声明</p>
          <p className={styles.disclaimerText}>
            本应用仅提供基于图像与算法的美容与护肤信息，不构成医疗诊断或治疗建议。
            如有严重或持续性不适，请咨询专业医生或正规医疗机构。
          </p>
        </div>

        <div className={styles.buttonWrapper}>
          <Link href="/upload" className="btn-primary">
            开始分析
          </Link>
        </div>
      </div>
    </main>
  );
}
