import type { Metadata } from "next";
import { Tajawal } from "next/font/google";
import "./globals.css";

// خط تجوال (Tajawal) من نظام تصميم مشروع السباحة
const tajawal = Tajawal({
  variable: "--font-sans",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "اسألني — مسابقة المركبات",
  description: "لعبة مسابقات جماعية بين فريقين عن عالم المركبات: 15 فئة و75 سؤالًا.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${tajawal.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
