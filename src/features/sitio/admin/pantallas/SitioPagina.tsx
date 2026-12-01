import { useState } from "react"
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	Card,
	CardContent,
	CardHeader,
	CardTitle,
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
	Skeleton,
	Textarea,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import {
	CircleAlert,
	CloudOff,
	CloudUpload,
	History,
	Loader2,
	MoreHorizontal,
	Pencil,
	Settings2,
	Trash2,
	Undo2,
} from "lucide-react"
import {
	Field,
	FormGrid,
	BackLink,
	PageHeader,
	PageShell,
	ErrorState,
} from "@/features/sitio/admin/compat/layout"
import { fecha, mensajeError } from "@/features/sitio/admin/formato"
import { EstadoPaginaBadge } from "@/features/sitio/admin/Insignias"
import { usePuede } from "@/features/sitio/admin/permisos"
import {
	BASE,
	RUTA,
	type DetallePagina,
	type Pagina,
	type VistaPrevia as TVistaPrevia,
} from "@/features/sitio/admin/tipos"
import { VistaPrevia } from "@/features/sitio/admin/VistaPrevia"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"
import { EliminarPaginaDialog } from "./SitioPaginas"
import { AvisoPlantilla } from "@/features/sitio/admin/AvisoPlantilla"

/** Métrica de altura fija para el resumen de la Plantilla B (§5.3). */
function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
	return (
		<Card className="gap-2 py-4">
			<CardContent className="space-y-1">
				<p className="text-muted-foreground text-xs">{etiqueta}</p>
				<div className="min-h-6 truncate text-sm font-medium">{children}</div>
			</CardContent>
		</Card>
	)
}

/**
 * Plantilla B (§5.3): una página del sitio en SOLO LECTURA. Muestra el borrador tal como se
 * verá publicado; editar, publicar y retirar son acciones explícitas.
 */
