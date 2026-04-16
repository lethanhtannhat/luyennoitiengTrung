import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastContainer } from "@/components/ui/Toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "中文聊天 - Luyện giao tiếp tiếng Trung",
  description: "Luyện giao tiếp tiếng Trung với AI như đang nói chuyện với người Trung Quốc thật",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${inter.className} bg-gray-950 text-white antialiased`}>
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
