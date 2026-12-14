import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import type { ReactNode } from "react";
import { DemoProvider } from "@/components/Demo";
import { escenario } from "@/datos/demo/escenario";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson", display: "swap" });

export const metadata: Metadata = {
  title: "Vía Libre · Maqueta M1",
  description: "Maqueta navegable de Vía Libre, módulo de la app Renfe Cercanías. Datos de demostración; IRIS y CAU simulados.",
  robots: { index: false, follow: false },
  icons: { icon: "/marca/renfe-isotipo.png" },
};

export const viewport: Viewport = { themeColor: "#5B064B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={atkinson.variable}>
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        {/* Banda fija de la maqueta: M3 la sustituirá cuando los datos salgan de las APIs. */}
        <div className="banda" role="note">
          Maqueta · datos de demostración
        </div>
        <DemoProvider lineas={escenario.lineas}>{children}</DemoProvider>
      </body>
    </html>
  );
}
