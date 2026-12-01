import { useRouter } from "@tanstack/react-router"
import { Suspense, lazy, useEffect, useRef } from "react"
import type { NodoMenu, PaginaPublica } from "@redvida/bloques"

import fetchApi from "@/api/fetchApi"
import { esRedireccion, usePaginaPublica, useSitioPublico } from "./api"
import { Cabecera } from "./Cabecera"
import { abreConPortada, ContenidoPagina } from "./Contenido"
import { CargandoPagina, ErrorPagina, PaginaNoEncontrada } from "./Estados"
import { fechaLegible, ponerMeta } from "./meta"
import { NavSeccion } from "./NavSeccion"
import { Compartir } from "./Compartir"
import { urlArchivo } from "./api"
import { fechaNoticia } from "@redvida/bloques/react"
import { hrefDeRuta, seccionDe } from "./navegacion"

/**
 * Una página del constructor (ruta comodín del sitio público). Portada de `sia-web`.
 *
 *  - Si la API responde con una redirección (página renombrada o movida), se REEMPLAZA la URL.
 *  - Una página que abre con portada va sin banda de título: la portada ya es el título.
 *  - Las demás llevan la banda (migas + título) y, si su sección tiene subpáginas, la
 *    navegación "En esta sección" a un lado (abajo en celular).
 */
export function VistaPagina({ ruta }: { ruta: string }) {
	const router = useRouter()
	const consulta = usePaginaPublica(ruta)
	const { data: sitio } = useSitioPublico()
	const datos = consulta.data

	useEffect(() => {
		if (datos && esRedireccion(datos)) router.history.replace(hrefDeRuta(datos.redirect))
	}, [datos, router])

	if (consulta.isPending || (datos && esRedireccion(datos))) return <CargandoPagina />
	if (consulta.isError) {
		if (consulta.error.status === 404) return <NoEncontradaConTitulo />
		return <ErrorPagina onReintentar={() => consulta.refetch()} />
	}
	return (
		<PaginaLista
			pagina={datos as PaginaPublica}
			menu={sitio?.menu ?? []}
			nombreSitio={sitio?.sitio.nombre ?? "RedVida"}
		/>
	)
}

function NoEncontradaConTitulo() {
	useEffect(() => {
		ponerMeta("Página no encontrada · RedVida")
	}, [])
	return <PaginaNoEncontrada />
}

// La landing con escena 3D pesa (three.js): solo se descarga si la página la usa.
const PaginaNarrativa = lazy(() => import("@/features/narrativa"))

export function PaginaLista({
	pagina,
	menu,
	nombreSitio,
}: {
	pagina: PaginaPublica
	menu: NodoMenu[]
	nombreSitio: string
}) {
	const foco = useRef<HTMLDivElement>(null)

	// Título de la pestaña, descripción y foco al cambiar de página (lectores de pantalla).
	useEffect(() => {
		ponerMeta(
			pagina.ruta === "" ? pagina.titulo : `${pagina.titulo} · ${nombreSitio}`,
			pagina.descripcion ?? null,
		)
		foco.current?.focus({ preventScroll: true })
	}, [pagina, nombreSitio])

	// Plantilla «Escena 3D»: los bloques son los textos de las escenas, sobre el fondo animado.
	if (pagina.plantilla === "narrativa") {
		return (
			<div ref={foco} tabIndex={-1} className="outline-none">
				<h1 className="sr-only">{pagina.titulo}</h1>
				<Suspense fallback={<CargandoPagina />}>
					<PaginaNarrativa pagina={pagina} />
				</Suspense>
			</div>
		)
	}

	if (abreConPortada(pagina)) {
		return (
			<div
				ref={foco}
				tabIndex={-1}
				className="sitio-pagina mx-auto max-w-6xl px-4 pt-6 pb-16 outline-none sm:px-6"
			>
				{/* La portada ya es el título visual; el h1 existe para lectores de pantalla y buscadores. */}
				<h1 className="sr-only">{pagina.titulo}</h1>
				<ContenidoPagina pagina={pagina} />
			</div>
		)
	}

	if (pagina.plantilla === "noticia") return <Noticia pagina={pagina} foco={foco} />

	const seccion = seccionDe(menu, pagina.ruta)
	const fecha = fechaLegible(pagina.publicadaEn)
	return (
		<div ref={foco} tabIndex={-1} className="pb-16 outline-none">
			<Cabecera
				titulo={pagina.titulo}
				migas={pagina.ancestros.map((a) => ({ href: hrefDeRuta(a.ruta), titulo: a.titulo }))}
				pie={fecha ? `Última actualización: ${fecha}` : undefined}
			>
				{pagina.descripcion && (
					<p className="mt-5 max-w-3xl text-lg opacity-90">{pagina.descripcion}</p>
				)}
			</Cabecera>
			<div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
				{seccion ? (
					<div className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
						<aside className="max-lg:order-last">
							<NavSeccion raiz={seccion} rutaActual={pagina.ruta} />
						</aside>
						<div className="sitio-pagina min-w-0">
							<ContenidoPagina pagina={pagina} />
						</div>
					</div>
				) : (
					<div className="sitio-pagina">
						<ContenidoPagina pagina={pagina} />
					</div>
				)}
			</div>
		</div>
	)
}

