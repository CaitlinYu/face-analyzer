import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI 面部美容分析',
  description: '专业面部状态分析与护肤建议',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
