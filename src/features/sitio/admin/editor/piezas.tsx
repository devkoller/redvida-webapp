import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import {
	Button,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
	cn,
} from "@/features/sitio/admin/compat/ui"
import { formatearBytes } from "@redvida/bloques"
import {
	ArrowDown,
	ArrowUp,
	ChevronDown,
	ChevronsDownUp,
	ChevronsUpDown,
	FileText,
	ImagePlus,
	Plus,
	Trash2,
} from "lucide-react"
import { BibliotecaDialog } from "../BibliotecaDialog"
import { urlArchivo } from "../formato"
import { useEditorContexto, type SenalPlegado } from "./contexto"

/**
 * Qué elementos de una lista están plegados. `senal` (la orden de "Expandir/Contraer todo" de
 * la página) la aplica cuando cambia; los elementos nuevos nacen desplegados.
 */
export function usePlegados(ids: string[], plegadosAlInicio: boolean, senal?: SenalPlegado | null) {
	// Una lista anidada se monta al desplegar su bloque: si ya hubo "Expandir/Contraer todo", nace así.
	const [plegados, setPlegados] = useState<Set<string>>(
		() => new Set((senal ? senal.plegar : plegadosAlInicio) ? ids : []),
	)
	const idsRef = useRef(ids)
	idsRef.current = ids
	const vez = useRef(senal?.vez)
	useEffect(() => {
		if (!senal || senal.vez === vez.current) return
		vez.current = senal.vez
		setPlegados(new Set(senal.plegar ? idsRef.current : []))
	}, [senal])
	const alternar = useCallback(
		(id: string) =>
			setPlegados((p) => {
				const n = new Set(p)
				if (n.has(id)) n.delete(id)
				else n.add(id)
				return n
			}),
		[],
	)
	const plegarTodos = useCallback(() => setPlegados(new Set(idsRef.current)), [])
	const desplegarTodos = useCallback(() => setPlegados(new Set()), [])
	const desplegar = useCallback(
		(lista: string[]) =>
			setPlegados((p) => {
				const n = new Set(p)
				lista.forEach((id) => n.delete(id))
				return n
			}),
		[],
	)
	return { plegados, setPlegados, alternar, plegarTodos, desplegarTodos, desplegar }
}

/**
 * "Expandir todo" / "Contraer todo" de una lista plegable. Los dos botones siempre visibles
 * (nada cambia de tamaño al usarse, §6); se deshabilita el que no haría nada.
 */
export function BarraPlegado({
	total,
	plegados,
	nombre,
	onExpandir,
	onContraer,
	className,
}: {
	total: number
	plegados: number
	/** En plural: "bloques", "secciones". */
	nombre: string
	onExpandir: () => void
	onContraer: () => void
	className?: string
}) {
	return (
		<div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
			<p className="text-muted-foreground text-xs">
				{total} {nombre}
				{plegados > 0 ? ` · ${plegados} contraído(s)` : ""}
			</p>
			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={plegados === 0}
					onClick={onExpandir}
				>
					<ChevronsUpDown className="size-4" /> Expandir todo
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={plegados === total}
					onClick={onContraer}
				>
					<ChevronsDownUp className="size-4" /> Contraer todo
				</Button>
			</div>
		</div>
	)
}

/** Botón de solo icono con aria-label y tooltip (§10). */
export function BotonIcono({
	texto,
	onClick,
	disabled,
	children,
	destructivo,
}: {
	texto: string
	onClick: () => void
	disabled?: boolean
	children: ReactNode
	destructivo?: boolean
}) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className={destructivo ? "text-destructive size-8" : "size-8"}
					aria-label={texto}
					disabled={disabled}
					onClick={onClick}
				>
					{children}
				</Button>
			</TooltipTrigger>
			<TooltipContent>{texto}</TooltipContent>
		</Tooltip>
	)
}

/** Mover arriba / abajo / quitar, para cualquier lista ordenable del editor. */
export function AccionesOrden({
	indice,
	total,
	onMover,
	onQuitar,
	nombre,
}: {
	indice: number
	total: number
	onMover: (desde: number, hacia: number) => void
	onQuitar: () => void
	nombre: string
}) {
	return (
		<div className="flex shrink-0 items-center">
			<BotonIcono
				texto={`Subir ${nombre}`}
				disabled={indice === 0}
				onClick={() => onMover(indice, indice - 1)}
			>
				<ArrowUp className="size-4" />
			</BotonIcono>
			<BotonIcono
				texto={`Bajar ${nombre}`}
				disabled={indice === total - 1}
				onClick={() => onMover(indice, indice + 1)}
			>
				<ArrowDown className="size-4" />
			</BotonIcono>
			<BotonIcono texto={`Quitar ${nombre}`} destructivo onClick={onQuitar}>
				<Trash2 className="size-4" />
			</BotonIcono>
		</div>
	)
}

export function mover<T>(lista: T[], desde: number, hacia: number): T[] {
	if (hacia < 0 || hacia >= lista.length) return lista
	const copia = [...lista]
	const [x] = copia.splice(desde, 1)
	if (x !== undefined) copia.splice(hacia, 0, x)
	return copia
}

/**
 * Elemento de una lista dentro de un bloque (persona, tarjeta, sección, imagen de galería):
 * un recuadro PLANO (§4: nada de cards dentro de cards) con su barra de orden.
 */
