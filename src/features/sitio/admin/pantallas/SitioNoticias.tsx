import { useState } from "react"
import { TablaSkeleton as ListaSkeleton } from "@/components/layout/States"
import {
	Alert,
	AlertDescription,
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
	Switch,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import {
	EmptyState,
	ErrorState,
	PageShell,
} from "@/features/sitio/admin/compat/layout"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"
import { fechaNoticia } from "@redvida/bloques/react"
import {
	CloudUpload,
	ExternalLink,
	Eye,
	History,
	ImageOff,
	Loader2,
	MoreHorizontal,
	Newspaper,
	Pencil,
	Plus,
	Search,
	Trash2,
} from "lucide-react"
import { mensajeError, urlArchivo } from "@/features/sitio/admin/formato"
import { usePuede } from "@/features/sitio/admin/permisos"
import { SitioEncabezado, useSitio } from "@/features/sitio/admin/SitioEncabezado"
import { BASE, RUTA, type ListaNoticias, type NoticiaResumen } from "@/features/sitio/admin/tipos"
import { useFirma } from "@/features/sitio/admin/usarFirma"

const POR_PAGINA = 25
const ESTADOS = {
	todas: "Todas",
	activas: "Activas",
	inactivas: "Inactivas",
	cambios: "Con cambios sin publicar",
} as const
const formatoNumero = new Intl.NumberFormat("es-MX")

/**
 * Administrador de noticias (pestaña «Noticias»). Una noticia es una página del constructor con
 * plantilla `noticia` dentro de «Noticias», pero aquí no se ve como árbol: es una lista con
 * búsqueda, el interruptor Activa/Inactiva (publicar/despublicar) y sus vistas. Crear una noticia
 * genera su página sola; el contenido se escribe en el editor de siempre.
 */
export function SitioNoticias() {
	const sitioId = Number(useSigmaParams().sitioId)
	const navigate = useSigmaNavigate()
	const sitio = useSitio(sitioId)
	const puede = usePuede(sitio.response?.data?.miRol)
	const firma = useFirma(sitioId)
	const { execute } = usePost()

	const [q, setQ] = useState("")
	const [estado, setEstado] = useState<keyof typeof ESTADOS>("todas")
	const [pagina, setPagina] = useState(1)
	const [nueva, setNueva] = useState(false)
	const [cambiando, setCambiando] = useState<number | null>(null)
	const [eliminando, setEliminando] = useState<NoticiaResumen | null>(null)

	const { response, loading, error, refetch } = useFetch<{ data: ListaNoticias }>({
		url: `${BASE}/sitios/${sitioId}/noticias`,
		qs: {
			q: q || undefined,
			estado: estado === "todas" ? undefined : estado,
			pagina,
			porPagina: POR_PAGINA,
		},
		enabled: sitioId > 0,
	})
	const datos = response?.data
	const noticias = datos?.elementos ?? []
	const total = datos?.total ?? 0
	const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
	const seccionSinPublicar =
		datos?.seccion && datos.seccion.estado !== "publicada" && datos.seccion.estado !== "con_cambios"

	async function alternar(n: NoticiaResumen, activar: boolean) {
		setCambiando(n.id)
		const res = await execute({
			url: `${BASE}/noticias/${n.id}/${activar ? "activar" : "desactivar"}`,
			method: "post",
			body: {},
		})
		setCambiando(null)
		if (res.ok) {
			toast.success(
				activar
					? n.conCambios
						? "Cambios publicados."
						: "Noticia activada: ya se ve en el sitio."
					: "Noticia desactivada.",
			)
			void refetch()
		} else {
			toast.error(mensajeError(res, activar ? "No se pudo activar." : "No se pudo desactivar."))
		}
	}

	async function eliminar(n: NoticiaResumen) {
		const res = await execute({
			url: `${BASE}/paginas/${n.id}`,
			method: "delete",
			body: n.activa ? { motivo: "Noticia eliminada desde el administrador de noticias" } : {},
		})
		setEliminando(null)
		if (res.ok) {
			toast.success("Noticia eliminada.")
			void refetch()
		} else toast.error(mensajeError(res, "No se pudo eliminar."))
	}

	const acciones = (n: NoticiaResumen) => (
		<div className="flex items-center justify-end gap-1">
			{puede.editar && (
				<Button
					size="sm"
					variant="outline"
					onClick={() => navigate(`${RUTA}/paginas/${n.id}/editar`)}
				>
					<Pencil className="size-4" /> Editar
				</Button>
			)}
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button size="icon" variant="ghost" aria-label={`Más acciones de «${n.titulo}»`}>
						<MoreHorizontal className="size-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					{n.activa && (
						<DropdownMenuItem asChild>
							<a href={`/${n.ruta}`} target="_blank" rel="noopener noreferrer">
								<ExternalLink className="size-4" /> Ver en el sitio
							</a>
						</DropdownMenuItem>
					)}
					<DropdownMenuItem onSelect={() => navigate(`${RUTA}/paginas/${n.id}/historial`)}>
						<History className="size-4" /> Historial de versiones
					</DropdownMenuItem>
					{puede.editar && (
						<>
							<DropdownMenuSeparator />
							<DropdownMenuItem className="text-destructive" onSelect={() => setEliminando(n)}>
								<Trash2 className="size-4" /> Eliminar…
							</DropdownMenuItem>
						</>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	)

	const interruptor = (n: NoticiaResumen, donde: "tabla" | "tarjeta") => (
		<div className="flex items-center gap-2">
			{cambiando === n.id ? (
				<Loader2 className="text-muted-foreground size-4 animate-spin" aria-label="Guardando" />
			) : (
				<Switch
					id={`activa-${donde}-${n.id}`}
					checked={n.activa}
					disabled={!puede.publicar || (!n.activa && n.vacia)}
					onCheckedChange={(v) => alternar(n, v === true)}
					aria-label={`${n.activa ? "Desactivar" : "Activar"} «${n.titulo}»`}
				/>
			)}
			<Label htmlFor={`activa-${donde}-${n.id}`} className="text-sm font-normal">
				{n.activa ? "Activa" : n.vacia ? "Sin contenido" : "Inactiva"}
			</Label>
		</div>
	)

	const miniatura = (n: NoticiaResumen) =>
		n.imagenId && firma ? (
			<img
				src={urlArchivo(firma, n.imagenId)}
				alt=""
				className="bg-muted aspect-video w-24 shrink-0 rounded-md border object-cover"
			/>
		) : (
			<span
				className="bg-muted text-muted-foreground flex aspect-video w-24 shrink-0 items-center justify-center rounded-md border"
				aria-hidden="true"
			>
				<ImageOff className="size-4" />
			</span>
		)

	const datosNoticia = (n: NoticiaResumen) => (
		<div className="min-w-0 space-y-1">
			<p className="line-clamp-2 font-medium">{n.titulo}</p>
			<p className="text-muted-foreground text-xs">
				{[fechaNoticia(n.fechaNota), n.firma].filter(Boolean).join(" · ") || "Sin fecha ni autor"}
			</p>
			{n.conCambios && (
				<div className="flex flex-wrap items-center gap-2 pt-1">
					<Badge variant="outline" className="border-warning/50 text-xs">
						Cambios sin publicar
					</Badge>
					{puede.publicar && (
						<Button
							size="sm"
							variant="link"
							className="h-auto p-0 text-xs"
							onClick={() => alternar(n, true)}
						>
							<CloudUpload className="size-3.5" /> Publicar cambios
						</Button>
					)}
				</div>
			)}
		</div>
	)

	return (
		<PageShell>
			<SitioEncabezado
				sitio={sitio.response?.data}
				sitioId={sitioId}
				pestana="noticias"
				actions={
					puede.editar && (
						<Button onClick={() => setNueva(true)}>
							<Plus className="size-4" /> Nueva noticia
						</Button>
					)
				}
			/>

			{(!datos?.seccion || seccionSinPublicar) && !loading && (
				<Alert>
					<Newspaper className="size-4" />
					<AlertDescription>
						{datos?.seccion
							? "La página «Noticias» todavía no está publicada: se publicará sola al activar la primera noticia."
							: "Al crear la primera noticia se genera la página «Noticias» del sitio, con la lista de noticias."}
					</AlertDescription>
				</Alert>
			)}

			<Card className="gap-0 py-0">
				<CardContent className="flex flex-wrap items-end gap-3 py-4">
					<div className="space-y-1 max-sm:w-full sm:w-80">
						<Label htmlFor="noticias-buscar" className="text-muted-foreground text-xs">
							Buscar
						</Label>
						<div className="relative">
							<Search className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto size-4" />
							<Input
								id="noticias-buscar"
								className="bg-card h-9 ps-9"
								placeholder="Título, autor o descripción"
								value={q}
								onChange={(e) => {
									setQ(e.target.value)
									setPagina(1)
								}}
							/>
						</div>
					</div>
					<div className="space-y-1 max-sm:w-full sm:w-56">
						<Label htmlFor="noticias-estado" className="text-muted-foreground text-xs">
							Estado
						</Label>
						<Select
							value={estado}
							onValueChange={(v) => {
								setEstado(v as keyof typeof ESTADOS)
								setPagina(1)
							}}
						>
							<SelectTrigger id="noticias-estado" className="bg-card h-9 w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{Object.entries(ESTADOS).map(([valor, texto]) => (
									<SelectItem key={valor} value={valor}>
										{texto}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<p className="text-muted-foreground ms-auto text-xs">
						{total === 1 ? "1 noticia" : `${formatoNumero.format(total)} noticias`}
					</p>
				</CardContent>
			</Card>

			<Card className="gap-0 py-0">
				<CardContent className="p-0">
					{loading && !datos ? (
						<ListaSkeleton rows={6} />
					) : error ? (
						<ErrorState error={error} onRetry={() => refetch()} />
					) : noticias.length === 0 ? (
						<EmptyState
							icon={<Newspaper className="size-8" />}
							title={
								q || estado !== "todas" ? "Ninguna noticia coincide" : "Todavía no hay noticias"
							}
							description={
								q || estado !== "todas"
									? "Pruebe con otra búsqueda o estado."
									: "Cree la primera con «Nueva noticia»."
							}
						/>
					) : (
						<>
							<div className="max-xl:hidden">
								<Table className="table-fixed">
									<TableHeader>
										<TableRow className="hover:bg-transparent">
											<TableHead className="text-muted-foreground w-32 px-4 text-xs">
												Portada
											</TableHead>
											<TableHead className="text-muted-foreground px-4 text-xs">Noticia</TableHead>
											<TableHead className="text-muted-foreground w-40 px-4 text-xs">
												En el sitio
											</TableHead>
											<TableHead className="text-muted-foreground w-32 px-4 text-right text-xs">
												Vistas
											</TableHead>
											<TableHead className="w-40 px-4">
												<span className="sr-only">Acciones</span>
											</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{noticias.map((n) => (
											<TableRow key={n.id}>
												<TableCell className="px-4 py-3">{miniatura(n)}</TableCell>
												<TableCell className="px-4 py-3 whitespace-normal">
													{datosNoticia(n)}
												</TableCell>
												<TableCell className="px-4 py-3">{interruptor(n, "tabla")}</TableCell>
												<TableCell className="px-4 py-3 text-right tabular-nums">
													<span className="inline-flex items-center gap-1 font-medium">
														<Eye className="text-muted-foreground size-3.5" aria-hidden="true" />
														{formatoNumero.format(n.vistas)}
													</span>
													<span className="text-muted-foreground block text-xs">
														{formatoNumero.format(n.vistas30)} en 30 días
													</span>
												</TableCell>
												<TableCell className="px-4 py-3">{acciones(n)}</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</div>
							<ul className="divide-y xl:hidden">
								{noticias.map((n) => (
									<li key={n.id} className="space-y-3 p-4">
										<div className="flex gap-3">
											{miniatura(n)}
											{datosNoticia(n)}
										</div>
										<div className="flex flex-wrap items-center justify-between gap-3">
											{interruptor(n, "tarjeta")}
											<span className="text-muted-foreground text-xs tabular-nums">
												{formatoNumero.format(n.vistas)} vistas · {formatoNumero.format(n.vistas30)}{" "}
												en 30 días
											</span>
										</div>
										{acciones(n)}
									</li>
								))}
							</ul>
						</>
					)}
				</CardContent>
			</Card>

			{paginas > 1 && (
				<div className="flex items-center justify-end gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={pagina <= 1}
						onClick={() => setPagina((p) => p - 1)}
					>
						Anterior
					</Button>
					<span className="text-muted-foreground text-sm">
						Página {pagina} de {paginas}
					</span>
					<Button
						variant="outline"
						size="sm"
						disabled={pagina >= paginas}
						onClick={() => setPagina((p) => p + 1)}
					>
						Siguiente
					</Button>
				</div>
			)}

			<NuevaNoticiaDialog
				sitioId={sitioId}
				open={nueva}
				onOpenChange={setNueva}
				onCreada={(id) => navigate(`${RUTA}/paginas/${id}/editar`)}
			/>

			<AlertDialog open={eliminando !== null} onOpenChange={(v) => !v && setEliminando(null)}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>¿Eliminar esta noticia?</AlertDialogTitle>
						<AlertDialogDescription>
							«{eliminando?.titulo}» {eliminando?.activa ? "se retira del sitio y " : ""}deja de
							aparecer en el administrador. Su historial se conserva en la base de datos.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction onClick={() => eliminando && eliminar(eliminando)}>
							Eliminar
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</PageShell>
	)
}

/** Nueva noticia: solo el título; su página se genera sola y se abre el editor. */
function NuevaNoticiaDialog({
	sitioId,
	open,
	onOpenChange,
	onCreada,
}: {
	sitioId: number
	open: boolean
	onOpenChange: (v: boolean) => void
	onCreada: (id: number) => void
}) {
	const { execute, loading } = usePost()
	const [titulo, setTitulo] = useState("")
	const [errorTitulo, setErrorTitulo] = useState<string | undefined>()

	async function crear() {
		const res = await execute({ url: `${BASE}/sitios/${sitioId}/noticias`, body: { titulo } })
		if (res.ok) {
			toast.success("Noticia creada como borrador. Escriba su contenido.")
			onOpenChange(false)
			setTitulo("")
			onCreada((res.data as { id: number }).id)
			return
		}
		setErrorTitulo((res.detalle as Record<string, string> | undefined)?.titulo)
		toast.error(mensajeError(res, "No se pudo crear la noticia."))
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Nueva noticia</DialogTitle>
					<DialogDescription>
						Se crea como borrador con su propia página dentro de «Noticias». Después se escriben el
						autor, la fecha, la portada y el contenido.
					</DialogDescription>
				</DialogHeader>
				<form
					className="space-y-2"
					onSubmit={(e) => {
						e.preventDefault()
						void crear()
					}}
				>
					<Label htmlFor="noticia-titulo">
						Título <span className="text-destructive">*</span>
					</Label>
					<Input
						id="noticia-titulo"
						className="bg-card h-9 w-full"
						maxLength={300}
						autoFocus
						value={titulo}
						aria-invalid={Boolean(errorTitulo)}
						onChange={(e) => {
							setTitulo(e.target.value)
							setErrorTitulo(undefined)
						}}
					/>
					{errorTitulo && <p className="text-destructive text-xs">{errorTitulo}</p>}
				</form>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={() => void crear()} disabled={loading || titulo.trim().length < 3}>
						{loading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
						Crear y escribir
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
