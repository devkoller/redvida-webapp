import { useEffect } from "react"
import type { PaginaPublica } from "@redvida/bloques"

import { esRedireccion, usePaginaPublica, useSitioPublico } from "./api"
import { CargandoPagina } from "./Estados"
import { PaginaLista } from "./VistaPagina"
import { PORTADA_RESPALDO } from "./respaldo-inicio"

/**
 * Portada (`/`): la página marcada como inicio en el constructor.
 *
 * **Fallback obligatorio (RV-7.5):** si la API falla o todavía no hay una página de inicio
 * publicada, se renderiza `PORTADA_RESPALDO`, embebida en el bundle. El sitio público no puede
 * depender de que el panel esté disponible: quien llega desde una campaña debe poder
 * registrarse aunque la API esté caída.
 */
export function Portada() {
	const consulta = usePaginaPublica("")
	const { data: sitio } = useSitioPublico()
	const datos = consulta.data
	const pagina: PaginaPublica | null = datos && !esRedireccion(datos) ? datos : null

	// Llegar con `#ancla` desde otra ruta: cuando el navegador intenta saltar, el contenido
	// todavía no ha llegado. Se repite el salto una vez pintados los bloques.
	useEffect(() => {
		if (!pagina) return
		const ancla = window.location.hash.slice(1)
		if (!ancla) return
		document
			.getElementById(decodeURIComponent(ancla))
			?.scrollIntoView({ behavior: "smooth", block: "start" })
	}, [pagina])

	if (consulta.isPending) return <CargandoPagina />

	const menu = sitio?.menu ?? []
	const nombre = sitio?.sitio.nombre ?? "RedVida"
	if (!pagina) {
		return (
			<>
				{import.meta.env.DEV && (
					<div className="bg-warning/15 border-warning/40 border-b px-4 py-2 text-center text-xs">
						No fue posible cargar la portada del constructor; se muestra el contenido de respaldo.
					</div>
				)}
				<PaginaLista pagina={PORTADA_RESPALDO} menu={menu} nombreSitio={nombre} />
			</>
		)
	}
	return <PaginaLista pagina={pagina} menu={menu} nombreSitio={nombre} />
}