export function ElementoLista({
	titulo,
	indice,
	total,
	onMover,
	onQuitar,
	nombre,
	plegado,
	onAlternar,
	children,
}: {
	titulo: string
	indice: number
	total: number
	onMover: (desde: number, hacia: number) => void
	onQuitar: () => void
	nombre: string
	/** Con `onAlternar`, el encabezado pliega y despliega el contenido. */
	plegado?: boolean
	onAlternar?: () => void
	children: ReactNode
}) {
	const etiqueta = (
		<span className="block truncate text-sm font-medium" title={titulo}>
			{indice + 1}. {titulo}
		</span>
	)
	return (
		<div className={cn("rounded-md border p-4", !plegado && "space-y-4")}>
			<div className="flex items-center justify-between gap-3">
				{onAlternar ? (
					<button
						type="button"
						className="flex min-w-0 flex-1 items-center gap-2 text-left"
						aria-expanded={!plegado}
						onClick={onAlternar}
					>
						<ChevronDown
							className={cn(
								"text-muted-foreground size-4 shrink-0 transition-transform",
								!plegado && "rotate-180",
							)}
							aria-hidden="true"
						/>
						{etiqueta}
					</button>
				) : (
					<div className="min-w-0">{etiqueta}</div>
				)}
				<AccionesOrden
					indice={indice}
					total={total}
					onMover={onMover}
					onQuitar={onQuitar}
					nombre={nombre}
				/>
			</div>
			{!plegado && children}
		</div>
	)
}

export function BotonAgregar({ texto, onClick }: { texto: string; onClick: () => void }) {
	return (
		<Button type="button" variant="outline" size="sm" onClick={onClick}>
			<Plus className="size-4" /> {texto}
		</Button>
	)
}

/**
 * Selector de imagen de la biblioteca: miniatura de tamaño fijo + Elegir/Cambiar/Quitar. El
 * texto alternativo se toma del archivo (se captura en la biblioteca, una vez por imagen).
 */
export function CampoImagen({
	archivoId,
	onChange,
	opcional = false,
}: {
	archivoId: number | undefined
	onChange: (archivoId: number | undefined) => void
	opcional?: boolean
}) {
	const ctx = useEditorContexto()
	const [abierto, setAbierto] = useState(false)
	const archivo = archivoId ? ctx.archivos[archivoId] : undefined
	return (
		<div className="flex items-center gap-3">
			{archivo && ctx.firma ? (
				<img
					src={urlArchivo(ctx.firma, archivo.id)}
					alt=""
					className="bg-muted size-16 shrink-0 rounded-md border object-cover"
				/>
			) : (
				<span
					className="bg-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-md border"
					aria-hidden="true"
				>
					<ImagePlus className="size-4" />
				</span>
			)}
			<div className="min-w-0 space-y-2">
				<p className="truncate text-sm" title={archivo?.titulo}>
					{archivo ? archivo.titulo : <span className="text-muted-foreground">Sin imagen</span>}
				</p>
				{archivo && !archivo.altTexto && (
					<p className="text-muted-foreground text-xs">
						Sin texto alternativo: agréguelo en la biblioteca para lectores de pantalla.
					</p>
				)}
				<div className="flex gap-2">
					<Button type="button" variant="outline" size="sm" onClick={() => setAbierto(true)}>
						{archivo ? "Cambiar" : "Elegir imagen"}
					</Button>
					{archivo && opcional && (
						<Button type="button" variant="ghost" size="sm" onClick={() => onChange(undefined)}>
							Quitar
						</Button>
					)}
				</div>
			</div>
			<BibliotecaDialog
				sitioId={ctx.sitioId}
				firma={ctx.firma}
				open={abierto}
				onOpenChange={setAbierto}
				soloImagenes
				onElegir={([a]) => {
					if (!a) return
					ctx.registrarArchivos([a])
					onChange(a.id)
				}}
			/>
		</div>
	)
}

/**
 * Selector de un PDF de la biblioteca (visor de PDF): ícono de tamaño fijo + nombre y peso +
 * Elegir/Cambiar. La biblioteca se abre filtrada a PDF.
 */
export function CampoPdf({
	archivoId,
	onChange,
}: {
	archivoId: number | undefined
	onChange: (archivoId: number) => void
}) {
	const ctx = useEditorContexto()
	const [abierto, setAbierto] = useState(false)
	const archivo = archivoId ? ctx.archivos[archivoId] : undefined
	return (
		<div className="flex items-center gap-3">
			<span
				className="bg-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-md border"
				aria-hidden="true"
			>
				<FileText className="size-5" />
			</span>
			<div className="min-w-0 space-y-2">
				<p className="truncate text-sm" title={archivo?.titulo}>
					{archivo ? archivo.titulo : <span className="text-muted-foreground">Sin documento</span>}
				</p>
				{archivo && (
					<p className="text-muted-foreground text-xs">PDF · {formatearBytes(archivo.bytes)}</p>
				)}
				<Button type="button" variant="outline" size="sm" onClick={() => setAbierto(true)}>
					{archivo ? "Cambiar" : "Elegir PDF"}
				</Button>
			</div>
			<BibliotecaDialog
				sitioId={ctx.sitioId}
				firma={ctx.firma}
				open={abierto}
				onOpenChange={setAbierto}
				soloPdf
				onElegir={([a]) => {
					if (!a) return
					ctx.registrarArchivos([a])
					onChange(a.id)
				}}
			/>
		</div>
	)
}
