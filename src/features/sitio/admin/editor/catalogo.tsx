import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/features/sitio/admin/compat/ui"
import {
	CATALOGO_BLOQUES,
	textoPlano,
	type BloqueEntrada,
	type DocumentoRico,
	type TipoBloque,
} from "@redvida/bloques"
import {
	BookMarked,
	BookOpen,
	Columns3,
	FileText,
	Hash,
	Heading,
	History,
	Megaphone,
	Image,
	Images,
	LayoutGrid,
	ListCollapse,
	Minus,
	MousePointerClick,
	Newspaper,
	PanelTop,
	Type,
	Users,
	type LucideIcon,
} from "lucide-react"

/**
 * Catálogo de bloques del editor: ícono, resumen de una línea y el diálogo para elegir uno. Lo
 * comparten el editor de página y el de columnas (que ofrece solo los tipos que caben en una
 * columna).
 */
const ICONOS: Record<string, LucideIcon> = {
	BookMarked,
	BookOpen,
	Heading,
	Type,
	FileText,
	LayoutGrid,
	Users,
	ListCollapse,
	Images,
	Image,
	MousePointerClick,
	PanelTop,
	Minus,
	Columns3,
	Hash,
	History,
	Megaphone,
	Newspaper,
}

export function iconoDe(icono: string): LucideIcon {
	return ICONOS[icono] ?? FileText
}

/** Resumen de una línea para el encabezado de cada bloque (plegado o no). */
export function resumen(b: BloqueEntrada): string {
	switch (b.tipo) {
		case "texto":
			return b.contenido && typeof b.contenido === "object"
				? textoPlano(b.contenido as DocumentoRico).slice(0, 90)
				: ""
		case "hero":
			return b.titulo ?? ""
		case "documentos":
			return `${b.titulo ? `${b.titulo} · ` : ""}${(b.grupos ?? []).reduce((n, g) => n + (g.archivos?.length ?? 0), 0)} documento(s)`
		case "personas":
			return (b.elementos ?? [])
				.map((p) => p.nombre)
				.filter(Boolean)
				.join(", ")
		case "acordeon":
			return `${(b.elementos ?? []).length} sección(es)`
		case "galeria":
			return `${b.modo === "carrusel" ? "Carrusel" : "Cuadrícula"} · ${(b.elementos ?? []).length} imagen(es)`
		case "tarjetas":
			return (b.elementos ?? [])
				.map((t) => t.titulo)
				.filter(Boolean)
				.join(" · ")
		case "boton":
			return b.texto ?? ""
		case "imagen": {
			const tamano = b.ancho !== "completo" && (b.tamano ?? 100) < 100 ? `${b.tamano} %` : ""
			return [tamano, b.pie].filter(Boolean).join(" · ")
		}
		case "pdf":
			return b.titulo ?? ""
		case "titulo":
			return b.texto ?? ""
		case "separador":
			return ""
		case "cifras":
			return (b.elementos ?? [])
				.map((c) => [c.valor, c.etiqueta].filter(Boolean).join(" "))
				.filter(Boolean)
				.join(" · ")
		case "destacado":
			return b.titulo ?? ""
		case "cronologia":
			return (b.elementos ?? [])
				.map((e) => e.fecha)
				.filter(Boolean)
				.join(" · ")
		case "noticias":
			return `${b.titulo ?? "Noticias"} · ${b.cantidad ?? 6} más recientes`
		case "publicaciones":
			return `${b.titulo ?? "Publicaciones"} · ${b.autor ? "de una persona" : "todas"}`
		case "seccion": {
			const columnas = b.columnas ?? []
			const bloques = columnas.reduce((n, c) => n + (c.bloques?.length ?? 0), 0)
			return `${b.titulo ? `${b.titulo} · ` : ""}${columnas.map((c) => c.ancho).join(" · ")} (de 12) · ${bloques} bloque(s)`
		}
	}
}

/** Catálogo de bloques (§8: elegir de una lista corta → modal, sin scroll). */
export function CatalogoDialog({
	open,
	onOpenChange,
	onElegir,
	tipos,
	descripcion = "Elija qué tipo de contenido quiere agregar.",
	onVerComponentes,
}: {
	open: boolean
	onOpenChange: (v: boolean) => void
	onElegir: (t: TipoBloque) => void
	/** Solo estos tipos (p. ej. los que caben en una columna). */
	tipos?: readonly TipoBloque[]
	descripcion?: string
	/** Si se da, ofrece abrir los componentes prediseñados en lugar de un bloque suelto. */
	onVerComponentes?: () => void
}) {
	const entradas = tipos ? CATALOGO_BLOQUES.filter((e) => tipos.includes(e.tipo)) : CATALOGO_BLOQUES
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Agregar bloque</DialogTitle>
					<DialogDescription>{descripcion}</DialogDescription>
				</DialogHeader>
				{/* Alto fijo, acotado a la pantalla: con 17 tipos la lista ya no cabe en una laptop (§6.2). */}
				<div className="grid h-[clamp(10rem,calc(100dvh-14rem),28rem)] auto-rows-min gap-2 overflow-y-auto pe-1 sm:grid-cols-2">
					{entradas.map((e) => {
						const Icono = iconoDe(e.icono)
						return (
							<button
								key={e.tipo}
								type="button"
								className="hover:bg-muted/50 flex items-start gap-3 rounded-md border p-3 text-left"
								onClick={() => onElegir(e.tipo)}
							>
								<Icono
									className="text-muted-foreground mt-0.5 size-4 shrink-0"
									aria-hidden="true"
								/>
								<span className="space-y-1">
									<span className="block text-sm font-medium">{e.nombre}</span>
									<span className="text-muted-foreground block text-xs">{e.descripcion}</span>
								</span>
							</button>
						)
					})}
				</div>
				{onVerComponentes && (
					<p className="text-muted-foreground text-sm">
						¿Busca una sección ya armada?{" "}
						<Button type="button" variant="link" className="h-auto p-0" onClick={onVerComponentes}>
							Ver componentes prediseñados
						</Button>
					</p>
				)}
			</DialogContent>
		</Dialog>
	)
}
