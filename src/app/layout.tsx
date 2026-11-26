import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ComparaBike — Comparador inteligente de motocicletas",
  description:
    "Compara motos con costos reales puestos en calle, ergonomía dinámica para tu estatura y análisis automático de cualquier link.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
