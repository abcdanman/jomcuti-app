import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "JomCuti 🇲🇾 — Malaysian Activities & Deals",
  description:
    "Discover Malaysian events and activities, compare listed ticket prices, and browse food and beverage promotions.",
  keywords: ["Malaysia", "events", "activities", "tickets", "food deals", "price comparison"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-50">{children}</body>
    </html>
  );
}
