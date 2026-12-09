import {
	Component,
	createContext,
	memo,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type CSSProperties,
	type DragEvent,
	type ReactNode,
} from "react"
import {
	Button,
	Card,
	CardContent,
	CardHeader,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
	Label,
	Separator,
	Switch,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
	cn,
	toast,
} from "@/features/sitio/admin/compat/ui"
import {
	bloqueEnColumnaSchema,
	bloqueSchema,
	entradaCatalogo,
	mensajeDeError,
	type Bloque,
	type BloqueEntrada,
	type TipoBloque,
} from "@redvida/bloques"
import {
	Acordeon,
	Boton,
	Cifras,
	Cronologia,
	Destacado,
	Documentos,
	Galeria,
	Hero,
	Imagen,
	Pdf,
	Personas,
	ProveedorRender,
	Separador,
	Tarjetas,
	Texto,
	Titulo,
	type OpcionesRender,
} from "@redvida/bloques/react"
import "@/features/sitio/tema.css"
import {
	ArrowDown,
	ArrowRightLeft,
	ArrowUp,
	ChevronDown,
	CircleAlert,
	Copy,
	GripVertical,
	MoreHorizontal,
	Pencil,
	Plus,
	Trash2,
} from "lucide-react"
import { EditorDeBloque } from "./bloques"
import { iconoDe, resumen } from "./catalogo"
import {
	RAIZ,
	cabeEn,
	destinosPara,
	duplicar as duplicarEnArbol,
	esMismoLugar,
	insertar,
	moverBloque,
	quitar as quitarDelArbol,
	reemplazar,
	ubicar,
	type Destino,
	type Ubicacion,
} from "./lienzo-arbol"
import { BotonIcono } from "./piezas"

/**
 * Lienzo del editor de página: la página se ve como quedará (cada bloque con su vista previa y
 * las secciones con sus columnas lado a lado, con su ancho y fondo reales) y se edita en sitio.
 *
 *  - Clic en un bloque → su formulario se abre debajo (de la sección, si vive en una columna).
 *  - Arrastrar desde el encabezado (⠿) → mueve el bloque: dentro de su lista, a otra columna,
 *    de una columna a la página o de la página a una columna. La portada y las secciones solo
 *    viven en la página.
 *  - «Mover a…» hace lo mismo sin ratón (teclado y lectores de pantalla).
 *
 * La vista previa es la del renderer del sitio (@redvida/bloques/react), inerte: no se
 * puede hacer clic en sus enlaces ni entra en el orden de tabulación.
 */

interface Arrastre {
	id: string
	tipo: TipoBloque
}

interface ContextoLienzo {
	bloques: BloqueEntrada[]
	seleccionado: string | null
	ubicacionSeleccionado: Ubicacion | null
	seleccionar: (id: string | null) => void
	mostrarContenido: boolean
	intento: boolean
	arrastre: Arrastre | null
	destino: Destino | null
	iniciarArrastre: (a: Arrastre) => void
	terminarArrastre: () => void
	proponerDestino: (d: Destino | null) => void
	soltar: () => void
	agregar: (d: Destino) => void
	duplicar: (id: string) => void
	quitar: (id: string) => void
	mover: (id: string, d: Destino, aviso?: string) => void
	cambiar: (id: string, nuevo: BloqueEntrada) => void
}

const Ctx = createContext<ContextoLienzo | null>(null)

function useLienzo(): ContextoLienzo {
	const c = useContext(Ctx)
	if (!c) throw new Error("useLienzo fuera del lienzo.")
	return c
}

/** Mensajes de validación de un bloque dentro de una columna (los mismos que daría el servidor). */
function erroresEnColumna(b: BloqueEntrada): string[] {
	const r = bloqueEnColumnaSchema.safeParse(b)
	return r.success ? [] : [...new Set(r.error.issues.map(mensajeDeError))].slice(0, 4)
}

const NOMBRE_ANCHO: Record<number, string> = {
	3: "angosta",
	4: "un tercio",
	6: "mitad",
	8: "dos tercios",
	9: "ancha",
	12: "completa",
}

