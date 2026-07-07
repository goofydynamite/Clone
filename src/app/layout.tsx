import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant-garamond",
  subsets: ["latin"],
  weight: ["500"],
  style: ["italic", "normal"],
});

export const metadata: Metadata = {
  title: "Agenciy – Modern Template for Creative Agencies",
  description:
    "Agenciy – Framer template offers a modern, polished design with dedicated sections for services, portfolio, team, and blog. Built for creative agencies and professionals, it emphasizes clean layouts, dynamic visuals, and smooth interactions.",
  icons: {
    icon: "/seo/favicon.svg",
    apple: "/seo/apple-touch-icon.png",
  },
  openGraph: {
    images: ["/seo/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfairDisplay.variable} ${cormorantGaramond.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
