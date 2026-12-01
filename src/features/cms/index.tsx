import { Link } from "@tanstack/react-router"
import {
	ArrowRight,
	BookMarked,
	FolderOpen,
	LayoutTemplate,
	Newspaper,
	Pencil,
	Settings,
} from "lucide-react"
import type { ComponentType } from "react"

import { PageHeader, PageShell } from "@/components/layout/Page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DOCUMENTOS } from "./documentos/config"

interface Acceso {
	titulo: string
	descripcion: string
	ruta:
		| "/admin/sitio"
		| "/admin/sitio/noticias"
		| "/admin/sitio/publicaciones"
		| "/admin/sitio/archivos"
		| "/admin/sitio/configuracion"
	icono: ComponentType<{ className?: string }>
}

/**
 * Contenido del sitio. El sitio público lo arma el equipo con el **constructor de páginas**
 * (`/admin/sitio`, portado de Micrositios de SIGMA): páginas con bloques libres, el árbol que
 * es el menú, la biblioteca de imágenes y documentos, y la configuración del sitio.
 *
 * Los documentos legales (aviso de privacidad y consentimiento) NO pasan por el constructor:
 * tienen efectos jurídicos y se versionan con su propio editor.
 */
const ACCESOS: Acceso[] = [
	{
		titulo: "Páginas del sitio",
		descripcion: "Crea y edita páginas con bloques, acomoda el menú y publica los cambios.",
		ruta: "/admin/sitio",
		icono: LayoutTemplate,
	},
	{
		titulo: "Noticias",
		descripcion:
			"Noticias y boletines: escríbalos, actívelos o desactívelos y vea cuántas veces se leen.",
		ruta: "/admin/sitio/noticias",
		icono: Newspaper,
	},
	{
		titulo: "Publicaciones",
		descripcion:
			"Artículos, capítulos y ponencias del equipo, ligados al perfil de cada integrante.",
		ruta: "/admin/sitio/publicaciones",
		icono: BookMarked,
	},
	{
		titulo: "Biblioteca",
		descripcion: "Imágenes y documentos (PDF, Word, Excel, PowerPoint) que usan las páginas.",
		ruta: "/admin/sitio/archivos",
		icono: FolderOpen,
	},
	{
		titulo: "Configuración del sitio",
		descripcion: "Nombre, descripción, contacto y texto del pie de página.",
		ruta: "/admin/sitio/configuracion",
		icono: Settings,
	},
]

export function CmsPage() {
	return (
		<PageShell>
			<PageHeader
				title="Contenido del sitio"
				description="Las páginas se guardan como borrador. El sitio público no cambia hasta que se publican."
			/>

			<ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
				{ACCESOS.map((a) => (
					<li key={a.ruta}>
						<Link
							to={a.ruta}
							className="bg-card hover:border-primary/40 focus-visible:ring-ring group flex h-full flex-col gap-3 rounded-xl border p-5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
						>
							<span className="bg-muted text-primary-accent flex size-10 items-center justify-center rounded-lg">
								<a.icono className="size-5" />
							</span>
							<span className="space-y-1">
								<span className="flex items-center justify-between gap-2 text-sm font-semibold">
									{a.titulo}
									<ArrowRight
										className="text-muted-foreground size-4 transition-transform group-hover:translate-x-0.5"
										aria-hidden="true"
									/>
								</span>
								<span className="text-muted-foreground block text-xs leading-relaxed">
									{a.descripcion}
								</span>
							</span>
						</Link>
					</li>
				))}
			</ul>

			<section className="space-y-4" aria-labelledby="documentos-legales">
				<div className="space-y-1">
					<h2 id="documentos-legales" className="text-base font-semibold">
						Documentos legales
					</h2>
					<p className="text-muted-foreground text-xs">
						Se versionan: cada edición publica una versión nueva y las anteriores quedan intactas.
					</p>
				</div>
				<Card className="gap-0 py-0">
					<CardContent className="p-0">
						<ul className="divide-y">
							{DOCUMENTOS.map((d) => (
								<li
									key={d.clave}
									className="flex flex-wrap items-center justify-between gap-3 px-4 py-4"
								>
									<div className="min-w-0 space-y-1">
										<p className="text-sm font-medium">{d.titulo}</p>
										<p className="text-muted-foreground text-xs">
											{d.clave === "aviso-privacidad"
												? "Se muestra en /aviso-privacidad."
												: "Se lee y firma en el paso 5 del registro."}
										</p>
									</div>
									<div className="flex items-center gap-3">
										<Badge variant="outline">Documento legal</Badge>
										<Button asChild variant="outline" size="sm" aria-label={`Editar ${d.titulo}`}>
											<Link to={d.rutaAdmin as never}>
												<Pencil className="size-4" />
												Editar
											</Link>
										</Button>
									</div>
								</li>
							))}
						</ul>
					</CardContent>
				</Card>
			</section>
		</PageShell>
	)
}

export default CmsPage