export function Lienzo({
	bloques,
	cambiarBloques,
	erroresRaiz,
	intento,
	seleccionado,
	onSeleccionar,
	onAgregar,
	opcionesRender,
}: {
	bloques: BloqueEntrada[]
	cambiarBloques: (f: (actual: BloqueEntrada[]) => BloqueEntrada[]) => void
	/** Errores de validación por índice de bloque de la página. */
	erroresRaiz: Map<number, string[]>
	intento: boolean
	seleccionado: string | null
	onSeleccionar: (id: string | null) => void
	/** Abrir el catálogo para agregar un bloque en ese lugar. */
	onAgregar: (d: Destino) => void
	opcionesRender: OpcionesRender
}) {
	const [mostrarContenido, setMostrarContenido] = useState(true)
	const [arrastre, setArrastre] = useState<Arrastre | null>(null)
	const [destino, setDestino] = useState<Destino | null>(null)

	const terminarArrastre = useCallback(() => {
		setArrastre(null)
		setDestino(null)
	}, [])

	// Si el bloque arrastrado se desmonta (p. ej. se movió), su `dragend` ya no llega: red de abajo.
	useEffect(() => {
		if (!arrastre) return
		window.addEventListener("dragend", terminarArrastre)
		return () => window.removeEventListener("dragend", terminarArrastre)
	}, [arrastre, terminarArrastre])

	const ubicacionSeleccionado = useMemo(
		() => (seleccionado ? ubicar(bloques, seleccionado) : null),
		[bloques, seleccionado],
	)

	const valor = useMemo<ContextoLienzo>(() => {
		const mover = (id: string, d: Destino, aviso?: string) => {
			const nuevos = moverBloque(bloques, id, d)
			if (!nuevos) return
			cambiarBloques(() => nuevos)
			if (aviso) {
				toast.success(`Se movió a ${aviso}.`)
				window.setTimeout(
					() =>
						document
							.querySelector(`[data-bloque="${id}"]`)
							?.scrollIntoView({ behavior: "smooth", block: "center" }),
					50,
				)
			}
		}
		return {
			bloques,
			seleccionado,
			ubicacionSeleccionado,
			seleccionar: onSeleccionar,
			mostrarContenido,
			intento,
			arrastre,
			destino,
			iniciarArrastre: setArrastre,
			terminarArrastre,
			proponerDestino: (d) => {
				// Soltar donde ya está no hace nada: tampoco se dibuja la guía.
				const util = d && arrastre && !esMismoLugar(bloques, arrastre.id, d) ? d : null
				setDestino((actual) =>
					actual?.contenedor === util?.contenedor && actual?.indice === util?.indice
						? actual
						: util,
				)
			},
			soltar: () => {
				if (arrastre && destino) mover(arrastre.id, destino)
				terminarArrastre()
			},
			agregar: onAgregar,
			duplicar: (id) => {
				const r = duplicarEnArbol(bloques, id)
				if (!r) return
				cambiarBloques(() => r.bloques)
				onSeleccionar(r.copia.id)
			},
			quitar: (id) => {
				const r = quitarDelArbol(bloques, id)
				if (!r) return
				cambiarBloques(() => r.bloques)
				if (seleccionado === id) onSeleccionar(null)
				toast(
					`Se quitó el bloque “${entradaCatalogo(r.quitado.tipo).nombre}”${r.ubicacion.contenedor === RAIZ ? "" : " de la columna"}.`,
					{
						action: {
							label: "Deshacer",
							onClick: () => cambiarBloques((bs) => insertar(bs, r.ubicacion, r.quitado)),
						},
					},
				)
			},
			mover,
			cambiar: (id, nuevo) => cambiarBloques((bs) => reemplazar(bs, id, nuevo)),
		}
	}, [
		bloques,
		seleccionado,
		ubicacionSeleccionado,
		onSeleccionar,
		mostrarContenido,
		intento,
		arrastre,
		destino,
		terminarArrastre,
		onAgregar,
		cambiarBloques,
	])

	return (
		<ProveedorRender opciones={opcionesRender}>
			<Ctx.Provider value={valor}>
				<div className="space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-muted-foreground text-xs">
							{bloques.length} bloque(s) · Arrastre un bloque desde{" "}
							<GripVertical className="inline size-4 align-text-bottom" aria-label="el asa" /> para
							cambiarlo de lugar, también entre columnas.
						</p>
						<div className="flex h-9 items-center gap-2">
							<Switch
								id="lienzo-contenido"
								checked={mostrarContenido}
								onCheckedChange={setMostrarContenido}
							/>
							<Label htmlFor="lienzo-contenido" className="text-sm font-normal">
								Mostrar el contenido
							</Label>
						</div>
					</div>
					<ListaContenedor contenedor={RAIZ} className="space-y-4" vacio={null}>
						{bloques.map((b, i) => (
							<MarcoRaiz
								key={b.id}
								bloque={b}
								indice={i}
								total={bloques.length}
								errores={erroresRaiz.get(i) ?? []}
							/>
						))}
					</ListaContenedor>
				</div>
			</Ctx.Provider>
		</ProveedorRender>
	)
}

