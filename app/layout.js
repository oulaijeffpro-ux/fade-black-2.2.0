import "./globals.css";
import { Inter_Tight } from "next/font/google";
import { GeistSans } from "geist/font/sans";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-body",
});

export const metadata = {
  title: "ASCEND AI — Découvre ton potentiel de style",
  description: "Analyse ta coiffure, ton grooming et découvre les améliorations qui te correspondent.",
  openGraph: {
    title: "ASCEND AI — Découvre ton potentiel de style",
    description: "Style Potential · Hair Potential · Grooming Potential. Ton plan personnalisé en 15 secondes.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${interTight.variable}`}>
      <body>{children}</body>
    </html>
  );
}
