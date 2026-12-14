"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { EstacionViaje, PlanoEstacion } from "@/lib/servidor/tuViaje";
import { useDemo } from "../Demo";

/**
 * Ruta dentro de una estación en 3D (Fase 2). La geometría sale solo de `datos/estaciones.json` (niveles del CRTM,
 * vías y ascensores de OpenStreetMap y del inventario de Renfe); las posiciones en planta son esquemáticas y la
 * asignación de ascensores a andenes es supuesta. three.js se sirve desde el proyecto (`/atocha-3d/vendor`), sin CDN.
 * La alternativa accesible es la lista numerada de debajo: el lienzo 3D queda oculto al lector de pantalla.
 */

const VERDE = 0x44846b;
const CARMESI = 0xd62d61;
const MENOS = "−";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { THREE?: any }
}

let carga: Promise<void> | null = null;
function cargarThree(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("sin ventana"));
  if (window.THREE?.OrbitControls) return Promise.resolve();
  const script = (src: string) => new Promise<void>((ok, mal) => {
    const s = document.createElement("script");
    s.src = src; s.async = false; s.onload = () => ok(); s.onerror = () => mal(new Error(src));
    document.head.appendChild(s);
  });
  carga ??= script("/atocha-3d/vendor/three.min.js").then(() => script("/atocha-3d/vendor/OrbitControls.js"));
  return carga;
}

const nivelTxt = (n: number) => (n < 0 ? `${MENOS}${Math.abs(n)}` : String(n));
const PLANTA: Record<string, string> = { calle: "calle", vestibulo: "vestíbulo", anden: "andenes" };
const aMin = (h: string) => { const [a, b] = h.split(":").map(Number); return a! * 60 + b!; };
const aHora = (m: number) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

/** Plantas reales de la estación (por número de nivel del CRTM): «calle 0», «vestíbulo −1», «andenes −3». */
export function plantasDe(p: PlanoEstacion): { nivel: number; texto: string }[] {
  const m = new Map<number, string>();
  for (const n of p.niveles) if (!m.has(n.nivel)) m.set(n.nivel, `${PLANTA[n.tipo] ?? n.tipo} ${nivelTxt(n.nivel)}`);
  return [...m.entries()].sort((a, b) => b[0] - a[0]).map(([nivel, texto]) => ({ nivel, texto }));
}

interface Opciones { planta: number | null; ruta: boolean; soloRuta: boolean; giro: boolean; trenes: boolean; pausa: boolean; oscuro: boolean }

