import type { ReactNode } from "react"
import { Skeleton, Tabs, TabsList, TabsTrigger } from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate } from "@/features/sitio/admin/compat/sdk"
import { PageHeader } from "@/features/sitio/admin/compat/layout"
import { useFetch } from "@/features/sitio/admin/compat/hooks"
import { EstadoSitioBadge } from "./Insignias"
import { BASE, RUTA, type Sitio } from "./tipos"

export type PestanaSitio = "paginas" | "noticias" | "publicaciones" | "archivos" | "configuracion"

/** RedVida no tiene miembros por sitio (los permisos son los `cms:*` del RBAC). */
const PESTANAS: Array<{ id: PestanaSitio; texto: string; sufijo: string }> = [
	{ id: "paginas", texto: "Páginas", sufijo: "" },
	{ id: "noticias", texto: "Noticias", sufijo: "/noticias" },
	{ id: "publicaciones", texto: "Publicaciones", sufijo: "/publicaciones" },
	{ id: "archivos", texto: "Archivos", sufijo: "/archivos" },
	{ id: "configuracion", texto: "Configuración", sufijo: "/configuracion" },
]

/** Datos del sitio para el encabezado y para decidir qué acciones mostrar. */
export function useSitio(sitioId: number) {
	return useFetch<{ data: Sitio }>({
		url: `${BASE}/sitios/${sitioId}`,
		enabled: Number.isInteger(sitioId) && sitioId > 0,
	})
}

/**
 * Encabezado de la Plantilla B (§5.3) compartido por las pestañas del sitio. Cada pestaña es
 * una RUTA propia (`/admin/sitio/archivos`…), no un estado local: se puede compartir el
 * enlace y "atrás" funciona. Sin migaja: RedVida tiene un solo sitio, no hay listado al cual volver.
 */
export function SitioEncabezado({
	sitio,
	pestana,
	actions,
}: {
	sitio: Sitio | null | undefined
	/** Se conserva por compatibilidad con SIGMA: las pestañas ya no llevan el id en la ruta. */
	sitioId: number
	pestana: PestanaSitio
	actions?: ReactNode
}) {
	const navigate = useSigmaNavigate()
	return (
		<div className="space-y-4">
			<PageHeader
				title={sitio?.nombre ?? "Cargando…"}
				description={
					sitio
						? sitio.dominio
							? `Sitio público · ${sitio.dominio}`
							: "Sitio público: páginas, menú y biblioteca de archivos"
						: undefined
				}
				actions={
					<>
						{sitio ? <EstadoSitioBadge estado={sitio.estado} /> : <Skeleton className="h-5 w-24" />}
						{actions}
					</>
				}
			/>
			<Tabs
				value={pestana}
				onValueChange={(valor) => {
					const destino = PESTANAS.find((p) => p.id === valor)
					if (destino) navigate(`${RUTA}${destino.sufijo}`)
				}}
			>
				<TabsList>
					{PESTANAS.map((p) => (
						<TabsTrigger key={p.id} value={p.id}>
							{p.texto}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
		</div>
	)
}
