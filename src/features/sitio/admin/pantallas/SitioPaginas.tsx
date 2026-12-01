import { useMemo, useState } from "react"
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	Badge,
	Button,
	Card,
	CardContent,
	Checkbox,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Textarea,
	buttonVariants,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import { slugificar } from "@redvida/bloques"
import {
	ArrowDown,
	ArrowUp,
	EyeOff,
	FilePlus2,
	FileText,
	Home,
	Loader2,
	MoreHorizontal,
	MoveRight,
	Pencil,
	Plus,
	Trash2,
} from "lucide-react"
import {
	Field,
	FormGrid,
	PageShell,
	EmptyState,
	ErrorState,
	TablaSkeleton,
} from "@/features/sitio/admin/compat/layout"
import { aplanar, construirArbol, subarbol, type NodoPagina } from "@/features/sitio/admin/arbol"
import { fecha, mensajeError } from "@/features/sitio/admin/formato"
import { EstadoPaginaBadge } from "@/features/sitio/admin/Insignias"
import { usePuede } from "@/features/sitio/admin/permisos"
import { SitioEncabezado, useSitio } from "@/features/sitio/admin/SitioEncabezado"
import { BASE, RUTA, type Pagina } from "@/features/sitio/admin/tipos"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"

const COLUMNAS = 6

/**
 * Pestaña "Páginas" del sitio: el árbol de páginas, que ES el menú (y submenús) del sitio
 * público. Ordenar y mover aplica al instante; el CONTENIDO de cada página va por borrador →
 * publicar en su propia pantalla.
 */
