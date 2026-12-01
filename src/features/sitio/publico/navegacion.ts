import type { NodoMenu } from "@redvida/bloques"

/** "/campanas/universidades-2026/" → "campanas/universidades-2026". */
export function rutaDePath(pathname: string): string {
	let p = pathname
	try {
		p = decodeURI(pathname)
	} catch {
		/* URL con % mal formados: se usa tal cual y la API responderá 404 */
	}
	return p.replace(/^\/+|\/+$/g, "")
}

/** Ruta de una página del constructor → href del sitio. La de inicio vive en "/". */
export function hrefDeRuta(ruta: string): string {
	return `/${ruta.split("/").filter(Boolean).map(encodeURIComponent).join("/")}`
}

/** ¿La ruta actual está dentro de ese nodo del menú? */
export function dentroDe(n: NodoMenu, rutaActual: string): boolean {
	return rutaActual === n.ruta || (n.ruta !== "" && rutaActual.startsWith(`${n.ruta}/`))
}

/** Raíz de la sección (primer nivel del menú) a la que pertenece la ruta, si tiene subpáginas. */
export function seccionDe(menu: NodoMenu[], ruta: string): NodoMenu | null {
	const raiz = menu.find((n) => n.ruta !== "" && dentroDe(n, ruta))
	return raiz && raiz.hijos.length > 0 ? raiz : null
}
