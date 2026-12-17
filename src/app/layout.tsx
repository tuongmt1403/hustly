import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Be_Vietnam_Pro, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { PlatformProvider } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["vietnamese", "latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "hustly.space — Tìm cuộc thi, ghép đồng đội, làm sản phẩm thật",
  description:
    "hustly.space giúp học sinh, sinh viên Việt Nam tìm cuộc thi, ghép đồng đội bù kỹ năng và thi đấu thực chiến.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${bricolageGrotesque.variable}`}
    >
      <body className="min-h-screen bg-white text-[#0B0F1C] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#3350C8] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Chuyển đến nội dung chính
        </a>
        <PlatformProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
          </div>
        </PlatformProvider>
      </body>
    </html>
  );
}
