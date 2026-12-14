/**
 * Accesibilidad medida con axe-core (WCAG 2.0, 2.1 y 2.2, niveles A y AA) en producción o en la URL que se pase.
 * Recorre las rutas en móvil (390 × 844) y escritorio (1440 × 900), en modo claro y oscuro: primero sin estado y
 * después con el escenario A completo (llamada, registro, aviso, nuevo camino, cierre y vía libre).
 *
 * Uso: pnpm a11y [URL]   ·   Sale con código 1 si hay algún fallo `serious` o `critical`.
 */
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

const BASE = (process.argv[2] ?? "https://via-libre-one.vercel.app").replace(/\/$/, "");
const RUTAS = ["/", "/camino", "/tu-viaje", "/via-libre", "/tres-personas", "/cau", "/cau/resultados", "/cau/escala"];
const TAMANOS = [
  { nombre: "móvil", width: 390, height: 844 },
  { nombre: "escritorio", width: 1440, height: 900 },
] as const;
/** «grande»: claro con el interruptor «Texto grande y contraste alto» activado. */
const TEMAS = ["claro", "oscuro", "grande"] as const;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

interface Fallo { regla: string; impacto: string; ayuda: string; nodos: string[] }
interface Resultado { ruta: string; estado: string; tamano: string; tema: string; graves: Fallo[]; menores: number }

const resultados: Resultado[] = [];

async function medir(page: Page, ruta: string, estado: string, tamano: string, tema: string) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(600);
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  const graves = r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({ regla: v.id, impacto: v.impact ?? "", ayuda: v.help, nodos: v.nodes.slice(0, 4).map((n) => n.target.join(" ")) }));
  const menores = r.violations.filter((v) => v.impact !== "serious" && v.impact !== "critical").length;
  resultados.push({ ruta, estado, tamano, tema, graves, menores });
  console.log(`${graves.length ? "✗" : "✓"} ${tamano.padEnd(10)} ${tema.padEnd(6)} ${estado.padEnd(10)} ${ruta.padEnd(16)} graves ${graves.length} · menores ${menores}`);
  for (const g of graves) console.log(`    ${g.impacto} · ${g.regla} · ${g.ayuda} · ${g.nodos.join(" | ")}`);
}

/** Escenario A de principio a fin, midiendo cada pantalla con contenido. */
async function escenarioA(page: Page, tamano: string, tema: string) {
  await page.goto(`${BASE}/cau`);
  await page.getByRole("button", { name: "Clasificar", exact: true }).click();
  await page.waitForURL(/paso=2/, { timeout: 40_000 });
  await medir(page, "/cau?paso=2", "escenario", tamano, tema);
  await page.getByRole("button", { name: "No", exact: true }).click();
  await page.getByRole("button", { name: /Registrar en IRIS/ }).click();
  await page.getByRole("link", { name: "Ver viajeros afectados" }).click({ timeout: 40_000 });
  await page.waitForURL(/paso=3/);
  await medir(page, "/cau?paso=3", "escenario", tamano, tema);
  await page.goto(`${BASE}/`);
  await page.locator('input[type="checkbox"]').last().check({ timeout: 20_000 });
  await page.getByRole("button", { name: /Guardar mi trayecto/ }).click();
  await page.getByRole("link", { name: "Entendido" }).waitFor({ timeout: 30_000 });
  await medir(page, "/", "escenario", tamano, tema);
  await page.getByRole("button", { name: "SOS" }).click();
  await page.getByRole("dialog", { name: "Ayuda ahora" }).waitFor();
  await medir(page, "/ · SOS", "escenario", tamano, tema);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Pedir asistencia" }).click();
  await page.getByRole("heading", { name: "Solicitar asistencia a Renfe Atendo" }).waitFor();
  await medir(page, "/ · asistencia", "escenario", tamano, tema);
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await page.getByText(/Solicitud enviada a Renfe Atendo · simulado/).waitFor();
  await medir(page, "/ · acuse", "escenario", tamano, tema);
  await page.goto(`${BASE}/camino`);
  await medir(page, "/camino", "escenario", tamano, tema);
  await page.getByRole("button", { name: "Buscar ruta sin escalones" }).click();
  await page.getByText(/llegas a las|No hay ruta sin escalones|Hay datos sin confirmar|Hemos comprobado estación, ascensor y tren\./).first().waitFor({ timeout: 30_000 });
  await medir(page, "/camino · ruta", "escenario", tamano, tema);
  await page.getByRole("button", { name: "Reportar incidencia" }).click();
  await page.getByRole("button", { name: "Enviar a Pulso" }).click();
  await page.getByText(/pendiente de confirmar|Pulso · verificada/).first().waitFor({ timeout: 30_000 });
  await medir(page, "/camino · Pulso", "escenario", tamano, tema);
  await page.goto(`${BASE}/cau?paso=4`);
  await page.getByRole("button", { name: "Revisar el aviso" }).click();
  const si = page.getByRole("button", { name: /^Sí, es/ });
  await page.getByRole("button", { name: "Confirmar cierre" }).waitFor({ timeout: 40_000 });
  if (await si.count()) await si.click();
  await page.getByRole("button", { name: "Confirmar cierre" }).click();
  await page.getByText(/Avería cerrada/).waitFor({ timeout: 40_000 });
  await medir(page, "/cau?paso=4", "escenario", tamano, tema);
  await page.goto(`${BASE}/via-libre`);
  await medir(page, "/via-libre", "escenario", tamano, tema);
}

const navegador = await chromium.launch();
try {
  for (const t of TAMANOS) {
    for (const tema of TEMAS) {
      const ctx = await navegador.newContext({ viewport: { width: t.width, height: t.height }, colorScheme: tema === "oscuro" ? "dark" : "light" });
      await ctx.addInitScript(([oscuro, grande]) => {
        localStorage.setItem("vl-oscuro", oscuro ? "1" : "0");
        localStorage.setItem("vl-grande", grande ? "1" : "0");
      }, [tema === "oscuro", tema === "grande"] as const);
      const page = await ctx.newPage();
      for (const ruta of RUTAS) {
        await page.goto(`${BASE}${ruta}`);
        await medir(page, ruta, "inicial", t.nombre, tema);
      }
      try {
        await escenarioA(page, t.nombre, tema);
      } catch (e) {
        console.log(`! escenario A (${t.nombre}, ${tema}) no terminó: ${(e as Error).message.split("\n")[0]}`);
        resultados.push({ ruta: "escenario A", estado: "error", tamano: t.nombre, tema, graves: [{ regla: "recorrido", impacto: "critical", ayuda: (e as Error).message.split("\n")[0]!, nodos: [] }], menores: 0 });
      }
      await ctx.close();
    }
  }
} finally {
  await navegador.close();
}

const graves = resultados.reduce((n, r) => n + r.graves.length, 0);
mkdirSync(".cache", { recursive: true });
writeFileSync(".cache/a11y.json", JSON.stringify({ base: BASE, fecha: new Date().toISOString(), resultados }, null, 2));
console.log(`\n${resultados.length} mediciones · ${new Set(resultados.map((r) => r.ruta)).size} rutas · ${graves} fallos graves`);
process.exit(graves ? 1 : 0);