/* ── Zonas para soltar ─────────────────────────────────────────────────────────────────────── */

/**
 * Lista que acepta bloques arrastrados. La posición sale del puntero contra la mitad de cada
 * hijo `[data-tile]`. Si el tipo no cabe aquí (una sección sobre una columna), el evento sigue
 * subiendo y lo toma la página.
 */
function ListaContenedor({
	contenedor,
	className,
	vacio,
	children,
}: {
	contenedor: string
	className?: string
	vacio: ReactNode
	children: ReactNode[]
}) {
	const ctx = useLienzo()
	function onDragOver(e: DragEvent<HTMLDivElement>) {
		const a = ctx.arrastre
		if (!a || !cabeEn(a.tipo, contenedor)) return
		e.preventDefault()
		e.stopPropagation()
		e.dataTransfer.dropEffect = "move"
		const hijos = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(":scope > [data-tile]"))
		let indice = hijos.length
		for (let k = 0; k < hijos.length; k++) {
			const r = hijos[k]!.getBoundingClientRect()
			if (e.clientY < r.top + r.height / 2) {
				indice = k
				break
			}
		}
		ctx.proponerDestino({ contenedor, indice })
	}
	function onDrop(e: DragEvent<HTMLDivElement>) {
		if (!ctx.arrastre) return
		e.preventDefault()
		e.stopPropagation()
		ctx.soltar()
	}
	return (
		<div data-contenedor={contenedor} className={className} onDragOver={onDragOver} onDrop={onDrop}>
			{children.length === 0 ? vacio : children}
		</div>
	)
}

/** ¿Va la guía de «se soltará aquí» antes o después de este hijo? */
function useGuia(contenedor: string, indice: number, total: number): "antes" | "despues" | null {
	const { destino } = useLienzo()
	if (destino?.contenedor !== contenedor) return null
	if (destino.indice === indice) return "antes"
	if (destino.indice === total && indice === total - 1) return "despues"
	return null
}

/** Línea de inserción: absoluta, en el hueco entre bloques, para que nada se recorra al arrastrar. */
function Guia({ lugar, hueco }: { lugar: "antes" | "despues" | null; hueco: "grande" | "chico" }) {
	if (!lugar) return null
	// A media altura del hueco entre bloques (16 px en la página, 12 px en una columna).
	const y =
		hueco === "grande"
			? lugar === "antes"
				? "-top-2.5"
				: "-bottom-2.5"
			: lugar === "antes"
				? "-top-2"
				: "-bottom-2"
	return (
		<div
			aria-hidden="true"
			className={cn("bg-primary pointer-events-none absolute inset-x-0 z-10 h-1 rounded-full", y)}
		/>
	)
}

