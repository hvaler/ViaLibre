"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Linea, Plan } from "@/lib/tipos";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Mapa del nuevo camino con Leaflet y teselas de OpenStreetMap. Los trazados son los `shapes` del GTFS de Renfe.
 * El mapa es un apoyo visual: la lista de pasos de debajo dice lo mismo en texto.
 */
export function MapaCamino({ mapa, lineas }: { mapa: Plan["mapa"]; lineas: Linea[] }) {
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vivo = true;
    let quitar: (() => void) | undefined;
    void import("leaflet").then((L) => {
      if (!vivo || !caja.current) return;
      // Con «reducir movimiento», el mapa no anima zoom, fundidos ni inercia.
      const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const m = L.map(caja.current, {
        scrollWheelZoom: false, zoomControl: true, attributionControl: true,
        zoomAnimation: !quieto, fadeAnimation: !quieto, markerZoomAnimation: !quieto, inertia: !quieto,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> (ODbL)',
      }).addTo(m);
      m.attributionControl.setPrefix(false);

      const limites = L.latLngBounds([]);
      for (const t of mapa.tramos) {
        const l = lineas.find((x) => x.id === t.linea);
        const color = l?.color ?? "#40474E";
        const trazo = L.polyline(t.puntos, {
          color,
          weight: t.estilo === "continua" ? 7 : 5,
          dashArray: t.estilo === "puntos" ? "2 9" : undefined,
          lineCap: "round",
          interactive: false,
        }).addTo(m);
        limites.extend(trazo.getBounds());
        // Etiqueta de línea a media altura del trazado (la C-4, larga) o a su lado (la C-3, corta, junto a Sol).
        const corto = t.puntos.length < 40;
        const medio = t.puntos[Math.floor(t.puntos.length / 2)];
        if (medio) {
          L.marker(medio, {
            interactive: false,
            keyboard: false,
            icon: L.divIcon({
              className: "",
              html: `<span class="etq-linea" style="background:${color};color:${l?.texto ?? "#FFFFFF"}">${esc(t.linea)}</span>`,
              iconSize: [44, 24],
              iconAnchor: corto ? [56, 12] : [22, 12],
            }),
          }).addTo(m);
        }
      }
      for (const s of mapa.estaciones) {
        L.circleMarker([s.lat, s.lon], {
          radius: s.ok ? 10 : 8,
          color: s.ok ? "#44846B" : "#0D0F12",
          weight: s.ok ? 4 : 3,
          fillColor: "#FFFFFF",
          fillOpacity: 1,
          interactive: false,
        }).addTo(m);
        L.marker([s.lat, s.lon], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "",
            html: `<span class="etq-mapa">${s.ok ? "✓ " : ""}${esc(s.nombre)}</span>`,
            iconSize: [0, 0],
            iconAnchor: s.ok ? [-14, -6] : [-12, 12],
          }),
        }).addTo(m);
        limites.extend([s.lat, s.lon]);
      }
      m.fitBounds(limites, { padding: [20, 20] });
      quitar = () => m.remove();
    });
    return () => {
      vivo = false;
      quitar?.();
    };
  }, [mapa, lineas]);

  // Región con nombre (no `img`): dentro están los botones de zoom y los enlaces de atribución de Leaflet.
  return <div ref={caja} className="mapa" role="region" aria-label={`Mapa del camino. ${mapa.descripcion}`} />;
}