/** Construye la escena y devuelve funciones para aplicar las opciones y liberar recursos. */
function montar(lienzo: HTMLDivElement, p: PlanoEstacion, alReloj: (h: string) => void) {
  const THREE = window.THREE;
  const Y = (nivel: number) => nivel * 4;
  const andenes = p.niveles.filter((n) => n.tipo === "anden").sort((a, b) => (a.vias[0] ?? 0) - (b.vias[0] ?? 0));
  const zAnden = new Map(andenes.map((a, k) => [a.id, (k - (andenes.length - 1) / 2) * 9]));
  const zVia = new Map<number, number>();
  andenes.forEach((a) => a.vias.forEach((v, k) => zVia.set(v, zAnden.get(a.id)! + (k === 0 ? -3.2 : 3.2))));
  const ancho = Math.max(12, andenes.length * 9 + 4);
  const nivelDe = (id: string) => p.niveles.find((n) => n.id === id)!;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  const render = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  render.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  lienzo.appendChild(render.domElement);
  render.domElement.setAttribute("aria-hidden", "true");
  render.domElement.tabIndex = -1;
  const controles = new THREE.OrbitControls(camara, render.domElement);
  controles.enableDamping = true;
  controles.autoRotateSpeed = 1.2;
  let sucio = true;
  controles.addEventListener("change", () => { sucio = true; });
  const yMin = Math.min(...p.niveles.map((n) => Y(n.nivel)));
  controles.target.set(-4, yMin / 2, 0);
  camara.position.set(20, 12 - yMin * 0.3, 20 + ancho * 0.6);
  escena.add(new THREE.HemisphereLight(0xffffff, 0x8890a0, 0.9));
  const sol = new THREE.DirectionalLight(0xffffff, 0.6);
  sol.position.set(20, 40, 25);
  escena.add(sol);

  // Todo lo que no es la ruta, por planta (para el filtro y «Solo ruta»).
  const porPlanta = new Map<number, any[]>();
  const fondo: any[] = [];
  const anadir = (obj: any, nivel: number | null) => {
    escena.add(obj);
    fondo.push(obj);
    if (nivel !== null) porPlanta.set(nivel, [...(porPlanta.get(nivel) ?? []), obj]);
    return obj;
  };
  const mat = (color: number, opacidad = 1) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: opacidad, roughness: 0.8 });
  const caja = (w: number, h: number, d: number, m: any) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

  function etiqueta(texto: string, fondoCss: string, tinta: string, escala = 1) {
    const c = document.createElement("canvas");
    const fuente = "bold 44px Helvetica Neue, Arial, sans-serif";
    const g = c.getContext("2d")!;
    g.font = fuente;
    const w = Math.ceil(g.measureText(texto).width) + 40;
    c.width = w; c.height = 72;
    g.font = fuente;
    g.fillStyle = fondoCss;
    g.beginPath(); if (typeof (g as any).roundRect === "function") (g as any).roundRect(0, 0, w, 72, 14); else g.rect(0, 0, w, 72); g.fill();
    g.fillStyle = tinta; g.textBaseline = "middle"; g.fillText(texto, 20, 38);
    const tex = new THREE.CanvasTexture(c);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.scale.set((w / 72) * 2.2 * escala, 2.2 * escala, 1);
    s.renderOrder = 10;
    return s;
  }

  // Losas de cada nivel.
  for (const n of p.niveles) {
    const y = Y(n.nivel);
    if (n.tipo === "anden") {
      const z = zAnden.get(n.id)!;
      anadir(caja(44, 0.5, 4, mat(0xc9ced6)), n.nivel).position.set(4, y - 0.25, z);
      for (const v of n.vias) {
        const zv = zVia.get(v)!;
        anadir(caja(60, 0.2, 2.2, mat(0x5a6068)), n.nivel).position.set(4, y - 1.1, zv);
        const e = anadir(etiqueta(`vía ${v}`, "#FFFFFF", "#0D0F12", 0.9), n.nivel);
        e.position.set(-20, y + 0.6, zv);
      }
    } else {
      const largo = n.tipo === "calle" ? 18 : 26;
      const x = n.tipo === "calle" ? -14 : -6;
      anadir(caja(largo, 0.4, ancho, mat(n.tipo === "calle" ? 0xdfe3ea : 0xe9e2ec, 0.85)), n.nivel).position.set(x, y - 0.2, 0);
    }
    const t = anadir(etiqueta(`${PLANTA[n.tipo] ?? n.tipo} · nivel ${nivelTxt(n.nivel)}`, "#40474E", "#FFFFFF", 0.8), n.nivel);
    if (n.tipo !== "anden" || n.id === andenes[0]?.id) t.position.set(n.tipo === "calle" ? -22 : n.tipo === "anden" ? 24 : -18, Y(n.nivel) + 1.2, -ancho / 2 - (n.tipo === "anden" ? 2 : 0));
    else { escena.remove(t); fondo.splice(fondo.indexOf(t), 1); }
  }

  // Ascensores: posición esquemática junto a su andén (o entre calle y vestíbulo).
  const posAscensor = new Map<string, { x: number; z: number; y0: number; y1: number }>();
  const cuenta = new Map<string, number>();
  for (const a of p.ascensores) {
    const [n0, n1] = a.conecta.map(nivelDe);
    const anden = [n0!, n1!].find((n) => n.tipo === "anden");
    const clave = anden?.id ?? "arriba";
    const k = cuenta.get(clave) ?? 0;
    cuenta.set(clave, k + 1);
    const x = anden ? -4 + k * 3 : -12 + k * 3;
    const z = anden ? zAnden.get(anden.id)! : -ancho / 2 + 3 + k * 3;
    const y0 = Math.min(Y(n0!.nivel), Y(n1!.nivel));
    const y1 = Math.max(Y(n0!.nivel), Y(n1!.nivel));
    posAscensor.set(a.id, { x, z, y0, y1 });
    const enRuta = p.ruta?.ascensores.includes(a.id);
    const color = a.estado === "averiado" ? CARMESI : enRuta ? VERDE : 0x75b6e0;
    const m = caja(1.8, y1 - y0, 1.8, mat(color, enRuta || a.estado === "averiado" ? 0.95 : 0.55));
    m.position.set(x, (y0 + y1) / 2, z);
    const rotulo = a.estado === "averiado" ? etiqueta(`✗ ${a.id} averiado`, "#D62D61", "#FFFFFF") : etiqueta(a.id, enRuta ? "#44846B" : "#FFFFFF", enRuta ? "#FFFFFF" : "#0D0F12", 0.85);
    rotulo.position.set(x, y1 + 1.4, z);
    if (enRuta || a.estado === "averiado") { escena.add(m, rotulo); }
    else { anadir(m, n0!.nivel); anadir(rotulo, n0!.nivel); }
    if (a.estado === "averiado") {
      const cruz = new THREE.Group();
      for (const r of [Math.PI / 4, -Math.PI / 4]) { const b = caja(0.35, 3, 0.35, mat(CARMESI)); b.rotation.z = r; cruz.add(b); }
      cruz.position.set(x, (y0 + y1) / 2, z + 1.1);
      escena.add(cruz);
    }
  }
  for (const e of p.escaleras) {
    const [n0, n1] = e.conecta.map(nivelDe);
    const anden = [n0!, n1!].find((n) => n.tipo === "anden");
    const z = anden ? zAnden.get(anden.id)! : 0;
    const y0 = Math.min(Y(n0!.nivel), Y(n1!.nivel));
    const y1 = Math.max(Y(n0!.nivel), Y(n1!.nivel));
    const largo = Math.hypot(8, y1 - y0);
    const m = anadir(caja(largo, 0.4, 1.6, mat(0x8a9099, 0.6)), n0!.nivel);
    m.position.set(10, (y0 + y1) / 2, z);
    m.rotation.z = Math.atan2(y1 - y0, -8);
    anadir(etiqueta(`${e.id} · escalera`, "#FFFFFF", "#40474E", 0.7), n0!.nivel).position.set(10, y1 + 0.8, z);
  }

  // Puntos A y B y el camino en verde.
  const punto = (pt: PlanoEstacion["a"]) => {
    const n = nivelDe(pt.nivel);
    const y = Y(n.nivel) + 0.6;
    const mismo = p.a.nivel === p.b.nivel;
    const xA = mismo ? (pt === p.a ? 0 : 12) : 6;
    if (n.tipo === "anden") return new THREE.Vector3(xA, y, pt.via ? zAnden.get(n.id)! + (zVia.get(pt.via)! > zAnden.get(n.id)! ? 1.4 : -1.4) : zAnden.get(n.id)!);
    return new THREE.Vector3(n.tipo === "calle" ? -18 : -8, y, 0);
  };
  const rutaObj: any[] = [];
  const pa = punto(p.a);
  const pb = punto(p.b);
  for (const [pt, txt] of [[pa, "A · Origen"], [pb, "B · Destino"]] as const) {
    const s = etiqueta(txt, "#0D0F12", "#FFFFFF", 1.1);
    s.position.set(pt.x, pt.y + 2.2, pt.z);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), mat(0x0d0f12));
    bola.position.copy(pt);
    escena.add(s, bola);
  }
  if (p.ruta) {
    const puntos = [pa];
    let actual = pa.clone();
    for (const paso of p.ruta.pasos) {
      if (paso.tipo !== "ascensor" || !paso.ascensor) continue;
      const pos = posAscensor.get(paso.ascensor)!;
      const yDest = Y(nivelDe(paso.nivel).nivel) + 0.6;
      puntos.push(new THREE.Vector3(pos.x, actual.y, actual.z), new THREE.Vector3(pos.x, actual.y, pos.z), new THREE.Vector3(pos.x, yDest, pos.z));
      actual = new THREE.Vector3(pos.x, yDest, pos.z);
    }
    puntos.push(new THREE.Vector3(pb.x, actual.y, actual.z), pb);
    const camino = new THREE.CurvePath();
    for (let i = 1; i < puntos.length; i++) if (puntos[i]!.distanceTo(puntos[i - 1]!) > 0.01) camino.add(new THREE.LineCurve3(puntos[i - 1], puntos[i]));
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(camino, 200, 0.32, 10, false), new THREE.MeshStandardMaterial({ color: VERDE, emissive: VERDE, emissiveIntensity: 0.35 }));
    escena.add(tubo);
    rutaObj.push(tubo);
  }

  // Trenes según el horario GTFS (animación con reloj simulado: 1 min cada 1,5 s).
  const trenesGrupo = new THREE.Group();
  escena.add(trenesGrupo);
  const trenes = p.trenes.filter((t) => zVia.has(t.via)).map((t) => {
    const g = new THREE.Group();
    const cuerpo = mat(parseInt(t.color.slice(1), 16));
    for (let i = 0; i < 3; i++) { const c = caja(7.2, 1.8, 1.4, cuerpo); c.position.set(i * 7.6 - 7.6, 0.9, 0); g.add(c); }
    const nivelAnden = andenes.find((a) => a.vias.includes(t.via))!;
    g.position.set(-80, Y(nivelAnden.nivel) - 1, zVia.get(t.via)!);
    trenesGrupo.add(g);
    return { g, t0: aMin(t.hora) };
  });
  const inicio = Math.min(aMin(p.hora), ...trenes.map((t) => t.t0)) - 2;
  const fin = Math.max(aMin(p.hora), ...trenes.map((t) => t.t0)) + 3;
  let reloj = Math.max(inicio, aMin(p.hora) - 2);
  const colocar = () => {
    for (const { g, t0 } of trenes) {
      const d = reloj - t0;
      let x: number;
      if (d < -1.2) x = -80; else if (d < 0) x = 4 + d * 70; else if (d < 1) x = 4; else if (d < 2.2) x = 4 + (d - 1) * 70; else x = 90;
      g.position.x = x;
      g.visible = x > -70 && x < 80;
    }
  };
  colocar();

  let o: Opciones = { planta: null, ruta: true, soloRuta: false, giro: false, trenes: true, pausa: true, oscuro: false };
  const aplicar = (n: Opciones) => {
    o = n;
    escena.background = new THREE.Color(o.oscuro ? 0x1a1d23 : 0xf1f2f8);
    for (const obj of fondo) {
      const nivel = [...porPlanta.entries()].find(([, l]) => l.includes(obj))?.[0];
      obj.visible = o.planta === null || nivel === undefined || nivel === o.planta;
      const ms = obj.material ? [obj.material] : [];
      for (const m of ms) { m.userData.base ??= m.opacity; m.opacity = o.soloRuta ? 0.1 : m.userData.base; }
    }
    for (const r of rutaObj) r.visible = o.ruta;
    trenesGrupo.visible = o.trenes && !o.soloRuta;
    controles.autoRotate = o.giro;
    sucio = true;
  };

  const tam = () => {
    const w = lienzo.clientWidth || 300;
    const h = lienzo.clientHeight || 300;
    render.setSize(w, h, false);
    render.domElement.style.width = "100%";
    render.domElement.style.height = "100%";
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    sucio = true;
  };
  let enPantalla = true;
  const io = new IntersectionObserver((e) => { enPantalla = e.some((x) => x.isIntersecting); if (enPantalla) sucio = true; });
  io.observe(lienzo);
  const ro = new ResizeObserver(tam);
  ro.observe(lienzo);
  tam();

  let ultimo = performance.now();
  let ultimoTexto = "";
  let vivo = true;
  const bucle = (t: number) => {
    if (!vivo) return;
    const dt = Math.min(0.1, (t - ultimo) / 1000);
    ultimo = t;
    if (o.trenes && !o.pausa && enPantalla) {
      reloj += dt / 1.5;
      if (reloj > fin) reloj = inicio;
      colocar();
      sucio = true;
    }
    const txt = aHora(reloj);
    if (txt !== ultimoTexto) { ultimoTexto = txt; alReloj(txt); }
    if (controles.update()) sucio = true;
    if (sucio && enPantalla) { render.render(escena, camara); sucio = false; }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);

  return {
    aplicar,
    liberar: () => {
      vivo = false;
      ro.disconnect();
      io.disconnect();
      controles.dispose();
      escena.traverse((x: any) => { x.geometry?.dispose?.(); x.material?.map?.dispose?.(); x.material?.dispose?.(); });
      render.dispose();
      render.domElement.remove();
    },
  };
}