/**
 * Una noticia: banda con migas, título, «Por … · fecha» y la descripción breve; la portada;
 * el cuerpo (bloques libres: texto con imágenes, galerías, documentos…) y «Compartir».
 */
function Noticia({
	pagina,
	foco,
}: {
	pagina: PaginaPublica
	foco: React.RefObject<HTMLDivElement | null>
}) {
	useContarVista(pagina.id)
	const portada = pagina.imagenId ? pagina.archivos[pagina.imagenId] : undefined
	const fecha = fechaNoticia(pagina.fechaNota) ?? fechaLegible(pagina.publicadaEn)
	const linea = [pagina.firma ? `Por ${pagina.firma}` : null, fecha].filter(Boolean).join(" · ")
	return (
		<div ref={foco} tabIndex={-1} className="pb-16 outline-none">
			<Cabecera
				titulo={pagina.titulo}
				migas={pagina.ancestros.map((a) => ({ href: hrefDeRuta(a.ruta), titulo: a.titulo }))}
				pie={linea || undefined}
			>
				{pagina.descripcion && (
					<p className="mt-5 max-w-3xl text-lg opacity-90">{pagina.descripcion}</p>
				)}
			</Cabecera>
			<article className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
				{portada && (
					<figure className="mb-8 overflow-hidden rounded-xl">
						<img
							src={urlArchivo(portada, "ver")}
							alt={portada.altTexto ?? ""}
							width={portada.ancho ?? undefined}
							height={portada.alto ?? undefined}
							className="aspect-[1200/630] w-full object-cover"
						/>
					</figure>
				)}
				<div className="sitio-pagina">
					<ContenidoPagina pagina={pagina} />
				</div>
				<Compartir ruta={pagina.ruta} titulo={pagina.titulo} descripcion={pagina.descripcion} />
			</article>
		</div>
	)
}

/**
 * Cuenta la vista de una noticia (POST /sitio/vistas). Una vez por pestaña y noticia: recargar o
 * volver atrás no suma otra (el servidor además descarta la misma IP durante 30 minutos).
 */
function useContarVista(paginaId: number) {
	useEffect(() => {
		const clave = `redvida-vista-${paginaId}`
		try {
			if (sessionStorage.getItem(clave)) return
			sessionStorage.setItem(clave, "1")
		} catch {
			/* sin sessionStorage (modo privado estricto): se cuenta igual y el servidor deduplica */
		}
		fetchApi.post("/sitio/vistas", { paginaId }).catch(() => undefined)
	}, [paginaId])
}
