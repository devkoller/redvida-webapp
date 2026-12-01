import { createFileRoute } from "@tanstack/react-router"

import { VistaPagina } from "@/features/sitio/publico/VistaPagina"
import { rutaDePath } from "@/features/sitio/publico/navegacion"

/**
 * Cualquier otra dirección del sitio público es una página del constructor
 * (`/preguntas`, `/campanas/universidades-2026`). Las rutas propias de la
 * aplicación (`/registro`, `/login`, `/admin`…) son estáticas y ganan siempre.
 * Si la página no existe, la propia vista muestra el 404.
 */
export const Route = createFileRoute("/$")({
	component: PaginaDelSitio,
})

function PaginaDelSitio() {
	const { _splat } = Route.useParams()
	const ruta = rutaDePath(_splat ?? "")
	return <VistaPagina key={ruta} ruta={ruta} />
}
