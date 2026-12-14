/**
 * Capturas del escenario A en orden de demo, para la presentación y por si falla la red.
 * Escritorio 1440 × 900 (escala 1) y móvil 390 × 844 (escala 2), en `presentacion/capturas/{escritorio,movil}/`.
 *
 * Uso: pnpm capturas [URL]
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";

const BASE = (process.argv[2] ?? "https://via-libre-one.vercel.app").replace(/\/$/, "");
const SALIDA = path.join("presentacion", "capturas");
const VARIANTES = [
  // Escritorio: lo que se ve en 1440 × 900 (como en la sala). Móvil: la pantalla entera.
  { carpeta: "escritorio", width: 1440, height: 900, escala: 1, entera: false },
  { carpeta: "movil", width: 390, height: 844, escala: 2, entera: true },
] as const;

async function foto(page: Page, carpeta: string, nombre: string, entera: boolean, enfoque?: string) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(1200);
  // En la captura de página entera, la barra fija se queda en su sitio para no tapar el contenido.
  if (entera) await page.addStyleTag({ content: ".barra-fija { position: static !important; }" });
  if (enfoque) await page.getByText(enfoque).first().evaluate((el) => el.scrollIntoView({ block: el.closest(".tv-re") ? "start" : "center" }));
  else await page.evaluate(() => window.scrollTo(0, 0));
  const ruta = path.join(SALIDA, carpeta, `${nombre}.png`);
  await page.screenshot({ path: ruta, fullPage: entera && !enfoque });
  console.log(`✓ ${ruta}`);
}

// SwiftShader: el plano 3D de /tu-viaje (WebGL) también se dibuja sin GPU.
const navegador = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const v of VARIANTES) {
    mkdirSync(path.join(SALIDA, v.carpeta), { recursive: true });
    const ctx = await navegador.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.escala, reducedMotion: "reduce" });
    // Preview protegida de Vercel: con `vercel env run -- pnpm capturas <URL>`, el token OIDC de desarrollo va solo a
    // las peticiones de esa URL (nunca a las teselas de OpenStreetMap ni a otro dominio) y no se imprime.
    const token = process.env.VERCEL_OIDC_TOKEN;
    if (token && BASE.endsWith(".vercel.app")) await ctx.route(`${BASE}/**`, (r) => r.continue({ headers: { ...r.request().headers(), "x-vercel-trusted-oidc-idp-token": token } }));
    const page = await ctx.newPage();

    await page.goto(`${BASE}/cau`);
    await foto(page, v.carpeta, "01-pulso-llamada", v.entera);

    await page.getByRole("button", { name: "Clasificar", exact: true }).click();
    await page.waitForURL(/paso=2/, { timeout: 40_000 });
    await page.getByRole("button", { name: "No", exact: true }).click();
    await page.getByText("1 - Crítico").first().waitFor({ timeout: 20_000 });
    await foto(page, v.carpeta, "02-clasificacion-critico", v.entera, v.entera ? undefined : "Regla: Andén sin acceso");

    await page.getByRole("button", { name: /Registrar en IRIS/ }).click();
    await page.getByRole("link", { name: "Ver viajeros afectados" }).click({ timeout: 40_000 });
    await page.waitForURL(/paso=3/);
    await foto(page, v.carpeta, "03-afectados", v.entera);

    await page.goto(`${BASE}/`);
    await page.locator('input[type="checkbox"]').last().check({ timeout: 20_000 });
    await page.getByRole("button", { name: /Guardar mi trayecto/ }).click();
    await page.getByRole("link", { name: "Entendido" }).waitFor({ timeout: 30_000 });
    await foto(page, v.carpeta, "04-aviso-marta", v.entera);

    await page.getByRole("link", { name: "Entendido" }).click();
    await page.waitForURL(/camino/);
    await page.locator(".leaflet-tile-loaded").first().waitFor({ timeout: 20_000 }).catch(() => undefined);
    await foto(page, v.carpeta, "05-nuevo-camino", v.entera);
    await page.getByRole("tab", { name: "Dentro de la estación" }).click();
    await foto(page, v.carpeta, "05b-dentro-de-la-estacion", v.entera);

    await page.goto(`${BASE}/tres-personas`);
    await foto(page, v.carpeta, "06-tres-personas", v.entera);

    await page.goto(`${BASE}/cau?paso=4`);
    await page.getByRole("button", { name: "Revisar el aviso" }).click();
    await page.getByRole("button", { name: "Confirmar cierre" }).waitFor({ timeout: 40_000 });
    const si = page.getByRole("button", { name: /^Sí, es/ });
    if (await si.count()) await si.click();
    await page.getByRole("button", { name: "Confirmar cierre" }).click();
    await page.getByText(/Avería cerrada/).waitFor({ timeout: 40_000 });
    await foto(page, v.carpeta, "07-cierre", v.entera);

    await page.goto(`${BASE}/via-libre`);
    await foto(page, v.carpeta, "08-via-libre", v.entera);

    await page.goto(`${BASE}/cau/resultados`);
    await foto(page, v.carpeta, "09-resultados", v.entera);

    await page.goto(`${BASE}/cau/escala`);
    await foto(page, v.carpeta, "10-escala", v.entera);

    // Fase 2: «Tu viaje» con la ruta dentro de cada estación en 3D (caso de Marta, precargado).
    await page.goto(`${BASE}/tu-viaje`);
    await page.locator(".tv-lienzo canvas").first().waitFor({ timeout: 30_000 });
    await foto(page, v.carpeta, "11-tu-viaje", v.entera);
    await foto(page, v.carpeta, "12-ruta-interior-3d", false, "Final · Atocha");

    await ctx.close();
  }
} finally {
  await navegador.close();
}
