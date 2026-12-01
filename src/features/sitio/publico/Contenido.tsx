import type { PaginaPublica } from "@redvida/bloques"
import { PaginaMicrositio } from "@redvida/bloques/react"
// Worker del visor de PDF (pdf.js), servido desde este mismo origen.
import pdfWorker from "@redvida/bloques/pdf.worker.mjs?url"

import "@/features/sitio/tema.css"
import { urlArchivo } from "./api"
import { EnlaceInternoBloques } from "./EnlaceSitio"
import { hrefDeRuta } from "./navegacion"

/** Los bloques de una página publicada, con las URL y enlaces del sitio público. */
export function ContenidoPagina({ pagina }: { pagina: PaginaPublica }) {
	return (
		<PaginaMicrositio
			pagina={pagina}
			encabezado={false}
			urlArchivo={(a, modo) => urlArchivo(a, modo)}
			pdfWorker={pdfWorker}
			hrefPagina={(p) => hrefDeRuta(p.ruta)}
			EnlaceInterno={EnlaceInternoBloques}
		/>
	)
}

/** ¿La página abre con portada? Entonces no lleva la banda de título: la portada ya lo es. */
export function abreConPortada(pagina: PaginaPublica): boolean {
	const primero = pagina.bloques[0]
	return primero?.tipo === "hero" || (primero?.tipo === "imagen" && primero.ancho === "completo")
}
