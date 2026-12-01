import {
	interpretarHref,
	PLANTILLAS_PAGINA,
	type Bloque,
	type PaginaPublica,
} from "@redvida/bloques"

import { urlArchivo } from "@/features/sitio/publico/api"
import { hrefDeRuta } from "@/features/sitio/publico/navegacion"
import type { Seccion } from "./guion"

/**
 * Pone los **textos del constructor** sobre el guion.
 *
 * La página «Más información» es una página del constructor con plantilla `narrativa`: sus 13
 * bloques son, en orden, los textos de las 13 escenas (`PLANTILLAS_PAGINA.narrativa`). La
 * estructura —qué escenas hay, de qué lado va el texto, cuánto dura cada una, dónde está la
 * esfera, el rótulo de capítulo y los íconos— vive en el guion, porque la escena 3D está
 * construida sobre ella.
 *
 * Cada escena toma el bloque de su posición **solo si es del tipo esperado**; si no (o si la
 * página no llegó), conserva el texto del guion. El servidor ya rechaza guardar una estructura
 * distinta, así que esto es defensa: el sitio nunca puede quedarse con huecos.
 *
 * El texto enriquecido llega como JSON de tiptap (lista blanca del paquete) y las secciones lo
 * pintan como HTML: aquí se serializa escapando todo el texto, con enlaces ya validados.
 */

type Nodo = {
	type: string
	text?: string
	marks?: { type: string; attrs?: { href?: string } }[]
	attrs?: Record<string, unknown>
	content?: Nodo[]
}

const escapar = (t: string) =>
	t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function hrefSeguro(href: string, pagina: PaginaPublica): string | null {
	const d = interpretarHref(href)
	if (!d) return null
	switch (d.tipo) {
		case "pagina": {
			const p = pagina.paginas[d.paginaId]
			return p ? hrefDeRuta(p.ruta) : null
		}
		case "archivo": {
			const a = pagina.archivos[d.archivoId]
			return a ? urlArchivo(a) : null
		}
		case "externo":
			return d.url
		case "ruta":
			return d.ruta
		case "correo":
			return `mailto:${d.correo}`
		case "telefono":
			return `tel:${d.telefono.replace(/[^+0-9]/g, "")}`
	}
}

function enLinea(nodos: Nodo[] | undefined, pagina: PaginaPublica): string {
	return (nodos ?? [])
		.map((n) => {
			if (n.type === "hardBreak") return "<br>"
			if (n.type !== "text") return ""
			let html = escapar(n.text ?? "")
			for (const m of n.marks ?? []) {
				if (m.type === "bold") html = `<strong>${html}</strong>`
				else if (m.type === "italic") html = `<em>${html}</em>`
				else if (m.type === "underline") html = `<u>${html}</u>`
				else if (m.type === "strike") html = `<s>${html}</s>`
				else if (m.type === "link") {
					const href = hrefSeguro(m.attrs?.href ?? "", pagina)
					if (href) {
						const externo = /^https?:/.test(href)
						html = `<a href="${escapar(href)}"${externo ? ' target="_blank" rel="noopener noreferrer"' : ""}>${html}</a>`
					}
				}
			}
			return html
		})
		.join("")
}

/** Nodos de bloque → HTML (párrafos, subtítulos h3/h4, listas, citas). Las imágenes se omiten. */
export function aHtml(nodos: Nodo[] | undefined, pagina: PaginaPublica): string {
	return (nodos ?? [])
		.map((n) => {
			switch (n.type) {
				case "paragraph":
					return n.content?.length ? `<p>${enLinea(n.content, pagina)}</p>` : ""
				case "heading": {
					const nivel = Number(n.attrs?.level) >= 4 ? 4 : 3
					return `<h${nivel}>${enLinea(n.content, pagina)}</h${nivel}>`
				}
				case "bulletList":
				case "orderedList": {
					const etiqueta = n.type === "bulletList" ? "ul" : "ol"
					return `<${etiqueta}>${(n.content ?? []).map((li) => `<li>${aHtml(li.content, pagina)}</li>`).join("")}</${etiqueta}>`
				}
				case "blockquote":
					return `<blockquote>${aHtml(n.content, pagina)}</blockquote>`
				default:
					return ""
			}
		})
		.join("")
}

const textoPlano = (nodos: Nodo[] | undefined): string =>
	(nodos ?? [])
		.map((n) => (n.type === "text" ? (n.text ?? "") : n.content ? textoPlano(n.content) : ""))
		.join("")

const parrafo = (t: string | undefined) => (t ? `<p>${escapar(t)}</p>` : undefined)

/** Enlace de un botón → URL para las secciones (rutas propias, externas, páginas o archivos). */
function urlDeEnlace(
	enlace: { tipo: string; [k: string]: unknown },
	pagina: PaginaPublica,
): string | undefined {
	if (enlace.tipo === "ruta") return String(enlace.ruta)
	if (enlace.tipo === "externo") return String(enlace.url)
	if (enlace.tipo === "pagina") {
		const p = pagina.paginas[Number(enlace.paginaId)]
		return p ? hrefDeRuta(p.ruta) : undefined
	}
	if (enlace.tipo === "archivo") {
		const a = pagina.archivos[Number(enlace.archivoId)]
		return a ? urlArchivo(a) : undefined
	}
	return undefined
}