function Boton({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="tv-tg" aria-pressed={activo} onClick={onClick}>{children}</button>;
}

export function RutaEstacion({ e }: { e: EstacionViaje }) {
  const p = e.plano!;
  const { oscuro: oscuroTema, grande } = useDemo();
  const oscuro = oscuroTema && !grande;
  const lienzo = useRef<HTMLDivElement>(null);
  const motor = useRef<ReturnType<typeof montar> | null>(null);
  const opciones = useRef<Opciones | null>(null);
  const [error, setError] = useState(false);
  const [listo, setListo] = useState(false);
  const [reloj, setReloj] = useState(p.hora);
  const [planta, setPlanta] = useState<number | null>(null);
  const [ruta, setRuta] = useState(true);
  const [soloRuta, setSoloRuta] = useState(false);
  const [giro, setGiro] = useState(false);
  const [trenes, setTrenes] = useState(true);
  const [pausa, setPausa] = useState(true);
  const plantas = useMemo(() => plantasDe(p), [p]);
  const id = `re-${p.stop_id}-${e.rol}`;

  useEffect(() => {
    // Sin movimiento si la persona lo ha pedido: trenes en pausa y cámara quieta.
    setPausa(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    let cancelado = false;
    cargarThree()
      .then(() => {
        if (cancelado || !lienzo.current) return;
        try {
          motor.current = montar(lienzo.current, p, setReloj);
          if (opciones.current) motor.current.aplicar(opciones.current);
          setListo(true);
        } catch {
          setError(true);
        }
      })
      .catch(() => setError(true));
    return () => { cancelado = true; motor.current?.liberar(); motor.current = null; };
  }, [p]);

  useEffect(() => {
    opciones.current = { planta, ruta, soloRuta, giro, trenes, pausa, oscuro };
    motor.current?.aplicar(opciones.current);
  }, [listo, planta, ruta, soloRuta, giro, trenes, pausa, oscuro]);

  const resumen = `Plano 3D de ${p.nombre}: ${p.ruta ? `camino sin escalones en verde de A a B${p.ruta.ascensores.length ? ` por los ascensores ${p.ruta.ascensores.join(" y ")}` : ""}` : "no hay camino sin escalones"}${p.ascensores.some((a) => a.estado === "averiado") ? `; ${p.ascensores.filter((a) => a.estado === "averiado").map((a) => a.id).join(", ")} averiado` : ""}. Los pasos están en la lista de debajo.`;

  return (
    <article className="card tv-bloque tv-re" aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`} className="tv-h3" style={{ fontSize: 20 }}>{e.rol} · {p.nombre}</h3>
      <div className="tv-barra">
        <div role="group" aria-label="Plantas" className="tv-grupo">
          <Boton activo={planta === null} onClick={() => setPlanta(null)}>Todas</Boton>
          {plantas.map((x) => <Boton key={x.nivel} activo={planta === x.nivel} onClick={() => setPlanta(x.nivel)}>{x.texto}</Boton>)}
        </div>
        <div role="group" aria-label="Vista" className="tv-grupo">
          <Boton activo={ruta} onClick={() => setRuta(!ruta)}>Ruta</Boton>
          <Boton activo={soloRuta} onClick={() => setSoloRuta(!soloRuta)}>Solo ruta</Boton>
          <Boton activo={giro} onClick={() => setGiro(!giro)}>Cámara 360º</Boton>
          <Boton activo={trenes} onClick={() => setTrenes(!trenes)}>Trenes</Boton>
          {trenes && <Boton activo={pausa} onClick={() => setPausa(!pausa)}>Pausa de trenes</Boton>}
        </div>
      </div>
      <div className="tv-3d" role="img" aria-label={resumen}>
        <div ref={lienzo} className="tv-lienzo" />
        {trenes && listo && <span className="tv-reloj" aria-hidden="true">Hora simulada {reloj}</span>}
        {error && <p className="tv-sin3d">Este navegador no puede mostrar el plano 3D. Los pasos están en la lista.</p>}
      </div>
      <p className="tv-leyenda">
        <span><i className="tv-sw" style={{ background: "#44846B" }} /> Camino sin escalones</span>
        <span><i className="tv-sw" style={{ background: "#D62D61" }} /> ✗ Ascensor averiado</span>
        <span><i className="tv-sw" style={{ background: "#75B6E0" }} /> Otros ascensores</span>
        <span><i className="tv-sw" style={{ background: "#8A9099" }} /> Escalera (no cuenta)</span>
      </p>
      <h4 className="tv-h4">Pasos dentro de {p.nombre}</h4>
      {p.ruta ? (
        <ol className="tv-pasos">{p.ruta.pasos.map((x) => <li key={x.texto}>{x.texto}</li>)}</ol>
      ) : (
        <p className="fuerte" style={{ margin: 0 }}>No hay camino sin escalones con los ascensores que funcionan. Pide asistencia.</p>
      )}
      <p style={{ margin: 0 }}><span className="sup">Recorrido supuesto: sin plano oficial</span></p>
      <p className="muted" style={{ margin: 0 }}>Trenes del plano: horario GTFS de Renfe, animación simulada. Niveles: CRTM. Vías y ascensores: OpenStreetMap e inventario de Renfe.</p>
    </article>
  );
}
