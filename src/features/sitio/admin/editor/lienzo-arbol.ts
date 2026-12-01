import {
	TIPOS_EN_COLUMNA,
	bloqueEnColumnaSchema,
	bloqueSchema,
	nuevoId,
	type BloqueEntrada,
	type TipoBloque,
} from "@redvida/bloques"

/**
 * Operaciones puras sobre el árbol de bloques de una página: la raíz y, dentro de cada
 * sección, sus columnas. Las usa el lienzo del editor para arrastrar, mover, duplicar y quitar
 * bloques en cualquier nivel sin que cada componente sepa dónde vive el bloque.
 *
 * Un CONTENEDOR es la raíz (`RAIZ`) o el id de una columna (los ids son únicos en la página).
 */

type Seccion = Extract<BloqueEntrada, { tipo: "seccion" }>
type Columna = NonNullable<Seccion["columnas"]>[number]
export type EntradaEnColumna = NonNullable<Columna["bloques"]>[number]

export const RAIZ = "raiz"

/** A dónde va un bloque: contenedor y posición de inserción en la lista ACTUAL (antes de quitarlo). */
export interface Destino {
	contenedor: string
	indice: number
}

export interface Ubicacion extends Destino {
	/** Si vive en una columna: la sección (id e índice en la raíz) y el número de columna. */
	seccionId?: string
	seccionIndice?: number
	columnaIndice?: number
}

/** ¿Este tipo de bloque puede vivir en ese contenedor? La portada y las secciones solo en la raíz. */
export function cabeEn(tipo: TipoBloque, contenedor: string): boolean {
	return contenedor === RAIZ || (TIPOS_EN_COLUMNA as readonly string[]).includes(tipo)
}

export function ubicar(bloques: BloqueEntrada[], id: string): Ubicacion | null {
	for (let i = 0; i < bloques.length; i++) {
		const b = bloques[i]!
		if (b.id === id) return { contenedor: RAIZ, indice: i }
		if (b.tipo !== "seccion") continue
		const columnas = b.columnas ?? []
		for (let j = 0; j < columnas.length; j++) {
			const k = (columnas[j]!.bloques ?? []).findIndex((h) => h.id === id)
			if (k >= 0)
				return {
					contenedor: columnas[j]!.id,
					indice: k,
					seccionId: b.id,
					seccionIndice: i,
					columnaIndice: j,
				}
		}
	}
	return null
}

export function buscar(bloques: BloqueEntrada[], id: string): BloqueEntrada | null {
	const u = ubicar(bloques, id)
	if (!u) return null
	return listaDe(bloques, u.contenedor)?.[u.indice] ?? null
}

/** La lista de bloques de un contenedor (la raíz o una columna), o null si ya no existe. */
export function listaDe(bloques: BloqueEntrada[], contenedor: string): BloqueEntrada[] | null {
	if (contenedor === RAIZ) return bloques
	for (const b of bloques) {
		if (b.tipo !== "seccion") continue
		const col = (b.columnas ?? []).find((c) => c.id === contenedor)
		if (col) return (col.bloques ?? []) as BloqueEntrada[]
	}
	return null
}

/** Copia del árbol con la lista de un contenedor transformada (inmutable). */
function conLista(
	bloques: BloqueEntrada[],
	contenedor: string,
	f: (lista: BloqueEntrada[]) => BloqueEntrada[],
): BloqueEntrada[] {
	if (contenedor === RAIZ) return f(bloques)
	return bloques.map((b) => {
		if (b.tipo !== "seccion" || !(b.columnas ?? []).some((c) => c.id === contenedor)) return b
		return {
			...b,
			columnas: (b.columnas ?? []).map((c) =>
				c.id === contenedor
					? { ...c, bloques: f((c.bloques ?? []) as BloqueEntrada[]) as EntradaEnColumna[] }
					: c,
			),
		}
	})
}

export function reemplazar(
	bloques: BloqueEntrada[],
	id: string,
	nuevo: BloqueEntrada,
): BloqueEntrada[] {
	const u = ubicar(bloques, id)
	if (!u) return bloques
	return conLista(bloques, u.contenedor, (l) => l.map((x, i) => (i === u.indice ? nuevo : x)))
}

export function quitar(
	bloques: BloqueEntrada[],
	id: string,
): { bloques: BloqueEntrada[]; quitado: BloqueEntrada; ubicacion: Ubicacion } | null {
	const u = ubicar(bloques, id)
	const quitado = u ? listaDe(bloques, u.contenedor)?.[u.indice] : undefined
	if (!u || !quitado) return null
	return {
		bloques: conLista(bloques, u.contenedor, (l) => l.filter((_, i) => i !== u.indice)),
		quitado,
		ubicacion: u,
	}
}

