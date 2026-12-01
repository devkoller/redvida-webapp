import { useState } from "react"
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	cn,
} from "@/features/sitio/admin/compat/ui"
import {
	CATEGORIAS_PLANTILLA,
	PLANTILLAS,
	type CeldaCroquis,
	type FilaCroquis,
	type Plantilla,
} from "@redvida/bloques"

/**
 * Componentes prediseñados (§8.1: selector de registro → Dialog `sm:max-w-4xl` con el área de
 * resultados de ALTO FIJO; lo único que scrollea es la cuadrícula). Elegir uno inserta sus
 * bloques en la página, ya con la línea gráfica del sitio, listos para ajustar el texto.
 *
 * Las categorías son un filtro (botones), no pestañas: §8.2 no permite Tabs dentro de un modal.
 */
export function ComponentesDialog({
	open,
	onOpenChange,
	onElegir,
}: {
	open: boolean
	onOpenChange: (v: boolean) => void
	onElegir: (p: Plantilla) => void
}) {
	const [categoria, setCategoria] = useState<Plantilla["categoria"] | "todas">("todas")
	const lista =
		categoria === "todas" ? PLANTILLAS : PLANTILLAS.filter((p) => p.categoria === categoria)
	return (
		<Dialog
			open={open}
			onOpenChange={(v) => {
				if (v) setCategoria("todas")
				onOpenChange(v)
			}}
		>
			<DialogContent className="sm:max-w-4xl">
				<DialogHeader>
					<DialogTitle>Componentes prediseñados</DialogTitle>
					<DialogDescription>
						Secciones ya armadas con el diseño del sitio. Se insertan como bloques normales: después
						ajuste el texto y elija imágenes y destinos.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
					{(["todas", ...CATEGORIAS_PLANTILLA] as const).map((c) => (
						<Button
							key={c}
							type="button"
							size="sm"
							variant={categoria === c ? "default" : "outline"}
							aria-pressed={categoria === c}
							onClick={() => setCategoria(c)}
						>
							{c === "todas" ? "Todos" : c}
						</Button>
					))}
				</div>
				<ul className="grid h-[clamp(10rem,calc(100dvh-17rem),28rem)] auto-rows-min gap-3 overflow-y-auto pe-1 sm:grid-cols-2 lg:grid-cols-3">
					{lista.map((p) => (
						<li key={p.id}>
							<button
								type="button"
								className="hover:border-primary focus-visible:ring-ring/50 flex h-full w-full cursor-pointer flex-col gap-3 rounded-md border p-3 text-left transition-colors focus-visible:ring-[3px] focus-visible:outline-none"
								onClick={() => onElegir(p)}
							>
								<Croquis filas={p.croquis} />
								<span className="space-y-1">
									<span className="block text-sm font-medium">{p.nombre}</span>
									<span className="text-muted-foreground block text-xs">{p.descripcion}</span>
								</span>
							</button>
						</li>
					))}
				</ul>
			</DialogContent>
		</Dialog>
	)
}

/** Miniatura del componente: sus piezas sobre la rejilla de 12, con alto fijo (§6). */
function Croquis({ filas }: { filas: FilaCroquis[] }) {
	const fondo = filas.flat().find((c) => c.fondo)?.fondo
	return (
		<span
			aria-hidden="true"
			className={cn(
				"flex h-28 flex-col justify-center gap-1.5 overflow-hidden rounded-md p-2.5",
				fondo === "marca" ? "bg-primary" : fondo === "suave" ? "bg-primary/15" : "bg-muted",
			)}
		>
			{filas.map((fila, i) => (
				<span key={i} className="grid grid-cols-12 gap-1.5">
					{fila.map((celda, j) => (
						<Pieza key={j} celda={celda} oscuro={fondo === "marca"} />
					))}
				</span>
			))}
		</span>
	)
}

function Pieza({ celda, oscuro }: { celda: CeldaCroquis; oscuro: boolean }) {
	const span = { gridColumn: `span ${celda.ancho} / span ${celda.ancho}` }
	const linea = oscuro ? "bg-primary-foreground/70" : "bg-muted-foreground/40"
	switch (celda.pieza) {
		case "banner":
			return (
				<span
					style={span}
					className="bg-primary flex h-12 flex-col justify-end gap-1 rounded p-1.5"
				>
					<span className="bg-primary-foreground/80 h-1.5 w-2/3 rounded-full" />
					<span className="bg-primary-foreground/50 h-1 w-1/3 rounded-full" />
				</span>
			)
		case "titulo":
			return (
				<span style={span} className="flex flex-col gap-0.5">
					<span className="bg-primary/70 h-1.5 w-1/3 rounded-full" />
					<span className="bg-primary/40 h-0.5 w-6 rounded-full" />
				</span>
			)
		case "texto":
			return (
				<span
					style={span}
					className={cn("flex flex-col gap-1 rounded p-1.5", oscuro ? "" : "bg-card border")}
				>
					<span
						className={cn(
							"mx-auto h-1.5 w-1/3 rounded-full",
							oscuro ? "bg-primary-foreground" : "bg-primary/70",
						)}
					/>
					<span className={cn("h-1 w-full rounded-full", linea)} />
					<span className={cn("h-1 w-5/6 rounded-full", linea)} />
					<span className={cn("h-1 w-4/6 rounded-full", linea)} />
				</span>
			)
		case "tarjeta":
			return (
				<span style={span} className="bg-card flex items-center gap-1 rounded border p-1.5">
					<span className="bg-primary size-2.5 shrink-0 rounded-sm" />
					<span className={cn("h-1 flex-1 rounded-full", linea)} />
				</span>
			)
		case "imagen":
			return <span style={span} className="bg-primary/25 h-12 rounded border" />
		case "cifra":
			return (
				<span style={span} className="bg-card flex flex-col gap-1 rounded border p-1.5">
					<span className="bg-primary/80 h-2.5 w-1/2 rounded-sm" />
					<span className={cn("h-1 w-full rounded-full", linea)} />
				</span>
			)
		case "boton":
			return (
				<span style={span} className="flex items-center justify-end">
					<span className="bg-primary-foreground h-3 w-full rounded-full" />
				</span>
			)
		case "lista":
			return (
				<span style={span} className="bg-card flex flex-col gap-1 rounded border p-1.5">
					{[0, 1, 2].map((k) => (
						<span key={k} className={cn("h-1 w-full rounded-full", linea)} />
					))}
				</span>
			)
		case "persona":
			return (
				<span style={span} className="bg-card flex items-center gap-1.5 rounded border p-1">
					<span className="bg-primary/25 size-3 shrink-0 rounded-full" />
					<span className={cn("h-1 w-1/3 rounded-full", linea)} />
				</span>
			)
		case "momento":
			return (
				<span style={span} className="bg-card flex items-center gap-1 rounded border p-1">
					<span className="bg-primary size-1.5 shrink-0 rounded-full" />
					<span className={cn("h-1 flex-1 rounded-full", linea)} />
				</span>
			)
		case "aviso":
			return (
				<span
					style={span}
					className="border-primary bg-primary/10 flex items-center gap-1.5 rounded border border-s-4 p-1.5"
				>
					<span className="bg-primary size-2.5 shrink-0 rounded-sm" />
					<span className={cn("h-1 flex-1 rounded-full", linea)} />
				</span>
			)
	}
}
