import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import { LanguageProvider } from "../contexts/LanguageContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "TechMate",
    template: "%s | TechMate",
  },
  description: "Mua bán thiết bị công nghệ đã qua sử dụng uy tín tại Việt Nam.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <LanguageProvider>
          <AuthGuard>
            <Navbar />
            {children}
          </AuthGuard>
          <Toaster richColors position="top-right" />
        </LanguageProvider>
      </body>
    </html>
  );
}