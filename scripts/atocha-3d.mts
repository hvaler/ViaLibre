/**
 * `pnpm atocha3d [URL]`: abre Atocha en 3D en Chromium, apunta cada petición de red y falla si alguna sale del dominio
 * (ningún CDN: three.js, OrbitControls y el CSS se sirven desde el proyecto). Además pasa axe (WCAG 2.2 AA) y guarda
 * capturas en `.cache/atocha-3d-*.png`. Por defecto mide http://localhost:3000.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const origen = new URL(base).origin;
mkdirSync(".cache", { recursive: true });

const navegador = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let fallos = 0;
const informe: Record<string, unknown> = {};

for (const [nombre, viewport, reducido] of [
  ["escritorio", { width: 1440, height: 900 }, false],
  ["movil", { width: 390, height: 844 }, true],
] as const) {
  const ctx = await navegador.newContext({ viewport, reducedMotion: reducido ? "reduce" : "no-preference" });
  const pagina = await ctx.newPage();
  const peticiones: string[] = [];
  const errores: string[] = [];
  pagina.on("request", (r) => peticiones.push(r.url()));
  pagina.on("pageerror", (e) => errores.push(e.message));
  pagina.on("console", (m) => m.type() === "error" && errores.push(m.text()));

  await pagina.goto(`${base}/atocha-3d`, { waitUntil: "networkidle" });
  await pagina.waitForFunction(() => document.getElementById("txt-origen-estado")?.textContent?.startsWith("Estado:"), null, { timeout: 15_000 });

  const externas = peticiones.filter((u) => !u.startsWith(origen) && !u.startsWith("data:") && !u.startsWith("blob:"));
  const estado = await pagina.locator("#header-status-text").textContent();
  const origenEstado = await pagina.locator("#txt-origen-estado").textContent();
  const pasos = await pagina.locator("#card-body ol li span:last-child").allTextContents();
  const trenes = await pagina.locator("#btn-trains").getAttribute("aria-pressed");
  const axe = await new AxeBuilder({ page: pagina }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const graves = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  await pagina.screenshot({ path: `.cache/atocha-3d-${nombre}.png` });

  informe[nombre] = { peticiones: peticiones.length, externas, errores, estado, origenEstado, pasos, trenesPausados: trenes, axe: axe.violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length})`) };
  console.log(`\n${nombre}: ${peticiones.length} peticiones, ${externas.length} externas · axe: ${axe.violations.length} fallos (${graves.length} graves) · trenes pausados: ${trenes}`);
  console.log(`  ${estado}\n  ${origenEstado}`);
  pasos.forEach((p, i) => console.log(`  ${i + 1}. ${p.trim()}`));
  externas.forEach((u) => console.log(`  ✗ externa: ${u}`));
  errores.forEach((e) => console.log(`  ✗ error: ${e}`));
  axe.violations.forEach((v) => console.log(`  axe ${v.impact} ${v.id}: ${v.help} (${v.nodes.length})`));
  if (externas.length || errores.length || graves.length) fallos++;
  await ctx.close();
}

await navegador.close();
writeFileSync(".cache/atocha-3d.json", JSON.stringify(informe, null, 2));
process.exit(fallos ? 1 : 0);
