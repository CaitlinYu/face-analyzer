'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

export default function UploadPage() {
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const router = useRouter();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setPreviewUrl(URL.createObjectURL(selectedFile));
        }
    };

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', aspectRatio: 3 / 4 }
            });
            streamRef.current = stream;
            setIsCameraOpen(true);
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            }, 100);
        } catch (err) {
            console.error("Error accessing camera:", err);
            alert("无法访问摄像头，请检查权限或使用相册上传。");
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setIsCameraOpen(false);
    };

    const capturePhoto = () => {
        if (videoRef.current) {
            const canvas = document.createElement('canvas');
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(videoRef.current, 0, 0);
                canvas.toBlob((blob) => {
                    if (blob) {
                        const capturedFile = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
                        setFile(capturedFile);
                        setPreviewUrl(URL.createObjectURL(capturedFile));
                        stopCamera();
                    }
                }, 'image/jpeg', 0.95);
            }
        }
    };

    const handleRemove = () => {
        setFile(null);
        setPreviewUrl(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('image', file);

            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Analysis failed');
            }

            const data = await response.json();
            localStorage.setItem('analysisReport', JSON.stringify(data));
            router.push('/report');
        } catch (error) {
            console.error(error);
            alert('分析失败，请重试');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className={styles.main}>
            {isCameraOpen && (
                <div className={styles.cameraOverlay}>
                    <div className={styles.videoContainer}>
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className={styles.video}
                        />
                    </div>
                    <div className={styles.cameraControls}>
                        <button onClick={stopCamera} className={styles.closeButton}>
                            取消
                        </button>
                        <button onClick={capturePhoto} className={styles.captureButton}>
                            📸 拍摄
                        </button>
                    </div>
                </div>
            )}

            <div className={styles.card}>
                <Link href="/" className={styles.backButton}>
                    ← 返回首页
                </Link>
                <h1 className={styles.title}>上传照片</h1>

                <form onSubmit={handleSubmit} className={styles.form}>
                    {!previewUrl ? (
                        <div className={styles.actionButtons}>
                            <div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="gallery-upload"
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="gallery-upload" className={styles.actionButton}>
                                    <span className={styles.actionIcon}>🖼️</span>
                                    <span className={styles.actionText}>相册上传</span>
                                </label>
                            </div>

                            <div onClick={startCamera} className={styles.actionButton}>
                                <span className={styles.actionIcon}>📸</span>
                                <span className={styles.actionText}>拍照分析</span>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.previewContainer}>
                            <img src={previewUrl} alt="Preview" className={styles.previewImage} />
                            <button
                                type="button"
                                onClick={handleRemove}
                                className={styles.removeButton}
                                title="移除照片"
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    {!previewUrl && (
                        <div className={styles.hint} style={{ textAlign: 'center' }}>
                            请确保光线充足，正对镜头，无遮挡
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={!file || loading}
                        className={styles.submitButton}
                    >
                        {loading ? '分析中...' : '开始分析'}
                    </button>
                </form>

                <div className={styles.privacyNote}>
                    照片仅用于实时分析，不会永久保存在服务器。
                </div>
            </div>
        </main>
    );
}
