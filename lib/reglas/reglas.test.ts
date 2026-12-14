/**
 * Pruebas de las reglas con los datos reales del repositorio: horario del GTFS de Renfe del lunes 14/12, modelo de
 * estaciones vigente (`datos/estaciones.json`, la versión que haya) y los trayectos ficticios de la demo.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CamposLlamada } from "../dominio";
import { Trayecto } from "../dominio";
import { interpretarRespuesta, RespuestaGuardada } from "../modelo/clasificar";
import {
  andenesDelTrayecto, averiaACerrar, buscarElemento, buscarEstacion, cargarHorario, comprobarAveria, efecto, esLlamadaDeCierre,
  esHoraPunta, estadoAveria, Horario, inventarioDe, llegare, planAlternativo, prioridad, repetidaEnSieteDias, trenHabitual, validarModeloEstaciones, viajerosAfectados,
} from "./index";

const leer = (r: string) => JSON.parse(readFileSync(path.join(process.cwd(), r), "utf8"));
const horario = Horario.parse(leer("datos/horario-madrid-2026-12-14.json"));
const modelo = validarModeloEstaciones(leer("datos/estaciones.json"));
const inventario = inventarioDe(modelo);
const trayectos = (leer("datos/demo/trayectos.json").trayectos as unknown[]).map((t) => Trayecto.parse(t));
const guardadas = (leer("datos/demo/respuestas-modelo.json") as unknown[]).map((g) => RespuestaGuardada.parse(g));
const marta = trayectos.find((t) => t.id === "marta")!;
const ATOCHA = "18000";
const SOL = "18101";

const camposA: CamposLlamada = interpretarRespuesta(guardadas[0]!.respuesta);

describe("buscarEstacion y buscarElemento", () => {
  it("«Atocha Cercanías» es la parada 18000 del GTFS y «Sol» la 18101", () => {
    expect(buscarEstacion("Atocha Cercanías", horario.paradas).valor?.stop_id).toBe(ATOCHA);
    expect(buscarEstacion("sol", horario.paradas).valor?.stop_id).toBe(SOL);
    expect(buscarEstacion("Estación de Narnia", horario.paradas).estado).toBe("error");
  });

  it("«el ascensor 3» en Atocha se resuelve a ASCEN-03-C, que está en el inventario", () => {
    const r = buscarElemento(inventario.filter((e) => e.stop_id === ATOCHA), "el ascensor 3");
    expect(r.estado).toBe("ok");
    expect(r.valor?.codigo).toBe("ASCEN-03-C");
    expect(inventario.some((e) => e.codigo === "ASCEN-03-C" && e.stop_id === ATOCHA)).toBe(true);
  });

  it("un número que no está en el inventario es un error, y sin número es una duda", () => {
    const atocha = inventario.filter((e) => e.stop_id === ATOCHA);
    expect(buscarElemento(atocha, "ascensor 99").estado).toBe("error");
    expect(buscarElemento(atocha, "el ascensor").estado).toBe("duda");
  });
});

describe("efecto y prioridad", () => {
  it("con el ASCEN-03-C averiado, el andén de la vía 6 se queda sin acceso y la prioridad es Alto", () => {
    const ef = efecto({ stop_id: ATOCHA, elemento: "ASCEN-03-C" }, modelo);
    const sin = ef.andenes_sin_acceso.map((a) => a.id);
    const andenVia6 = modelo.estaciones.find((e) => e.stop_id === ATOCHA)!.niveles.find((n) => n.vias?.includes(6) || /v[ií]a 6\b/i.test(n.nombre))!;
    expect(sin).toEqual([andenVia6.id]);
    const p = prioridad(camposA, ef);
    expect(p.valor).toBe("2 - Alto");
    expect(p.motivos.join(" ")).toMatch(/sin acceso/);
    expect(p.mantenimiento).toBe(false);
  });

  it("andén sin acceso en hora punta de un lunes a las 7:38: 1 - Crítico con el motivo visible", () => {
    const ef = efecto({ stop_id: ATOCHA, elemento: "ASCEN-03-C" }, modelo);
    const p = prioridad(camposA, ef, { momento: { diaSemana: 1, minutos: 7 * 60 + 38 } });
    expect(p.valor).toBe("1 - Crítico");
    expect(p.corto).toBe("Andén sin acceso → Alto · hora punta → Crítico");
  });

  it("hora punta: laborables de 6:00 a 9:59 y de 17:00 a 19:59; fines de semana nunca", () => {
    expect(esHoraPunta({ diaSemana: 1, minutos: 360 })).toBe(true);
    expect(esHoraPunta({ diaSemana: 3, minutos: 599 })).toBe(true);
    expect(esHoraPunta({ diaSemana: 3, minutos: 600 })).toBe(false);
    expect(esHoraPunta({ diaSemana: 5, minutos: 1020 })).toBe(true);
    expect(esHoraPunta({ diaSemana: 5, minutos: 1200 })).toBe(false);
    expect(esHoraPunta({ diaSemana: 6, minutos: 480 })).toBe(false);
    expect(esHoraPunta({ diaSemana: 0, minutos: 480 })).toBe(false);
  });

  it("repetida en 7 días en el mismo equipo: 1 - Crítico y aviso a mantenimiento; otro equipo o hace 8 días, no", () => {
    const equipo = { stop_id: ATOCHA, elemento: "ASCEN-03-C" };
    const ahora = new Date("2026-12-14T10:30:00Z");
    const hace = (d: number) => new Date(ahora.getTime() - d * 86_400_000).toISOString();
    expect(repetidaEnSieteDias(equipo, ahora, [{ ...equipo, abierta_en: hace(3) }])).toBe(true);
    expect(repetidaEnSieteDias(equipo, ahora, [{ ...equipo, abierta_en: hace(8) }])).toBe(false);
    expect(repetidaEnSieteDias(equipo, ahora, [{ stop_id: ATOCHA, elemento: "ASCEN-02-C", abierta_en: hace(1) }])).toBe(false);
    const ef = efecto(equipo, modelo);
    const p = prioridad(camposA, ef, { momento: { diaSemana: 1, minutos: 11 * 60 }, repetida: true });
    expect(p.valor).toBe("1 - Crítico");
    expect(p.mantenimiento).toBe(true);
    expect(p.corto).toMatch(/repetida en 7 días → Crítico y aviso a mantenimiento/);
  });

  it("sin andén afectado, sin personas y sin riesgo, la prioridad es Moderado; con personas dentro, Alto", () => {
    const ef = efecto({ stop_id: ATOCHA, elemento: "ESCM-37" }, modelo);
    expect(ef.andenes_sin_acceso).toEqual([]);
    expect(prioridad({ personas_dentro: "no", estado: "hace ruido" }, ef).valor).toBe("3 - Moderado");
    expect(prioridad({ personas_dentro: "si", estado: "parado" }, ef).valor).toBe("2 - Alto");
    expect(prioridad({ personas_dentro: "no", estado: "sale humo del motor" }, ef).valor).toBe("2 - Alto");
  });
});

describe("comprobarAveria", () => {
  it("con la llamada del escenario A: estación y código ok, andén ok (supuesto) y pregunta si hay alguien dentro", () => {
    const r = comprobarAveria(camposA, horario, inventario, []);
    const por = Object.fromEntries(r.comprobaciones.map((c) => [c.campo, c]));
    expect(por.estacion?.estado).toBe("ok");
    expect(por.elemento?.valor).toBe("ASCEN-03-C");
    expect(por.anden?.estado).toBe("ok");
    expect(por.duplicado?.estado).toBe("ok");
    expect(por.personas_dentro?.estado).toBe("duda");
    expect(por.personas_dentro?.opciones).toEqual(["Sí", "No"]);
  });

  it("una segunda llamada por el ASCEN-03-C no crea otra avería", () => {
    const abierta = { id: "AV-1", stop_id: ATOCHA, elemento: "ASCEN-03-C", abierta_en: "2026-12-14T06:41:00Z", cerrada_en: null };
    const r = comprobarAveria(camposA, horario, inventario, [abierta]);
    expect(r.duplicada_de).toBe("AV-1");
    expect(r.comprobaciones.find((c) => c.campo === "duplicado")?.estado).toBe("error");
  });

  it("la confianza baja del modelo convierte el campo en duda", () => {
    const campos = { ...camposA, confianza: { ...camposA.confianza, estacion: 0.3 } };
    expect(comprobarAveria(campos, horario, inventario, []).comprobaciones.find((c) => c.campo === "estacion")?.estado).toBe("duda");
  });
});

describe("planAlternativo y llegare (GTFS real del lunes 14/12)", () => {
  const averiaA = { stop_id: ATOCHA, elemento: "ASCEN-03-C", cerrada_en: null };

  it("el tren habitual de Marta es la C-4 de las 7:55 en Parla, accesible, y llega a Atocha a las 8:23 por la vía 6", () => {
    const t = trenHabitual(marta, horario)!;
    expect(t.viaje.accesible).toBe(true);
    expect(t.llega).toBe(8 * 60 + 23);
    expect(andenesDelTrayecto(marta, horario, modelo).find((p) => p.momento === "llega")?.via).toBe(6);
  });

  it("Marta sigue hasta Sol (8:27) y vuelve en la C-3 de las 8:32: llega a Atocha a las 8:37 por la vía 7, +14 min", () => {
    const plan = planAlternativo(marta, [averiaA], horario, modelo, []);
    expect(plan.tipo).toBe("otro_tren");
    const [ida, vuelta] = plan.tramos;
    expect(ida).toMatchObject({ hasta: "Sol", llega: "8:27" });
    expect(vuelta).toMatchObject({ linea: "C-3", desde: "Sol", sale: "8:32", llega: "8:37", accesible: true, via_llegada: 7 });
    expect(plan.llegada).toBe("8:37");
    expect(plan.asistencia).toBe("Pedir asistencia");
    expect(plan.pasos.join(" ")).toMatch(/vía 7/);
    const t = trenHabitual(marta, horario)!;
    const ll = llegare(plan, { viaje: t.viaje.id, llega: "8:23" });
    expect(ll.minutos_de_mas).toBe(14);
    expect(ll.texto).toBe("Sí. A las 8:37, 14 minutos más tarde.");
  });

  it("nunca usa la C-4 de las 8:29 desde Sol (solo 2 min para cambiar) ni un tren no accesible", () => {
    const plan = planAlternativo(marta, [averiaA], horario, modelo, []);
    expect(plan.tramos.some((t) => t.desde === "Sol" && t.sale === "8:29")).toBe(false);
    expect(plan.tramos.every((t) => t.accesible === true)).toBe(true);
    expect(plan.descartes.some((d) => d.includes("8:29") && d.includes("2 min"))).toBe(true);
  });

  it("con una avería abierta en Sol, el plan no pasa por allí y ofrece asistencia", () => {
    const enSol = { stop_id: SOL, elemento: modelo.estaciones.find((e) => e.stop_id === SOL)!.ascensores[0]!.id, cerrada_en: null };
    const plan = planAlternativo(marta, [averiaA, enSol], horario, modelo, []);
    expect(plan.tramos.some((t) => t.desde === "Sol" || t.hasta === "Sol")).toBe(false);
    expect(plan.asistencia).toBe("Pedir asistencia");
    expect(plan.pasos.join(" ")).toMatch(/asistencia/);
    expect(plan.descartes.join(" ")).toMatch(/Sol: tiene un ascensor averiado/);
  });

  it("un aviso oficial de Renfe en Sol cuenta como avería", () => {
    const plan = planAlternativo(marta, [averiaA], horario, modelo, [{ stop_id: SOL, texto: "ASCENSOR 3 FUERA DE SERVICIO" }]);
    expect(plan.tramos.some((t) => t.desde === "Sol")).toBe(false);
  });

  it("sin averías, el plan es el de siempre", () => {
    const plan = planAlternativo(marta, [], horario, modelo, []);
    expect(plan.tipo).toBe("sin_cambios");
    expect(plan.llegada).toBe("8:23");
  });

  it("llegare suma el retraso de trip_updates del tren del plan", () => {
    const plan = planAlternativo(marta, [averiaA], horario, modelo, []);
    const ll = llegare(plan, { viaje: "x", llega: "8:23" }, { [plan.tramos[1]!.viaje]: 180 });
    expect(ll).toMatchObject({ llegada: "8:40", minutos_de_mas: 17, retraso_min: 3 });
  });
});

describe("viajerosAfectados", () => {
  const ef = efecto({ stop_id: ATOCHA, elemento: "ASCEN-03-C" }, modelo);
  const averia = { id: "AV-1", stop_id: ATOCHA, elemento: "ASCEN-03-C", tipo: "Ascensor", efecto: ef };
  const conAndenes = trayectos.map((t) => ({ ...t, andenes: andenesDelTrayecto(t, horario, modelo) }));
  const ahora = 7 * 60 + 41;

  it("avisa a quien llega por la vía 6 (dos perfiles) y no a quien llega por la vía 7 (C-3 desde Aranjuez y desde Sol)", () => {
    const avisos = viajerosAfectados(averia, conAndenes, ahora);
    const ids = avisos.map((a) => a.trayecto_id).sort();
    expect(ids).toEqual(["getafe", "marta", "villaverde"]);
    expect(ids).not.toContain("aranjuez");
    expect(avisos.find((a) => a.trayecto_id === "villaverde")?.perfil).toBe("evito escaleras");
  });

  it("el aviso sale 8 min antes de salir de casa, o en el momento si ya es más tarde; uno por avería y trayecto", () => {
    const ya = new Set<string>();
    const avisos = viajerosAfectados(averia, conAndenes, ahora, ya);
    expect(avisos.find((a) => a.trayecto_id === "marta")?.hora).toBe("7:41");
    expect(avisos.find((a) => a.trayecto_id === "getafe")?.hora).toBe("7:53");
    expect(avisos.find((a) => a.trayecto_id === "villaverde")?.hora).toBe("8:06");
    expect(viajerosAfectados(averia, conAndenes, ahora, ya)).toEqual([]);
  });

  it("una escalera solo avisa a quien evita escaleras", () => {
    const esc = { id: "AV-2", stop_id: ATOCHA, elemento: "ESCM-37", tipo: "Escaleras mecánicas", efecto: efecto({ stop_id: ATOCHA, elemento: "ESCM-37" }, modelo), conecta: inventario.find((e) => e.codigo === "ESCM-37")?.conecta };
    expect(viajerosAfectados(esc, conAndenes, ahora).map((a) => a.trayecto_id)).toEqual(["getafe", "villaverde"]);
  });
});

describe("cierre y estado", () => {
  const abierta = { id: "AV-1", stop_id: ATOCHA, elemento: "ASCEN-03-C", abierta_en: "2026-12-14T06:41:00Z", actualizada_en: "2026-12-14T06:41:00Z", cerrada_en: null };

  it("la llamada «el 3 ya funciona» se reconoce como cierre de la avería del ASCEN-03-C", () => {
    expect(esLlamadaDeCierre("El 3 ya funciona.")).toBe(true);
    expect(esLlamadaDeCierre("El ascensor 3 no funciona")).toBe(false);
    const campos = interpretarRespuesta(guardadas[1]!.respuesta);
    expect(campos.tipo_llamada).toBe("cierre");
    const r = averiaACerrar(campos, horario, inventario, [abierta]);
    expect(r).toMatchObject({ estado: "ok", averia_id: "AV-1" });
  });

  it("estadoAveria: abierta, requiere_revision tras 24 h sin cambios, cerrada", () => {
    expect(estadoAveria(abierta, new Date("2026-12-14T12:00:00Z"))).toBe("abierta");
    expect(estadoAveria(abierta, new Date("2026-12-15T07:00:00Z"))).toBe("requiere_revision");
    expect(estadoAveria({ ...abierta, cerrada_en: "2026-12-14T10:20:00Z" }, new Date("2026-12-15T07:00:00Z"))).toBe("cerrada");
  });
});

describe("cargarHorario", () => {
  it("recorta espacios del GTFS de Renfe y se queda con los viajes de Madrid del día", () => {
    const h = cargarHorario({
      stops: "stop_id,stop_name,stop_lat,stop_lon,wheelchair_boarding   \n37012,Parla   ,40.24,-3.76,1  \n18000,Madrid-Atocha Cercanías,40.40,-3.68,1\n99999,Otra,1,1,2\n",
      routes: "route_id,route_short_name,route_long_name,route_type\n10T0015C4b  ,C4b  ,Parla-Colmenar,2\n40T0001C1  ,C1  ,Valencia,2\n",
      trips: "route_id,service_id,trip_id,trip_headsign,wheelchair_accessible\n10T0015C4b,1047L,T1,   ,1\n10T0015C4b,1048M,T2,   ,1\n40T0001C1,1047L,T3,   ,2\n",
      calendar: "service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\n1047L,1,0,0,0,0,0,0,20261214,20261214\n1048M,0,1,0,0,0,0,0,20261215,20261215\n",
      stopTimes: ["trip_id,arrival_time,departure_time,stop_id,stop_sequence  ", "T1,07:55:00,07:55:00,37012,001", "T1,08:23:00,08:24:00,18000,002", "T2,07:55:00,07:55:00,37012,001", "T3,07:00:00,07:00:00,99999,001"],
    }, "2026-12-14");
    expect(h.viajes).toHaveLength(1);
    expect(h.viajes[0]).toMatchObject({ id: "T1", linea: "C4b", accesible: true, paradas: [["37012", 475, 475], ["18000", 503, 504]] });
    expect(Object.keys(h.paradas).sort()).toEqual(["18000", "37012"]);
    expect(h.paradas["37012"]?.nombre).toBe("Parla");
    expect(h.rutas["10T0015C4b"]?.paradas).toEqual(["37012", "18000"]);
  });

  it("el horario guardado del 14/12 tiene los viajes de Madrid con su accesibilidad", () => {
    expect(horario.fecha).toBe("2026-12-14");
    expect(horario.viajes.length).toBeGreaterThan(1000);
    expect(horario.viajes.some((v) => v.accesible === false)).toBe(true);
  });
});

describe("modelo de estaciones", () => {
  it("la versión vigente cumple el esquema", () => {
    expect(modelo.version).toMatch(/^v\d+/);
    expect(modelo.estaciones.map((e) => e.stop_id)).toEqual(expect.arrayContaining([ATOCHA, SOL]));
  });

  it("un modelo que no cumple da un error claro, con la versión y el campo", () => {
    const malo = { version: "v9", estaciones: [{ stop_id: "18000", nombre: "Atocha", niveles: [{ id: "calle", tipo: "calle", nombre: "Calle" }], ascensores: [{ id: "ASCEN-03-C", conecta: ["calle", "anden-6"] }] }] };
    expect(() => validarModeloEstaciones(malo)).toThrow(/datos\/estaciones\.json \(v9\).*ascensores\.0\.conecta\.1.*anden-6/);
    expect(() => validarModeloEstaciones({ version: "v1" })).toThrow(/estaciones/);
  });
});

describe("trayecto sin hora de tren", () => {
  it("con la vía de llegada (Aranjuez, C-3, vía 7), comprueba ese andén: con el ASCEN-03-C averiado sigue teniendo camino", () => {
    const aranjuez = trayectos.find((t) => t.id === "aranjuez")!;
    const plan = planAlternativo(aranjuez, [{ stop_id: "18000", elemento: "ASCEN-03-C" }], horario, modelo, []);
    expect(plan.tipo).toBe("sin_cambios");
    expect(plan.pasos[0]).toMatch(/vía 7/);
  });
});

describe("datos del plan", () => {
  const marta = trayectos.find((t) => t.id === "marta")!;
  const h = horario;
  const m = modelo;

  it("con IRIS consultado, cada ascensor dice que está en servicio, que lo confirma IRIS y a qué hora", () => {
    const plan = planAlternativo(marta, [{ stop_id: "18000", elemento: "ASCEN-03-C" }], h, m, [], { irisConsultado: "7:41" });
    const ascensores = (plan.datos ?? []).filter((d) => d.texto.startsWith("Ascensor"));
    expect(ascensores.length).toBeGreaterThan(0);
    expect(ascensores.at(-1)!.texto).toMatch(/^Ascensor de la vía 7 \(.+\) · en servicio · confirmado en IRIS · 7:41$/);
  });

  it("sin consulta a IRIS, el ascensor sale como «sin confirmar» y no como confirmado", () => {
    const plan = planAlternativo(marta, [{ stop_id: "18000", elemento: "ASCEN-03-C" }], h, m, []);
    const ascensores = (plan.datos ?? []).filter((d) => d.texto.startsWith("Ascensor"));
    expect(ascensores.every((d) => !d.confirmado && d.texto.endsWith("sin confirmar"))).toBe(true);
  });
});
