import { Badge } from "@/features/sitio/admin/compat/ui"
import { ETIQUETA_ESTADO_PAGINA, ETIQUETA_ESTADO_SITIO } from "./formato"
import type { EstadoPagina, EstadoSitio } from "./tipos"

/**
 * Semáforos del CMS con los ÚNICOS colores crudos permitidos (DESIGN.md §1, semáforos), siempre
 * con texto. `min-w-24 justify-center`: la columna no baila entre "Publicada" y "Con cambios".
 */
export function EstadoPaginaBadge({ estado }: { estado: EstadoPagina }) {
	const texto = ETIQUETA_ESTADO_PAGINA[estado]
	if (estado === "publicada")
		return (
			<Badge className="bg-success text-success-foreground min-w-24 justify-center">{texto}</Badge>
		)
	if (estado === "con_cambios")
		return (
			<Badge className="bg-warning text-warning-foreground min-w-24 justify-center">{texto}</Badge>
		)
	if (estado === "despublicada")
		return (
			<Badge variant="outline" className="min-w-24 justify-center">
				{texto}
			</Badge>
		)
	return (
		<Badge variant="secondary" className="min-w-24 justify-center">
			{texto}
		</Badge>
	)
}

export function EstadoSitioBadge({ estado }: { estado: EstadoSitio }) {
	const texto = ETIQUETA_ESTADO_SITIO[estado]
	if (estado === "activo")
		return (
			<Badge className="bg-success text-success-foreground min-w-24 justify-center">{texto}</Badge>
		)
	if (estado === "inactivo")
		return (
			<Badge variant="outline" className="min-w-24 justify-center">
				{texto}
			</Badge>
		)
	return (
		<Badge variant="secondary" className="min-w-24 justify-center">
			{texto}
		</Badge>
	)
}
