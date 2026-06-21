import "./globals.css";
import { Inter, JetBrains_Mono } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-body"
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono"
});

export const metadata = {
  title: "Personal Barber AI — Fade Black",
  description: "Découvre les coupes qui te vont vraiment. Analyse IA de ton visage + passeport coiffeur personnalisé.",
  openGraph: {
    title: "Personal Barber AI — Fade Black",
    description: "Ne ressors plus jamais déçu de chez le coiffeur."
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${inter.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
