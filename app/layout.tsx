import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import type { ReactNode } from "react";
import { DemoProvider } from "@/components/Demo";
import { escenario } from "@/datos/demo/escenario";
import { instantaneas } from "@/lib/servidor/vistas";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson", display: "swap" });

export const metadata: Metadata = {
  title: "Vía Libre",
  description: "Vía Libre, módulo de la app Renfe Cercanías para averías de ascensores. Usuarios ficticios; IRIS · simulado.",
  robots: { index: false, follow: false },
  icons: { icon: "/marca/renfe-isotipo.png" },
};

export const viewport: Viewport = { themeColor: "#5B064B", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Instantáneas de los tres escenarios con la respuesta guardada del modelo: la demo funciona aunque fallen la red o la API.
  const inst = await instantaneas();
  return (
    <html lang="es" className={atkinson.variable}>
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <DemoProvider lineas={escenario.lineas} instantaneas={inst}>
          {children}
        </DemoProvider>
      </body>
    </html>
  );
}
