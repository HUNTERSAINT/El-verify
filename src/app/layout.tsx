import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "El-verify — Global Number Marketplace",
  description: "Explore verified virtual number options for SMS activation and longer-term rentals.",
  icons: { icon: "/el-verify-mark.svg", shortcut: "/el-verify-mark.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
