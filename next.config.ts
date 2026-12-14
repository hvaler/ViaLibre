import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // /cau es dinámica (lee ?paso) y lee datos-publicos/ en el servidor: se incluyen en su despliegue.
  outputFileTracingIncludes: {
    "/cau": ["./datos-publicos/*.json", "./datos-publicos/*.csv"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
