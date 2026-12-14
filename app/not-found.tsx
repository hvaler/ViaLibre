import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main id="contenido" className="vl" style={{ padding: 32, alignItems: "flex-start", gap: 16 }}>
      <h1 className="h1">Esta pantalla no existe</h1>
      <p>La maqueta tiene dos puntos de entrada:</p>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link className="btn btn-p" href="/cau">
          Centro de control · avería en curso
        </Link>
        <Link className="btn btn-s" href="/">
          App de la viajera
        </Link>
      </p>
    </main>
  );
}
