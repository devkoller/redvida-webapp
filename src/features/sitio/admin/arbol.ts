import type { Pagina } from "./tipos"

export interface NodoPagina {
	pagina: Pagina
	nivel: number
	hijos: NodoPagina[]
}

/** Lista plana (como la manda la API) → árbol ordenado por `orden`. */
export function construirArbol(paginas: Pagina[]): NodoPagina[] {
	const porPadre = new Map<number | null, Pagina[]>()
	for (const p of paginas) porPadre.set(p.padreId, [...(porPadre.get(p.padreId) ?? []), p])
	const armar = (padreId: number | null, nivel: number, vistos: Set<number>): NodoPagina[] =>
		(porPadre.get(padreId) ?? [])
			.filter((p) => !vistos.has(p.id))
			.sort((a, b) => a.orden - b.orden || a.id - b.id)
			.map((p) => ({ pagina: p, nivel, hijos: armar(p.id, nivel + 1, new Set([...vistos, p.id])) }))
	return armar(null, 1, new Set())
}

/** Recorrido en orden de menú (padre, luego sus hijas), con el nivel de cada una. */
export function aplanar(arbol: NodoPagina[]): NodoPagina[] {
	return arbol.flatMap((n) => [n, ...aplanar(n.hijos)])
}

/** IDs de la página y todas sus descendientes (no pueden ser su nuevo padre). */
export function subarbol(arbol: NodoPagina[], id: number): Set<number> {
	const nodo = aplanar(arbol).find((n) => n.pagina.id === id)
	return new Set(nodo ? aplanar([nodo]).map((n) => n.pagina.id) : [id])
}