/**
 * Inserta en el destino. Si el contenedor ya no existe (se quitó la columna) o el tipo no cabe
 * ahí, el bloque va al final de la raíz: nada se pierde.
 */
export function insertar(
	bloques: BloqueEntrada[],
	destino: Destino,
	bloque: BloqueEntrada,
): BloqueEntrada[] {
	const lista = listaDe(bloques, destino.contenedor)
	if (!lista || !cabeEn(bloque.tipo, destino.contenedor)) return [...bloques, bloque]
	const i = Math.max(0, Math.min(destino.indice, lista.length))
	return conLista(bloques, destino.contenedor, (l) => [...l.slice(0, i), bloque, ...l.slice(i)])
}

/** ¿Soltar ahí lo dejaría exactamente donde está? */
export function esMismoLugar(bloques: BloqueEntrada[], id: string, destino: Destino): boolean {
	const u = ubicar(bloques, id)
	return (
		!!u &&
		u.contenedor === destino.contenedor &&
		(destino.indice === u.indice || destino.indice === u.indice + 1)
	)
}

/** Mueve un bloque a otro lugar (otra posición, otra columna, a la raíz). null si no es válido. */
export function moverBloque(
	bloques: BloqueEntrada[],
	id: string,
	destino: Destino,
): BloqueEntrada[] | null {
	const r = quitar(bloques, id)
	if (!r || !cabeEn(r.quitado.tipo, destino.contenedor) || !listaDe(bloques, destino.contenedor))
		return null
	if (esMismoLugar(bloques, id, destino)) return null
	// El índice se dio sobre la lista con el bloque aún dentro: al quitarlo, lo de abajo sube uno.
	const indice =
		r.ubicacion.contenedor === destino.contenedor && r.ubicacion.indice < destino.indice
			? destino.indice - 1
			: destino.indice
	return insertar(r.bloques, { contenedor: destino.contenedor, indice }, r.quitado)
}

/** Copia profunda con ids nuevos en el bloque y en todo lo que trae dentro (cada id es `key`). */
export function clonar<T extends BloqueEntrada>(b: T): T {
	return JSON.parse(JSON.stringify(b), (k, v) =>
		k === "id" && typeof v === "string" ? nuevoId() : v,
	) as T
}

export function duplicar(
	bloques: BloqueEntrada[],
	id: string,
): { bloques: BloqueEntrada[]; copia: BloqueEntrada } | null {
	const u = ubicar(bloques, id)
	const original = u ? listaDe(bloques, u.contenedor)?.[u.indice] : undefined
	if (!u || !original) return null
	const copia = clonar(original)
	return {
		bloques: insertar(bloques, { contenedor: u.contenedor, indice: u.indice + 1 }, copia),
		copia,
	}
}

/** Nombre corto de una sección para los menús: su título o su lugar en la página. */
export function nombreSeccion(s: Seccion, indice: number): string {
	return s.titulo?.trim() ? `«${s.titulo.trim()}»` : `Columnas (bloque ${indice + 1})`
}

/** Lugares a los que se puede mandar un bloque desde el menú «Mover a…» (al final de cada uno). */
export function destinosPara(
	bloques: BloqueEntrada[],
	id: string,
): Array<{ clave: string; etiqueta: string; destino: Destino }> {
	const u = ubicar(bloques, id)
	const bloque = buscar(bloques, id)
	if (!u || !bloque) return []
	const lista: Array<{ clave: string; etiqueta: string; destino: Destino }> = []
	if (u.contenedor !== RAIZ && u.seccionIndice !== undefined) {
		lista.push({
			clave: "raiz-debajo",
			etiqueta: "Fuera de las columnas (debajo de la sección)",
			destino: { contenedor: RAIZ, indice: u.seccionIndice + 1 },
		})
	}
	if (!cabeEn(bloque.tipo, "columna")) return lista
	bloques.forEach((s, i) => {
		if (s.tipo !== "seccion") return
		const columnas = s.columnas ?? []
		columnas.forEach((c, j) => {
			if (c.id === u.contenedor) return
			lista.push({
				clave: c.id,
				etiqueta: `${nombreSeccion(s, i)} › Columna ${j + 1}`,
				destino: { contenedor: c.id, indice: (c.bloques ?? []).length },
			})
		})
	})
	return lista
}

/** El primer bloque que no pasa la validación (primero los de las columnas de cada sección). */
export function primerIncompleto(bloques: BloqueEntrada[]): string | null {
	for (const b of bloques) {
		if (b.tipo === "seccion") {
			for (const c of b.columnas ?? [])
				for (const h of c.bloques ?? [])
					if (!bloqueEnColumnaSchema.safeParse(h).success) return h.id
		}
		if (!bloqueSchema.safeParse(b).success) return b.id
	}
	return null
}