function propsArrastre(ctx: ContextoLienzo, bloque: BloqueEntrada) {
	return {
		draggable: true,
		onDragStart: (e: DragEvent<HTMLElement>) => {
			e.stopPropagation()
			e.dataTransfer.effectAllowed = "move"
			e.dataTransfer.setData("text/plain", bloque.id)
			ctx.iniciarArrastre({ id: bloque.id, tipo: bloque.tipo })
		},
		onDragEnd: () => ctx.terminarArrastre(),
	}
}

/* ── Bloque de la página ──────────────────────────────────────────────────────────────────── */

function MarcoRaiz({
	bloque,
	indice,
	total,
	errores,
}: {
	bloque: BloqueEntrada
	indice: number
	total: number
	errores: string[]
}) {
	const ctx = useLienzo()
	const entrada = entradaCatalogo(bloque.tipo)
	const Icono = iconoDe(entrada.icono)
	const seleccionado = ctx.seleccionado === bloque.id
	const guia = useGuia(RAIZ, indice, total)
	const destinos = useMemo(() => destinosPara(ctx.bloques, bloque.id), [ctx.bloques, bloque.id])
	const hijoSel =
		bloque.tipo === "seccion" && ctx.ubicacionSeleccionado?.seccionId === bloque.id
			? ctx.ubicacionSeleccionado
			: null
	const hijo = hijoSel
		? bloque.tipo === "seccion"
			? bloque.columnas?.[hijoSel.columnaIndice ?? -1]?.bloques?.[hijoSel.indice]
			: undefined
		: undefined
	const alternar = () => ctx.seleccionar(seleccionado ? null : bloque.id)
	const conCuerpo = bloque.tipo === "seccion" || ctx.mostrarContenido || seleccionado

	return (
		<div data-tile data-bloque={bloque.id} className="relative">
			<Guia lugar={guia} hueco="grande" />
			<Card
				className={cn(
					seleccionado && "ring-primary ring-2",
					errores.length > 0 && ctx.intento && "border-destructive",
					ctx.arrastre?.id === bloque.id && "opacity-50",
				)}
			>
				<CardHeader
					{...propsArrastre(ctx, bloque)}
					className="flex cursor-grab flex-row flex-wrap items-center justify-between gap-3 active:cursor-grabbing"
				>
					<GripVertical className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
					<button
						type="button"
						className="flex min-w-48 flex-1 items-center gap-3 text-left"
						aria-expanded={seleccionado}
						onClick={alternar}
					>
						<Icono className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
						<span className="min-w-0">
							<span className="block text-base font-semibold">{entrada.nombre}</span>
							<span className="text-muted-foreground block truncate text-xs">
								{resumen(bloque) || entrada.descripcion}
							</span>
						</span>
						{errores.length > 0 && <Incompleto />}
						<ChevronDown
							className={cn(
								"text-muted-foreground size-4 shrink-0 transition-transform",
								seleccionado && "rotate-180",
							)}
							aria-hidden="true"
						/>
					</button>
					{/* En celular, si no caben junto al nombre, bajan a su propio renglón. */}
					<div className="ms-auto flex shrink-0 items-center">
						<BotonIcono
							texto="Agregar bloque debajo"
							onClick={() => ctx.agregar({ contenedor: RAIZ, indice: indice + 1 })}
						>
							<Plus className="size-4" />
						</BotonIcono>
						<BotonIcono texto="Duplicar bloque" onClick={() => ctx.duplicar(bloque.id)}>
							<Copy className="size-4" />
						</BotonIcono>
						<BotonIcono
							texto="Subir bloque"
							disabled={indice === 0}
							onClick={() => ctx.mover(bloque.id, { contenedor: RAIZ, indice: indice - 1 })}
						>
							<ArrowUp className="size-4" />
						</BotonIcono>
						<BotonIcono
							texto="Bajar bloque"
							disabled={indice === total - 1}
							onClick={() => ctx.mover(bloque.id, { contenedor: RAIZ, indice: indice + 2 })}
						>
							<ArrowDown className="size-4" />
						</BotonIcono>
						<MenuMoverA id={bloque.id} destinos={destinos} />
						<BotonIcono texto="Quitar bloque" destructivo onClick={() => ctx.quitar(bloque.id)}>
							<Trash2 className="size-4" />
						</BotonIcono>
					</div>
				</CardHeader>
				{conCuerpo && (
					<CardContent className="space-y-4">
						{bloque.tipo === "seccion" ? (
							<SeccionEnLienzo seccion={bloque} />
						) : (
							ctx.mostrarContenido && (
								<div
									className="cursor-pointer overflow-hidden rounded-md border"
									onClick={() => ctx.seleccionar(bloque.id)}
								>
									<Previa bloque={bloque} enColumna={false} />
								</div>
							)
						)}
						{seleccionado && (
							<PanelEdicion
								titulo={
									bloque.tipo === "seccion"
										? "Ajustes de la sección"
										: `Editando: ${entrada.nombre}`
								}
								errores={errores}
								onCerrar={() => ctx.seleccionar(null)}
							>
								<EditorDeBloque
									bloque={bloque}
									onChange={(nuevo) => ctx.cambiar(bloque.id, nuevo)}
								/>
							</PanelEdicion>
						)}
						{hijo && hijoSel && (
							<PanelEdicion
								titulo={`Editando: Columna ${(hijoSel.columnaIndice ?? 0) + 1} › ${entradaCatalogo(hijo.tipo).nombre}`}
								errores={erroresEnColumna(hijo as BloqueEntrada)}
								onCerrar={() => ctx.seleccionar(null)}
							>
								<EditorDeBloque
									bloque={hijo as BloqueEntrada}
									onChange={(nuevo) => ctx.cambiar(hijo.id, nuevo)}
								/>
							</PanelEdicion>
						)}
					</CardContent>
				)}
			</Card>
		</div>
	)
}