export function SitioPagina() {
	const paginaId = Number(useSigmaParams().paginaId)
	const navigate = useSigmaNavigate()
	const detalle = useFetch<{ data: DetallePagina }>({ url: `${BASE}/paginas/${paginaId}` })
	const previa = useFetch<{ data: TVistaPrevia }>({
		url: `${BASE}/paginas/${paginaId}/vista-previa`,
		enabled: Boolean(detalle.response?.data?.borrador),
	})
	const d = detalle.response?.data
	const pagina = d?.pagina
	const puede = usePuede(d?.miRol)
	const { execute, loading: descartando } = usePost()

	const [publicando, setPublicando] = useState(false)
	const [retirando, setRetirando] = useState(false)
	const [estructura, setEstructura] = useState(false)
	const [eliminando, setEliminando] = useState(false)

	const recargar = () => {
		void detalle.refetch()
		void previa.refetch()
	}

	async function descartar() {
		const res = await execute({ url: `${BASE}/paginas/${paginaId}/descartar-cambios` })
		if (res.ok) {
			toast.success("Se descartaron los cambios: el borrador vuelve a ser lo publicado.")
			recargar()
		} else toast.error(mensajeError(res))
	}

	if (detalle.error) {
		return (
			<PageShell>
				<PageHeader breadcrumb={<BackLink to={RUTA}>Páginas del sitio</BackLink>} title="Página" />
				<Card>
					<CardContent>
						<ErrorState error={detalle.error} onRetry={detalle.refetch} />
					</CardContent>
				</Card>
			</PageShell>
		)
	}

	const hayPendiente =
		pagina &&
		(pagina.estado === "borrador" ||
			pagina.estado === "con_cambios" ||
			pagina.estado === "despublicada")
	const enLinea = pagina?.estado === "publicada" || pagina?.estado === "con_cambios"

	return (
		<PageShell>
			<PageHeader
				breadcrumb={<BackLink to={pagina ? `${RUTA}` : RUTA}>Páginas del sitio</BackLink>}
				title={pagina?.tituloMenu ?? "Cargando…"}
				description={pagina ? `/${pagina.ruta}` : undefined}
				actions={
					pagina && (
						<>
							{puede.editar && (
								<Button
									variant="outline"
									onClick={() => navigate(`${RUTA}/paginas/${paginaId}/editar`)}
								>
									<Pencil className="size-4" /> Editar contenido
								</Button>
							)}
							{puede.publicar && hayPendiente && (
								<Button onClick={() => setPublicando(true)}>
									<CloudUpload className="size-4" /> Publicar
								</Button>
							)}
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button variant="outline" size="icon" aria-label="Más acciones">
										<MoreHorizontal className="size-4" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuItem
										onSelect={() => navigate(`${RUTA}/paginas/${paginaId}/historial`)}
									>
										<History className="size-4" /> Historial de versiones
									</DropdownMenuItem>
									{puede.editar && (
										<DropdownMenuItem onSelect={() => setEstructura(true)}>
											<Settings2 className="size-4" /> Dirección y menú…
										</DropdownMenuItem>
									)}
									{puede.publicar && enLinea && (
										<DropdownMenuItem onSelect={() => setRetirando(true)}>
											<CloudOff className="size-4" /> Retirar de internet…
										</DropdownMenuItem>
									)}
									{puede.editar && (
										<>
											<DropdownMenuSeparator />
											<DropdownMenuItem
												className="text-destructive"
												onSelect={() => setEliminando(true)}
											>
												<Trash2 className="size-4" /> Eliminar…
											</DropdownMenuItem>
										</>
									)}
								</DropdownMenuContent>
							</DropdownMenu>
						</>
					)
				}
			/>

			<AvisoPlantilla plantilla={pagina?.plantilla} />

			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<Dato etiqueta="Estado">
					{pagina ? (
						<EstadoPaginaBadge estado={pagina.estado} />
					) : (
						<Skeleton className="h-5 w-24" />
					)}
				</Dato>
				<Dato etiqueta="Borrador">
					{pagina?.borradorNumero
						? `Versión ${pagina.borradorNumero} · ${d?.borrador?.autor ?? ""}`
						: "—"}
				</Dato>
				<Dato etiqueta="Publicada">
					{pagina?.publicadaNumero
						? [`Versión ${pagina.publicadaNumero}`, fecha(pagina.publicadaEn, false)]
								.filter(Boolean)
								.join(" · ")
						: "Nunca"}
				</Dato>
				<Dato etiqueta="En el menú">
					{pagina ? (pagina.esInicio ? "Página de inicio" : pagina.enMenu ? "Sí" : "Oculta") : ""}
				</Dato>
			</div>

			{pagina?.estado === "con_cambios" && (
				<Alert>
					<CircleAlert className="size-4" />
					<AlertTitle>Hay cambios sin publicar</AlertTitle>
					<AlertDescription className="flex flex-wrap items-center gap-3">
						<span>
							Internet sigue mostrando la versión {pagina.publicadaNumero}. Abajo ve el borrador
							(versión {pagina.borradorNumero}).
						</span>
						{puede.editar && (
							<Button variant="outline" size="sm" onClick={descartar} disabled={descartando}>
								{descartando ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Undo2 className="size-4" />
								)}
								Descartar cambios
							</Button>
						)}
					</AlertDescription>
				</Alert>
			)}
			{d?.borrador && d.borrador.erroresEsquema.length > 0 && (
				<Alert variant="destructive">
					<CircleAlert className="size-4" />
					<AlertTitle>El borrador tiene errores</AlertTitle>
					<AlertDescription>
						Ábralo en el editor para corregirlos antes de publicar.
					</AlertDescription>
				</Alert>
			)}

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Vista previa del borrador</CardTitle>
				</CardHeader>
				<CardContent>
					{previa.error ? (
						<ErrorState error={previa.error} onRetry={previa.refetch} />
					) : !previa.response?.data ? (
						<Skeleton className="h-96 w-full" />
					) : previa.response.data.pagina.bloques.length === 0 ? (
						<p className="text-muted-foreground py-12 text-center text-sm">
							La página todavía no tiene contenido. Use “Editar contenido”.
						</p>
					) : (
						<VistaPrevia pagina={previa.response.data.pagina} firma={previa.response.data.firma} />
					)}
				</CardContent>
			</Card>

			{pagina && d?.borrador && (
				<PublicarDialog
					key={publicando ? "abierto" : "cerrado"}
					pagina={pagina}
					versionId={d.borrador.id}
					versionNumero={d.borrador.numero}
					open={publicando}
					onOpenChange={setPublicando}
					onHecho={() => {
						setPublicando(false)
						recargar()
					}}
				/>
			)}
			{pagina && (
				<RetirarDialog
					key={retirando ? "r-abierto" : "r-cerrado"}
					pagina={pagina}
					open={retirando}
					onOpenChange={setRetirando}
					onHecho={() => {
						setRetirando(false)
						recargar()
					}}
				/>
			)}
			{pagina && (
				<EstructuraDialog
					key={estructura ? "e-abierto" : "e-cerrado"}
					pagina={pagina}
					open={estructura}
					onOpenChange={setEstructura}
					onHecho={() => {
						setEstructura(false)
						recargar()
					}}
				/>
			)}
			<EliminarPaginaDialog
				pagina={eliminando && pagina ? pagina : null}
				puedePublicar={puede.publicar}
				onOpenChange={(v) => !v && setEliminando(false)}
				onEliminada={() => navigate(pagina ? `${RUTA}` : RUTA)}
			/>
		</PageShell>
	)
}

