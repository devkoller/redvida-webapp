import type { ArchivoPublico, PaginaPublica } from "@redvida/bloques"
import { PaginaMicrositio } from "@redvida/bloques/react"
import "@/features/sitio/tema.css"
// Worker del visor de PDF (pdf.js); si no puede cargarlo, pdf.js lo corre en el hilo principal.
import pdfWorker from "@redvida/bloques/pdf.worker.mjs?url"
import { urlArchivo } from "./formato"
import type { FirmaArchivos } from "./tipos"

/**
 * La página tal como la verá el público en el sitio de RedVida: el MISMO renderer que usa
 * `features/sitio/publico` (@redvida/bloques), con el tema de `tema.css`, con `vistaPrevia` para avisar referencias rotas en lugar de
 * esconderlas. Los archivos se piden a la API privada con la URL firmada del sitio.
 *
 * El marco usa `bg-card` y un borde: es "una hoja del sitio público" dentro del CMS. Los
 * enlaces internos no navegan (estamos en el CMS, no en el sitio): se pintan, pero el clic se
 * anula para no sacar a la persona de su edición.
 */
export function VistaPrevia({
	pagina,
	firma,
}: {
	pagina: PaginaPublica
	firma: FirmaArchivos | null
}) {
	return (
		<div className="bg-card text-card-foreground rounded-lg border p-6">
			<PaginaMicrositio
				pagina={pagina}
				vistaPrevia
				urlArchivo={(a: ArchivoPublico, modo) => urlArchivo(firma, a.id, modo)}
				pdfWorker={pdfWorker}
				hrefPagina={(p) => `#/${p.ruta}`}
				EnlaceInterno={({ href, className, children }) => (
					<a
						href={href}
						className={className}
						onClick={(e) => e.preventDefault()}
						title="Enlace a otra página del sitio"
					>
						{children}
					</a>
				)}
			/>
		</div>
	)
}