function Incompleto() {
	return (
		<span className="text-destructive flex shrink-0 items-center gap-1 text-xs font-medium">
			<CircleAlert className="size-4" aria-hidden="true" /> Incompleto
		</span>
	)
}

/** El formulario del bloque elegido, debajo de su vista previa (o de su sección). */
function PanelEdicion({
	titulo,
	errores,
	onCerrar,
	children,
}: {
	titulo: string
	errores: string[]
	onCerrar: () => void
	children: ReactNode
}) {
	const ref = useRef<HTMLDivElement>(null)
	useEffect(() => {
		ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
	}, [titulo])
	return (
		<div ref={ref} className="space-y-4">
			<Separator />
			<div className="flex items-center justify-between gap-3">
				<p className="flex items-center gap-2 text-sm font-medium">
					<Pencil className="text-muted-foreground size-4" aria-hidden="true" />
					{titulo}
				</p>
				<Button type="button" variant="outline" size="sm" onClick={onCerrar}>
					Cerrar edición
				</Button>
			</div>
			{errores.length > 0 && (
				<ul className="text-destructive list-disc space-y-1 ps-4 text-xs" aria-live="polite">
					{[...new Set(errores)].slice(0, 5).map((e) => (
						<li key={e}>{e}</li>
					))}
				</ul>
			)}
			{children}
		</div>
	)
}

