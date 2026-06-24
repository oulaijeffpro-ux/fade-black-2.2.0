import "./globals.css";
import { Inter_Tight } from "next/font/google";
import { GeistSans } from "geist/font/sans";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-body",
});

export const metadata = {
  title: "GLOWCUT — Trouve ta coupe",
  description: "Trouve la coupe qui te met en valeur. Analyse coiffure + grooming + passeport coiffeur personnalisé. Pour hommes, 18+.",
  openGraph: {
    title: "GLOWCUT — Trouve ta coupe",
    description: "Coupe idéale · Hair Potential · Grooming. Ton plan personnalisé en 15 secondes. Jamais de note d'attractivité.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${interTight.variable}`}>
      <body>{children}</body>
    </html>
  );
}