function MotivoField({
	id,
	valor,
	onChange,
	error,
}: {
	id: string
	valor: string
	onChange: (v: string) => void
	error?: string
}) {
	return (
		<div className="space-y-2">
			<Label htmlFor={id} className="text-sm font-medium">
				Motivo <span className="text-destructive">*</span>
			</Label>
			<Textarea
				id={id}
				rows={3}
				className="bg-card w-full"
				maxLength={500}
				value={valor}
				aria-invalid={Boolean(error) || undefined}
				onChange={(e) => onChange(e.target.value)}
			/>
			<p
				className={
					error ? "text-destructive min-h-5 text-xs" : "text-muted-foreground min-h-5 text-xs"
				}
			>
				{error ?? "Queda en la bitácora de publicación."}
			</p>
		</div>
	)
}

function avisar(res: { data?: { avisos?: Array<{ mensaje: string }> } }) {
	for (const a of res.data?.avisos ?? []) toast.warning(a.mensaje, { duration: 10_000 })
}

/** Publicar = poner en internet la versión REVISADA (si el borrador cambió, el backend responde 409). */
function PublicarDialog({
	pagina,
	versionId,
	versionNumero,
	open,
	onOpenChange,
	onHecho,
}: {
	pagina: Pagina
	versionId: number
	versionNumero: number
	open: boolean
	onOpenChange: (v: boolean) => void
	onHecho: () => void
}) {
	const [motivo, setMotivo] = useState("")
	const [error, setError] = useState<string>()
	const { execute, loading } = usePost()
	async function publicar() {
		const res = await execute({
			url: `${BASE}/paginas/${pagina.id}/publicar`,
			body: { motivo, versionId },
		})
		if (res.ok) {
			toast.success(`“${pagina.tituloMenu}” está publicada.`)
			avisar(res)
			onHecho()
			return
		}
		setError((res.detalle as Record<string, string> | undefined)?.motivo)
		toast.error(mensajeError(res, "No se pudo publicar."))
	}
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Publicar “{pagina.tituloMenu}”</DialogTitle>
					<DialogDescription>
						La versión {versionNumero} se verá en internet en /{pagina.ruta}
						{pagina.estado === "con_cambios"
							? ` y reemplaza a la versión ${pagina.publicadaNumero}`
							: ""}
						.
					</DialogDescription>
				</DialogHeader>
				<MotivoField id="publicar-motivo" valor={motivo} onChange={setMotivo} error={error} />
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={publicar} disabled={loading}>
						{loading && <Loader2 className="size-4 animate-spin" />}
						Publicar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

function RetirarDialog({
	pagina,
	open,
	onOpenChange,
	onHecho,
}: {
	pagina: Pagina
	open: boolean
	onOpenChange: (v: boolean) => void
	onHecho: () => void
}) {
	const [motivo, setMotivo] = useState("")
	const [error, setError] = useState<string>()
	const { execute, loading } = usePost()
	async function retirar() {
		const res = await execute({ url: `${BASE}/paginas/${pagina.id}/despublicar`, body: { motivo } })
		if (res.ok) {
			toast.success(`“${pagina.tituloMenu}” ya no se ve en internet.`)
			avisar(res)
			onHecho()
			return
		}
		setError((res.detalle as Record<string, string> | undefined)?.motivo)
		toast.error(mensajeError(res, "No se pudo retirar."))
	}
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Retirar “{pagina.tituloMenu}” de internet</DialogTitle>
					<DialogDescription>
						Deja de verse junto con sus subpáginas. El contenido y su historial se conservan y se
						puede volver a publicar.
					</DialogDescription>
				</DialogHeader>
				<MotivoField id="retirar-motivo" valor={motivo} onChange={setMotivo} error={error} />
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button variant="destructive" onClick={retirar} disabled={loading}>
						{loading && <Loader2 className="size-4 animate-spin" />}
						Retirar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

/** Etiqueta del menú, dirección y visibilidad (§8: 3 campos → modal). Aplica al instante. */
function EstructuraDialog({
	pagina,
	open,
	onOpenChange,
	onHecho,
}: {
	pagina: Pagina
	open: boolean
	onOpenChange: (v: boolean) => void
	onHecho: () => void
}) {
	const [tituloMenu, setTituloMenu] = useState(pagina.tituloMenu)
	const [slug, setSlug] = useState(pagina.slug)
	const [enMenu, setEnMenu] = useState(pagina.enMenu)
	const [errores, setErrores] = useState<Record<string, string>>({})
	const { execute, loading } = usePost()
	const base = pagina.ruta.slice(0, pagina.ruta.length - pagina.slug.length)
	const yaPublicada = pagina.estado !== "borrador"
	async function guardar() {
		const res = await execute({
			url: `${BASE}/paginas/${pagina.id}/estructura`,
			method: "put",
			body: {
				...(tituloMenu !== pagina.tituloMenu ? { tituloMenu } : {}),
				...(slug !== pagina.slug ? { slug } : {}),
				...(enMenu !== pagina.enMenu ? { enMenu } : {}),
			},
		})
		if (res.ok) {
			toast.success("Cambios aplicados.")
			onHecho()
			return
		}
		setErrores((res.detalle as Record<string, string> | undefined) ?? {})
		toast.error(mensajeError(res))
	}
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Dirección y menú</DialogTitle>
					<DialogDescription>
						Estos cambios se aplican al instante, sin pasar por borrador.
					</DialogDescription>
				</DialogHeader>
				<FormGrid>
					<Field
						label="Etiqueta en el menú"
						span={12}
						required
						error={errores.tituloMenu}
						htmlFor="est-titulo"
					>
						<Input
							id="est-titulo"
							className="bg-card h-9 w-full"
							maxLength={150}
							value={tituloMenu}
							onChange={(e) => setTituloMenu(e.target.value)}
						/>
					</Field>
					<Field
						label="Dirección"
						span={12}
						required
						error={errores.slug}
						hint={
							yaPublicada && slug !== pagina.slug
								? `/${base}${pagina.slug} redirigirá a /${base}${slug}`
								: `/${base}${slug}`
						}
						htmlFor="est-slug"
					>
						<Input
							id="est-slug"
							className="bg-card h-9 w-full font-mono"
							maxLength={120}
							value={slug}
							onChange={(e) => setSlug(e.target.value.toLowerCase())}
						/>
					</Field>
					<div className="flex items-center gap-2 sm:col-span-12">
						<Checkbox
							id="est-menu"
							checked={enMenu}
							onCheckedChange={(v) => setEnMenu(v === true)}
						/>
						<Label htmlFor="est-menu" className="text-sm font-normal">
							Mostrar en el menú del sitio
						</Label>
					</div>
				</FormGrid>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={guardar} disabled={loading}>
						{loading && <Loader2 className="size-4 animate-spin" />}
						Guardar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