/** «Mover a…»: las columnas de la página (y, desde una columna, la página misma). */
function MenuMoverA({ id, destinos }: { id: string; destinos: ReturnType<typeof destinosPara> }) {
	const ctx = useLienzo()
	return (
		<DropdownMenu>
			<Tooltip>
				<TooltipTrigger asChild>
					<DropdownMenuTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="size-8"
							aria-label="Mover a otra columna"
							disabled={destinos.length === 0}
						>
							<ArrowRightLeft className="size-4" />
						</Button>
					</DropdownMenuTrigger>
				</TooltipTrigger>
				<TooltipContent>
					{destinos.length === 0 ? "No hay columnas a dónde moverlo" : "Mover a otra columna"}
				</TooltipContent>
			</Tooltip>
			<DropdownMenuContent align="end" className="max-w-80">
				<DropdownMenuLabel>Mover al final de…</DropdownMenuLabel>
				{destinos.map((d) => (
					<DropdownMenuItem
						key={d.clave}
						onSelect={() =>
							ctx.mover(
								id,
								d.destino,
								d.etiqueta.toLowerCase().startsWith("fuera") ? "la página" : d.etiqueta,
							)
						}
					>
						{d.etiqueta}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

/* ── Sección: columnas lado a lado ────────────────────────────────────────────────────────── */

type Seccion = Extract<BloqueEntrada, { tipo: "seccion" }>

/**
 * La sección con las clases del sitio (fondo, espaciado y rejilla de 12): lo que se ve aquí es
 * cómo se reparte en escritorio. En celular las columnas se apilan, igual que en el sitio.
 */
function SeccionEnLienzo({ seccion }: { seccion: Seccion }) {
	const columnas = seccion.columnas ?? []
	return (
		<div className="mcb overflow-hidden rounded-md border bg-[var(--_fondo)] p-4">
			<section
				className={`mcb-seccion mcb-seccion-fondo-${seccion.fondo ?? "ninguno"} mcb-seccion-espaciado-${seccion.espaciado ?? "normal"}`}
			>
				{seccion.titulo && <h2 className="mcb-titulo-bloque">{seccion.titulo}</h2>}
				<div className="mcb-seccion-rejilla">
					{columnas.map((c, j) => (
						<ColumnaEnLienzo key={c.id} columna={c} numero={j + 1} />
					))}
				</div>
			</section>
		</div>
	)
}

type Columna = NonNullable<Seccion["columnas"]>[number]

function ColumnaEnLienzo({ columna, numero }: { columna: Columna; numero: number }) {
	const ctx = useLienzo()
	const hijos = (columna.bloques ?? []) as BloqueEntrada[]
	const resaltar = ctx.destino?.contenedor === columna.id && hijos.length === 0
	return (
		<div
			className={cn(
				"mcb-columna",
				columna.estilo === "tarjeta" && "mcb-columna-tarjeta mcb-vidrio",
			)}
			style={{ "--mcb-span": columna.ancho ?? 12 } as CSSProperties}
		>
			<p className="text-xs font-medium opacity-80">
				Columna {numero} · {NOMBRE_ANCHO[columna.ancho ?? 12] ?? `${columna.ancho}/12`}
			</p>
			<ListaContenedor
				contenedor={columna.id}
				className={cn(
					"flex min-h-24 flex-1 flex-col gap-3",
					columna.alineacion === "centro" && "justify-center",
					columna.alineacion === "abajo" && "justify-end",
				)}
				vacio={
					<div
						className={cn(
							"bg-card/70 text-muted-foreground flex min-h-24 flex-1 items-center justify-center rounded-md border border-dashed p-3 text-center text-xs",
							resaltar && "border-primary ring-primary ring-2",
						)}
					>
						Columna vacía. Arrastre un bloque aquí o agréguelo.
					</div>
				}
			>
				{hijos.map((h, k) => (
					<TarjetaEnColumna
						key={h.id}
						bloque={h}
						contenedor={columna.id}
						indice={k}
						total={hijos.length}
					/>
				))}
			</ListaContenedor>
			{/* Fondo propio: sobre el azul institucional un botón de contorno transparente desaparece. */}
			<Button
				type="button"
				variant="outline"
				size="sm"
				className="bg-card text-card-foreground hover:bg-muted w-full"
				onClick={() => ctx.agregar({ contenedor: columna.id, indice: hijos.length })}
			>
				<Plus className="size-4" /> Agregar bloque
			</Button>
		</div>
	)
}

/** Un bloque dentro de una columna: recuadro plano (§4) con asa, nombre, menú y vista previa. */
function TarjetaEnColumna({
	bloque,
	contenedor,
	indice,
	total,
}: {
	bloque: BloqueEntrada
	contenedor: string
	indice: number
	total: number
}) {
	const ctx = useLienzo()
	const entrada = entradaCatalogo(bloque.tipo)
	const Icono = iconoDe(entrada.icono)
	const seleccionado = ctx.seleccionado === bloque.id
	const errores = useMemo(() => erroresEnColumna(bloque), [bloque])
	const guia = useGuia(contenedor, indice, total)
	const destinos = useMemo(() => destinosPara(ctx.bloques, bloque.id), [ctx.bloques, bloque.id])
	const alternar = () => ctx.seleccionar(seleccionado ? null : bloque.id)
	return (
		<div data-tile data-bloque={bloque.id} className="relative">
			<Guia lugar={guia} hueco="chico" />
			<div
				className={cn(
					"bg-card text-card-foreground overflow-hidden rounded-md border leading-normal shadow-xs",
					seleccionado && "ring-primary ring-2",
					errores.length > 0 && ctx.intento && "border-destructive",
					ctx.arrastre?.id === bloque.id && "opacity-50",
				)}
			>
				<div
					{...propsArrastre(ctx, bloque)}
					className="flex cursor-grab items-center gap-2 p-2 active:cursor-grabbing"
				>
					<GripVertical className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
					<button
						type="button"
						className="flex min-w-0 flex-1 items-center gap-2 text-left"
						aria-expanded={seleccionado}
						onClick={alternar}
					>
						<Icono className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
						<span className="min-w-0">
							<span className="block truncate text-sm font-medium">{entrada.nombre}</span>
							{errores.length > 0 ? (
								<span className="text-destructive block truncate text-xs font-medium">
									Incompleto
								</span>
							) : (
								<span className="text-muted-foreground block truncate text-xs">
									{resumen(bloque) || entrada.descripcion}
								</span>
							)}
						</span>
					</button>
					<MenuEnColumna
						bloque={bloque}
						contenedor={contenedor}
						indice={indice}
						total={total}
						destinos={destinos}
					/>
				</div>
				{ctx.mostrarContenido && (
					<div className="cursor-pointer border-t" onClick={() => ctx.seleccionar(bloque.id)}>
						<Previa bloque={bloque} enColumna />
					</div>
				)}
			</div>
		</div>
	)
}

/** En una columna angosta no caben seis botones: todas las acciones van en un menú. */
function MenuEnColumna({
	bloque,
	contenedor,
	indice,
	total,
	destinos,
}: {
	bloque: BloqueEntrada
	contenedor: string
	indice: number
	total: number
	destinos: ReturnType<typeof destinosPara>
}) {
	const ctx = useLienzo()
	return (
		<DropdownMenu>
			<Tooltip>
				<TooltipTrigger asChild>
					<DropdownMenuTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="size-8 shrink-0"
							aria-label={`Acciones de ${entradaCatalogo(bloque.tipo).nombre}`}
						>
							<MoreHorizontal className="size-4" />
						</Button>
					</DropdownMenuTrigger>
				</TooltipTrigger>
				<TooltipContent>Acciones del bloque</TooltipContent>
			</Tooltip>
			<DropdownMenuContent align="end" className="w-56">
				<DropdownMenuItem onSelect={() => ctx.seleccionar(bloque.id)}>
					<Pencil className="size-4" /> Editar
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => ctx.agregar({ contenedor, indice: indice + 1 })}>
					<Plus className="size-4" /> Agregar bloque debajo
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => ctx.duplicar(bloque.id)}>
					<Copy className="size-4" /> Duplicar
				</DropdownMenuItem>
				<DropdownMenuItem
					disabled={indice === 0}
					onSelect={() => ctx.mover(bloque.id, { contenedor, indice: indice - 1 })}
				>
					<ArrowUp className="size-4" /> Subir
				</DropdownMenuItem>
				<DropdownMenuItem
					disabled={indice === total - 1}
					onSelect={() => ctx.mover(bloque.id, { contenedor, indice: indice + 2 })}
				>
					<ArrowDown className="size-4" /> Bajar
				</DropdownMenuItem>
				{destinos.length > 0 && (
					<DropdownMenuSub>
						<DropdownMenuSubTrigger>
							<ArrowRightLeft className="size-4" /> Mover a…
						</DropdownMenuSubTrigger>
						<DropdownMenuSubContent className="max-w-80">
							{destinos.map((d) => (
								<DropdownMenuItem
									key={d.clave}
									onSelect={() =>
										ctx.mover(
											bloque.id,
											d.destino,
											d.destino.contenedor === RAIZ ? "la página" : d.etiqueta,
										)
									}
								>
									{d.etiqueta}
								</DropdownMenuItem>
							))}
						</DropdownMenuSubContent>
					</DropdownMenuSub>
				)}
				<DropdownMenuSeparator />
				<DropdownMenuItem variant="destructive" onSelect={() => ctx.quitar(bloque.id)}>
					<Trash2 className="size-4" /> Quitar
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

/* ── Vista previa de un bloque ────────────────────────────────────────────────────────────── */

function RenderPrevia({ bloque }: { bloque: Bloque }) {
	switch (bloque.tipo) {
		case "hero":
			return <Hero bloque={bloque} />
		case "texto":
			return <Texto bloque={bloque} />
		case "acordeon":
			return <Acordeon bloque={bloque} />
		case "personas":
			return <Personas bloque={bloque} />
		case "documentos":
			return <Documentos bloque={bloque} />
		case "galeria":
			return <Galeria bloque={bloque} />
		case "tarjetas":
			return <Tarjetas bloque={bloque} />
		case "boton":
			return <Boton bloque={bloque} />
		case "imagen":
			return <Imagen bloque={bloque} />
		case "pdf":
			return <Pdf bloque={bloque} />
		case "titulo":
			return <Titulo bloque={bloque} />
		case "separador":
			return <Separador />
		case "cifras":
			return <Cifras bloque={bloque} />
		case "destacado":
			return <Destacado bloque={bloque} />
		case "cronologia":
			return <Cronologia bloque={bloque} />
		case "seccion":
			return null
	}
}

/** Un bloque que truena al pintarse no tumba el editor. */
class PreviaSegura extends Component<{ children: ReactNode }, { error: boolean }> {
	override state = { error: false }
	static getDerivedStateFromError() {
		return { error: true }
	}
	override render() {
		return this.state.error ? (
			<p className="mcb-faltante">Este bloque no se pudo mostrar.</p>
		) : (
			this.props.children
		)
	}
}

/**
 * La vista previa de UN bloque, con el renderer y el tema del sitio. Inerte (sin clics ni foco)
 * y con alto tope: un bloque largo se recorta con un desvanecido. Memorizada: arrastrar o
 * escribir en otro bloque no la vuelve a pintar.
 */
const Previa = memo(function Previa({
	bloque,
	enColumna,
}: {
	bloque: BloqueEntrada
	enColumna: boolean
}) {
	const valido = useMemo(() => {
		const r = (enColumna ? bloqueEnColumnaSchema : bloqueSchema).safeParse(bloque)
		return r.success ? (r.data as Bloque) : null
	}, [bloque, enColumna])
	const [el, setEl] = useState<HTMLDivElement | null>(null)
	const [desborda, setDesborda] = useState(false)
	useEffect(() => {
		if (!el) return
		const medir = () => setDesborda(el.scrollHeight > el.clientHeight + 1)
		medir()
		const ro = new ResizeObserver(medir)
		ro.observe(el)
		if (el.firstElementChild) ro.observe(el.firstElementChild)
		return () => ro.disconnect()
	}, [el])

	if (!valido) {
		return <p className="text-muted-foreground p-3 text-xs">Complételo para ver cómo queda.</p>
	}
	return (
		<div
			ref={setEl}
			inert
			className={cn(
				"pointer-events-none overflow-hidden select-none",
				enColumna ? "max-h-64" : "max-h-96",
				desborda && "[mask-image:linear-gradient(to_bottom,black_70%,transparent)]",
			)}
		>
			<div className={cn("mcb bg-[var(--_fondo)]", enColumna ? "p-3" : "p-4")}>
				<div className={`mcb-bloque mcb-bloque-${valido.tipo}`}>
					<PreviaSegura>
						<RenderPrevia bloque={valido} />
					</PreviaSegura>
				</div>
			</div>
		</div>
	)
})