/**
 * Texto con estructura: un subtítulo de nivel 2 es el título; lo que va antes del primer
 * subtítulo de nivel 3, la entrada; cada h3 abre un apartado. Para `requisitos`, la lista de
 * viñetas son los puntos y el párrafo que sigue, la nota.
 */
function desdeTexto(nodos: Nodo[], pagina: PaginaPublica, esLista: boolean) {
	let titulo: string | undefined
	const cuerpo = nodos.filter((n) => {
		if (!titulo && n.type === "heading" && Number(n.attrs?.level) === 2) {
			titulo = textoPlano(n.content)
			return false
		}
		return true
	})
	if (esLista) {
		const i = cuerpo.findIndex((n) => n.type === "bulletList" || n.type === "orderedList")
		const antes = i === -1 ? cuerpo : cuerpo.slice(0, i)
		const lista = i === -1 ? undefined : cuerpo[i]
		const despues = i === -1 ? [] : cuerpo.slice(i + 1)
		return {
			titulo,
			descripcion: aHtml(antes, pagina) || undefined,
			puntos: (lista?.content ?? []).map((li) => aHtml(li.content, pagina)),
			nota: textoPlano(despues).trim() || undefined,
		}
	}
	const entrada: Nodo[] = []
	const apartados: { subtitulo: string; nodos: Nodo[] }[] = []
	for (const n of cuerpo) {
		if (n.type === "heading" && Number(n.attrs?.level) === 3)
			apartados.push({ subtitulo: textoPlano(n.content), nodos: [] })
		else if (apartados.length) apartados[apartados.length - 1]!.nodos.push(n)
		else entrada.push(n)
	}
	return {
		titulo,
		entrada: aHtml(entrada, pagina) || undefined,
		apartados: apartados.map((a) => ({ subtitulo: a.subtitulo, texto: aHtml(a.nodos, pagina) })),
	}
}

/** Contenido de la sección a partir del bloque (ya del tipo esperado). */
function contenidoDesde(
	seccion: Seccion,
	b: Bloque,
	pagina: PaginaPublica,
): Record<string, unknown> {
	const previo = seccion.contenido
	switch (b.tipo) {
		case "hero": {
			const accion = b.acciones[0]
			return {
				...previo,
				antetitulo: b.antetitulo,
				titulo: b.titulo,
				subtitulo: parrafo(b.subtitulo),
				cta_texto: accion?.texto,
				cta_url: accion ? urlDeEnlace(accion.enlace, pagina) : undefined,
				nota: b.nota,
			}
		}
		case "titulo":
			// manifiesto: texto + pie · cierre: título + texto
			return seccion.tipo === "manifiesto"
				? { ...previo, texto: parrafo(b.texto), pie: parrafo(b.subtitulo) }
				: { ...previo, titulo: b.texto, texto: parrafo(b.subtitulo) }
		case "texto":
			return {
				...previo,
				...desdeTexto(
					(b.contenido as unknown as { content: Nodo[] }).content ?? [],
					pagina,
					seccion.tipo === "lista",
				),
			}
		case "cifras":
			return {
				...previo,
				titulo: b.titulo,
				descripcion: parrafo(b.subtitulo),
				// El ícono es del guion (decorativo): se conserva por posición.
				cifras: b.elementos.map((c, i) => ({
					valor: c.valor,
					etiqueta: c.etiqueta,
					icono: previo.cifras?.[i]?.icono,
				})),
			}
		case "cronologia":
			return {
				...previo,
				titulo: b.titulo,
				descripcion: parrafo(b.subtitulo),
				pasos: b.elementos.map((e, i) => ({
					titulo: e.titulo,
					texto: parrafo(e.texto),
					icono: previo.pasos?.[i]?.icono,
				})),
			}
		case "acordeon":
			return {
				...previo,
				titulo: b.titulo,
				tarjetas: b.elementos.map((e, i) => ({
					titulo: e.titulo,
					texto: aHtml((e.contenido as unknown as { content: Nodo[] }).content, pagina),
					icono: previo.tarjetas?.[i]?.icono,
				})),
			}
		case "destacado":
			return {
				...previo,
				titulo: b.titulo,
				texto: parrafo(b.texto),
				cta_texto: b.boton?.texto,
				cta_url: b.boton ? urlDeEnlace(b.boton.enlace, pagina) : undefined,
				nota: b.nota,
			}
		default:
			return previo
	}
}

export function aplicarConstructor(
	guion: Seccion[],
	pagina: PaginaPublica | null | undefined,
): Seccion[] {
	if (!pagina) return guion
	const escenas = PLANTILLAS_PAGINA.narrativa.escenas
	return guion.map((seccion) => {
		const i = escenas.findIndex((e) => e.clave === seccion.id)
		const bloque = i === -1 ? undefined : pagina.bloques[i]
		if (!bloque || bloque.tipo !== escenas[i]!.tipo) return seccion
		return { ...seccion, contenido: contenidoDesde(seccion, bloque, pagina) }
	})
}
