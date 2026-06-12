import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "JomCuti 🇲🇾 — Malaysia Entertainment Price Comparator",
  description:
    "Compare entertainment ticket prices across Klook, Ticket2u, TicketMaster and Eventbrite for Malaysia's top cities.",
  keywords: ["Malaysia", "entertainment", "tickets", "Klook", "Ticket2u", "price comparison"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-50">{children}</body>
    </html>
  );
}
