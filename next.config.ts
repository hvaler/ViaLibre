import type { NextConfig } from "next";

const desarrollo = process.env.NODE_ENV !== "production";

/**
 * CSP de las páginas. Next necesita scripts y estilos en línea (sin nonce, porque casi todo es estático); el mapa
 * carga teselas de OpenStreetMap. Nada más sale del dominio: el modelo de Groq solo se llama desde el servidor.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${desarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://tile.openstreetmap.org",
  "font-src 'self'",
  `connect-src 'self'${desarrollo ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // /cau es dinámica (lee ?paso) y lee datos-publicos/ en el servidor: se incluyen en su despliegue.
  // La API lee datos/ (horario, CRTM, copias del GTFS-RT, modelo de estaciones y datos de demo).
  outputFileTracingIncludes: {
    "/cau": ["./datos-publicos/*.json", "./datos-publicos/*.csv"],
    "/api/**/*": ["./datos/*.json", "./datos/demo/*.json"],
    // /tu-viaje (Fase 2) es dinámica (lee ?origen, ?destino y ?hora) y calcula el plan en el servidor.
    "/tu-viaje": ["./datos/*.json", "./datos/demo/*.json"],
  },
  // Atocha en 3D: página estática en public/atocha-3d/ (three.js r128 servido desde el proyecto, sin CDN).
  async rewrites() {
    return [{ source: "/atocha-3d", destination: "/atocha-3d/index.html" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: CSP },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