export function SitioPaginas() {
	const sitioId = Number(useSigmaParams().sitioId)
	const navigate = useSigmaNavigate()
	const sitio = useSitio(sitioId)
	const puede = usePuede(sitio.response?.data?.miRol)
	const { response, loading, error, refetch } = useFetch<{ data: Pagina[] }>({
		url: `${BASE}/sitios/${sitioId}/paginas`,
	})
	// Las noticias NO van en el árbol (con cientos sería interminable): se administran en la
	// pestaña «Noticias». Aquí solo se avisa cuántas hay bajo su sección.
	const todas = useMemo(() => response?.data ?? [], [response])
	const paginas = useMemo(() => todas.filter((p) => p.plantilla !== "noticia"), [todas])
	const cuantasNoticias = useMemo(() => {
		const m = new Map<number, number>()
		for (const p of todas)
			if (p.plantilla === "noticia" && p.padreId) m.set(p.padreId, (m.get(p.padreId) ?? 0) + 1)
		return m
	}, [todas])
	const arbol = useMemo(() => construirArbol(paginas), [paginas])
	const filas = useMemo(() => aplanar(arbol), [arbol])

	const { execute } = usePost()
	const [nueva, setNueva] = useState<{ padreId: number | null } | null>(null)
	const [moviendo, setMoviendo] = useState<Pagina | null>(null)
	const [eliminando, setEliminando] = useState<Pagina | null>(null)

	async function accion(url: string, body: unknown, exito: string, metodo: "put" | "post" = "put") {
		const res = await execute({ url, body, method: metodo })
		if (res.ok) {
			toast.success(exito)
			void refetch()
			void sitio.refetch()
		} else toast.error(mensajeError(res))
	}

	function moverEntreHermanos(n: NodoPagina, delta: -1 | 1) {
		const hermanos = filas.filter((f) => f.pagina.padreId === n.pagina.padreId)
		const indice = hermanos.findIndex((h) => h.pagina.id === n.pagina.id) + delta
		void accion(
			`${BASE}/paginas/${n.pagina.id}/mover`,
			{ padreId: n.pagina.padreId, indice },
			"Orden actualizado.",
		)
	}

	return (
		<PageShell>
			<SitioEncabezado
				sitio={sitio.response?.data}
				sitioId={sitioId}
				pestana="paginas"
				actions={
					puede.editar && (
						<Button onClick={() => setNueva({ padreId: null })}>
							<Plus className="size-4" /> Nueva página
						</Button>
					)
				}
			/>

			<Card className="gap-0 overflow-hidden py-0">
				<CardContent className="p-0">
					{error ? (
						<ErrorState error={error} onRetry={refetch} />
					) : (
						<Table className="table-fixed">
							<TableHeader>
								<TableRow>
									<TableHead>Página</TableHead>
									<TableHead className="w-64 max-xl:hidden xl:table-cell">Dirección</TableHead>
									<TableHead className="w-36">Estado</TableHead>
									<TableHead className="w-24 max-md:hidden md:table-cell">En menú</TableHead>
									<TableHead className="w-40 text-right max-md:hidden md:table-cell">
										Actualizada
									</TableHead>
									<TableHead className="w-12">
										<span className="sr-only">Acciones</span>
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{loading && paginas.length === 0 && <TablaSkeleton rows={6} cols={COLUMNAS} />}
								{!loading && paginas.length === 0 && (
									<TableRow>
										<TableCell colSpan={COLUMNAS}>
											<EmptyState
												icon={<FileText className="size-10" strokeWidth={1.5} />}
												title="El sitio no tiene páginas"
												description="La primera que crees será la página de inicio."
												action={
													puede.editar && (
														<Button size="sm" onClick={() => setNueva({ padreId: null })}>
															<Plus className="size-4" /> Nueva página
														</Button>
													)
												}
											/>
										</TableCell>
									</TableRow>
								)}
								{filas.map((n) => {
									const p = n.pagina
									const hermanos = filas.filter((f) => f.pagina.padreId === p.padreId)
									const pos = hermanos.findIndex((h) => h.pagina.id === p.id)
									return (
										<TableRow
											key={p.id}
											className="hover:bg-muted/50 h-12 cursor-pointer"
											onClick={() => navigate(`${RUTA}/paginas/${p.id}`)}
										>
											<TableCell className="truncate">
												{/* Sangría por nivel con la escala de 8 pt (ps-6 por nivel). */}
												<span
													className={[
														"flex min-w-0 items-center gap-2",
														n.nivel === 2
															? "ps-6"
															: n.nivel === 3
																? "ps-12"
																: n.nivel >= 4
																	? "ps-16"
																	: "",
													].join(" ")}
												>
													{p.esInicio && (
														<Home
															className="text-muted-foreground size-4 shrink-0"
															aria-label="Página de inicio"
														/>
													)}
													<span className="truncate font-medium" title={p.tituloMenu}>
														{p.tituloMenu}
														{p.plantilla === "narrativa" && (
															<span className="text-muted-foreground ms-2 text-xs font-normal">
																· Escena 3D
															</span>
														)}
														{cuantasNoticias.get(p.id) ? (
															<span className="text-muted-foreground ms-2 text-xs font-normal">
																· {cuantasNoticias.get(p.id)} noticia(s) en la pestaña Noticias
															</span>
														) : null}
													</span>
												</span>
											</TableCell>
											<TableCell
												className="text-muted-foreground truncate font-mono text-xs max-xl:hidden xl:table-cell"
												title={`/${p.ruta}`}
											>
												/{p.ruta}
											</TableCell>
											<TableCell>
												<EstadoPaginaBadge estado={p.estado} />
											</TableCell>
											<TableCell className="max-md:hidden md:table-cell">
												{p.enMenu ? "Sí" : <Badge variant="outline">Oculta</Badge>}
											</TableCell>
											<TableCell className="text-muted-foreground text-right text-xs tabular-nums max-md:hidden md:table-cell">
												{fecha(p.updatedAt)}
											</TableCell>
											<TableCell onClick={(e) => e.stopPropagation()}>
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<Button
															variant="ghost"
															size="icon"
															className="size-8"
															aria-label={`Acciones de ${p.tituloMenu}`}
														>
															<MoreHorizontal className="size-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem onSelect={() => navigate(`${RUTA}/paginas/${p.id}`)}>
															<FileText className="size-4" /> Abrir
														</DropdownMenuItem>
														{puede.editar && (
															<>
																<DropdownMenuItem
																	onSelect={() => navigate(`${RUTA}/paginas/${p.id}/editar`)}
																>
																	<Pencil className="size-4" /> Editar contenido
																</DropdownMenuItem>
																<DropdownMenuItem
																	onSelect={() => setNueva({ padreId: p.id })}
																	disabled={n.nivel >= 4}
																>
																	<FilePlus2 className="size-4" /> Nueva subpágina
																</DropdownMenuItem>
																<DropdownMenuSeparator />
																<DropdownMenuItem
																	disabled={pos <= 0}
																	onSelect={() => moverEntreHermanos(n, -1)}
																>
																	<ArrowUp className="size-4" /> Subir en el menú
																</DropdownMenuItem>
																<DropdownMenuItem
																	disabled={pos >= hermanos.length - 1}
																	onSelect={() => moverEntreHermanos(n, 1)}
																>
																	<ArrowDown className="size-4" /> Bajar en el menú
																</DropdownMenuItem>
																<DropdownMenuItem onSelect={() => setMoviendo(p)}>
																	<MoveRight className="size-4" /> Mover a otra sección…
																</DropdownMenuItem>
																<DropdownMenuItem
																	onSelect={() =>
																		accion(
																			`${BASE}/paginas/${p.id}/estructura`,
																			{ enMenu: !p.enMenu },
																			p.enMenu
																				? "La página ya no aparece en el menú."
																				: "La página aparece en el menú.",
																		)
																	}
																>
																	<EyeOff className="size-4" />{" "}
																	{p.enMenu ? "Ocultar del menú" : "Mostrar en el menú"}
																</DropdownMenuItem>
																{!p.esInicio && (
																	<DropdownMenuItem
																		onSelect={() =>
																			accion(
																				`${BASE}/paginas/${p.id}/estructura`,
																				{ esInicio: true },
																				"Página de inicio actualizada.",
																			)
																		}
																	>
																		<Home className="size-4" /> Marcar como inicio
																	</DropdownMenuItem>
																)}
																<DropdownMenuSeparator />
																<DropdownMenuItem
																	className="text-destructive"
																	onSelect={() => setEliminando(p)}
																>
																	<Trash2 className="size-4" /> Eliminar…
																</DropdownMenuItem>
															</>
														)}
													</DropdownMenuContent>
												</DropdownMenu>
											</TableCell>
										</TableRow>
									)
								})}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<NuevaPaginaDialog
				// key: cada apertura (y cada padre preseleccionado) monta el diálogo limpio.
				key={nueva ? `nueva-${nueva.padreId ?? "raiz"}` : "cerrado"}
				sitioId={sitioId}
				paginas={filas}
				padreInicial={nueva?.padreId ?? null}
				open={nueva !== null}
				onOpenChange={(v) => !v && setNueva(null)}
				onCreada={(p) => navigate(`${RUTA}/paginas/${p.id}/editar`)}
			/>
			<MoverDialog
				pagina={moviendo}
				arbol={arbol}
				filas={filas}
				onOpenChange={(v) => !v && setMoviendo(null)}
				onMover={(padreId) => {
					if (!moviendo) return
					const hermanos = filas.filter(
						(f) => f.pagina.padreId === padreId && f.pagina.id !== moviendo.id,
					)
					void accion(
						`${BASE}/paginas/${moviendo.id}/mover`,
						{ padreId, indice: hermanos.length },
						"Página movida.",
					)
					setMoviendo(null)
				}}
			/>
			<EliminarPaginaDialog
				pagina={eliminando}
				puedePublicar={puede.publicar}
				onOpenChange={(v) => !v && setEliminando(null)}
				onEliminada={() => {
					setEliminando(null)
					void refetch()
					void sitio.refetch()
				}}
			/>
		</PageShell>
	)
}

const SIN_PADRE = "raiz"

function SelectPadre({
	id,
	valor,
	opciones,
	onChange,
}: {
	id: string
	valor: number | null
	opciones: NodoPagina[]
	onChange: (v: number | null) => void
}) {
	return (
		<Select
			value={valor === null ? SIN_PADRE : String(valor)}
			onValueChange={(v) => onChange(v === SIN_PADRE ? null : Number(v))}
		>
			<SelectTrigger id={id} className="bg-card h-9 w-full">
				<SelectValue className="truncate" />
			</SelectTrigger>
			<SelectContent>
				<SelectItem value={SIN_PADRE}>Ninguna (menú principal)</SelectItem>
				{opciones.map((n) => (
					<SelectItem key={n.pagina.id} value={String(n.pagina.id)}>
						{"— ".repeat(n.nivel - 1)}
						{n.pagina.tituloMenu}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}

/** Alta de página (§8: 4 campos → modal). Al crearla se abre su editor. */
function NuevaPaginaDialog({
	sitioId,
	paginas,
	padreInicial,
	open,
	onOpenChange,
	onCreada,
}: {
	sitioId: number
	paginas: NodoPagina[]
	padreInicial: number | null
	open: boolean
	onOpenChange: (v: boolean) => void
	onCreada: (p: Pagina) => void
}) {
	const { execute, loading } = usePost()
	const [titulo, setTitulo] = useState("")
	const [slug, setSlug] = useState("")
	const [slugTocado, setSlugTocado] = useState(false)
	const [padreId, setPadreId] = useState<number | null>(padreInicial)
	const [enMenu, setEnMenu] = useState(true)
	const [errores, setErrores] = useState<Record<string, string>>({})

	const padre = paginas.find((n) => n.pagina.id === padreId)?.pagina
	const disponibles = paginas.filter((n) => n.nivel < 4)

	async function crear() {
		const res = await execute({
			url: `${BASE}/sitios/${sitioId}/paginas`,
			body: { titulo, slug: slug || undefined, padreId, enMenu },
		})
		if (res.ok) {
			toast.success("Página creada como borrador.")
			onOpenChange(false)
			onCreada(res.data as Pagina)
			return
		}
		setErrores((res.detalle as Record<string, string> | undefined) ?? {})
		toast.error(mensajeError(res, "No se pudo crear la página."))
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Nueva página</DialogTitle>
					<DialogDescription>
						Se crea como borrador: no se ve en internet hasta publicarla.
					</DialogDescription>
				</DialogHeader>
				<FormGrid>
					<Field label="Título" span={12} required error={errores.titulo} htmlFor="pagina-titulo">
						<Input
							id="pagina-titulo"
							className="bg-card h-9 w-full"
							maxLength={300}
							value={titulo}
							onChange={(e) => {
								setTitulo(e.target.value)
								if (!slugTocado) setSlug(slugificar(e.target.value))
							}}
						/>
					</Field>
					<Field label="Dentro de" span={12} htmlFor="pagina-padre">
						<SelectPadre
							id="pagina-padre"
							valor={padreId}
							opciones={disponibles}
							onChange={setPadreId}
						/>
					</Field>
					<Field
						label="Dirección"
						span={12}
						required
						error={errores.slug}
						hint={`Quedará en /${padre ? `${padre.ruta}/` : ""}${slug || "…"}`}
						htmlFor="pagina-slug"
					>
						<Input
							id="pagina-slug"
							className="bg-card h-9 w-full font-mono"
							maxLength={120}
							value={slug}
							onChange={(e) => {
								setSlugTocado(true)
								setSlug(e.target.value.toLowerCase())
							}}
						/>
					</Field>
					<div className="flex items-center gap-2 sm:col-span-12">
						<Checkbox
							id="pagina-menu"
							checked={enMenu}
							onCheckedChange={(v) => setEnMenu(v === true)}
						/>
						<Label htmlFor="pagina-menu" className="text-sm font-normal">
							Mostrar en el menú del sitio
						</Label>
					</div>
				</FormGrid>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={crear} disabled={loading}>
						{loading && <Loader2 className="size-4 animate-spin" />}
						Crear y editar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

function MoverDialog({
	pagina,
	arbol,
	filas,
	onOpenChange,
	onMover,
}: {
	pagina: Pagina | null
	arbol: NodoPagina[]
	filas: NodoPagina[]
	onOpenChange: (v: boolean) => void
	onMover: (padreId: number | null) => void
}) {
	const [destino, setDestino] = useState<number | null>(null)
	const excluidas = pagina ? subarbol(arbol, pagina.id) : new Set<number>()
	const opciones = filas.filter((n) => !excluidas.has(n.pagina.id) && n.nivel < 4)
	return (
		<Dialog
			open={pagina !== null}
			onOpenChange={(v) => {
				if (v && pagina) setDestino(pagina.padreId)
				onOpenChange(v)
			}}
		>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Mover “{pagina?.tituloMenu}”</DialogTitle>
					<DialogDescription>
						Se mueve con todas sus subpáginas. Si ya estaba publicada, la dirección vieja redirige a
						la nueva.
					</DialogDescription>
				</DialogHeader>
				{/* Dentro de FormGrid: suelto, el `sm:col-span-12` del campo partiría en 12 columnas
				    la rejilla del DialogContent. */}
				<FormGrid>
					<Field label="Nueva ubicación" span={12} htmlFor="mover-destino">
						<SelectPadre
							id="mover-destino"
							valor={destino}
							opciones={opciones}
							onChange={setDestino}
						/>
					</Field>
				</FormGrid>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={() => onMover(destino)} disabled={destino === pagina?.padreId}>
						Mover
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

/** Confirmación destructiva que nombra el objeto (§10); si está publicada pide el motivo. */
export function EliminarPaginaDialog({
	pagina,
	puedePublicar,
	onOpenChange,
	onEliminada,
}: {
	pagina: Pagina | null
	puedePublicar: boolean
	onOpenChange: (v: boolean) => void
	onEliminada: () => void
}) {
	const { execute, loading } = usePost()
	const [motivo, setMotivo] = useState("")
	const enLinea = pagina?.estado === "publicada" || pagina?.estado === "con_cambios"
	const bloqueada = enLinea && !puedePublicar

	async function eliminar() {
		if (!pagina) return
		const res = await execute({
			url: `${BASE}/paginas/${pagina.id}`,
			method: "delete",
			body: enLinea ? { motivo } : {},
		})
		if (res.ok) {
			toast.success(`Se eliminó la página “${pagina.tituloMenu}”.`)
			onEliminada()
		} else toast.error(mensajeError(res, "No se pudo eliminar la página."))
	}

	return (
		<AlertDialog
			open={pagina !== null}
			onOpenChange={(v) => {
				if (v) setMotivo("")
				onOpenChange(v)
			}}
		>
			<AlertDialogContent className="sm:max-w-md">
				<AlertDialogHeader>
					<AlertDialogTitle>¿Eliminar “{pagina?.tituloMenu}”?</AlertDialogTitle>
					<AlertDialogDescription>
						{bloqueada
							? "La página está publicada. Solo un publicador del sitio puede retirarla de internet y eliminarla."
							: enLinea
								? "La página está publicada: dejará de verse en internet en cuanto la elimine. Su historial se conserva."
								: "La página nunca se publicó. Su historial de versiones se conserva."}
					</AlertDialogDescription>
				</AlertDialogHeader>
				{enLinea && !bloqueada && (
					<div className="space-y-2">
						<Label htmlFor="eliminar-motivo" className="text-sm font-medium">
							Motivo <span className="text-destructive">*</span>
						</Label>
						<Textarea
							id="eliminar-motivo"
							rows={3}
							className="bg-card w-full"
							maxLength={500}
							value={motivo}
							onChange={(e) => setMotivo(e.target.value)}
						/>
					</div>
				)}
				<AlertDialogFooter>
					<AlertDialogCancel>Cancelar</AlertDialogCancel>
					{!bloqueada && (
						<AlertDialogAction
							className={buttonVariants({ variant: "destructive" })}
							onClick={(e) => {
								e.preventDefault()
								void eliminar()
							}}
							disabled={loading}
						>
							{loading && <Loader2 className="size-4 animate-spin" />}
							Eliminar página
						</AlertDialogAction>
					)}
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
