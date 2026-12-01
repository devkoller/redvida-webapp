import { useState } from "react"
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
	Checkbox,
	CardContent,
	CardHeader,
	CardTitle,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
	Label,
	Skeleton,
	buttonVariants,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import { esImagen, etiquetaTipoArchivo, formatearBytes } from "@redvida/bloques"
import { Download, Loader2, Pencil, Trash2 } from "lucide-react"
import {
	DataItem,
	DataList,
	Field,
	FormGrid,
	BackLink,
	PageHeader,
	PageShell,
	ErrorState,
} from "@/features/sitio/admin/compat/layout"
import { fecha, mensajeError, urlArchivo } from "@/features/sitio/admin/formato"
import { usePuede } from "@/features/sitio/admin/permisos"
import { useSitio } from "@/features/sitio/admin/SitioEncabezado"
import { BASE, RUTA, type Archivo, type UsoArchivo } from "@/features/sitio/admin/tipos"
import { useFirma } from "@/features/sitio/admin/usarFirma"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"

type DetalleArchivo = Archivo & { usosDetalle: UsoArchivo[] }

/** Plantilla B (§5.3): un archivo de la biblioteca, en solo lectura, con "dónde se usa". */
export function SitioArchivo() {
	const archivoId = Number(useSigmaParams().archivoId)
	const navigate = useSigmaNavigate()
	const { response, loading, error, refetch } = useFetch<{ data: DetalleArchivo }>({
		url: `${BASE}/archivos/${archivoId}`,
	})
	const archivo = response?.data
	const sitio = useSitio(archivo?.sitioId ?? 0)
	const puede = usePuede(sitio.response?.data?.miRol)
	const firma = useFirma(archivo?.sitioId)
	const [editando, setEditando] = useState(false)
	const [eliminando, setEliminando] = useState(false)

	if (error) {
		return (
			<PageShell width="narrow">
				<PageHeader breadcrumb={<BackLink to={RUTA}>Páginas del sitio</BackLink>} title="Archivo" />
				<Card>
					<CardContent>
						<ErrorState error={error} onRetry={refetch} />
					</CardContent>
				</Card>
			</PageShell>
		)
	}

	return (
		<PageShell width="narrow">
			<PageHeader
				breadcrumb={<BackLink to={archivo ? `${RUTA}/archivos` : RUTA}>Biblioteca</BackLink>}
				title={archivo?.titulo ?? "Cargando…"}
				description={
					archivo
						? `${etiquetaTipoArchivo(archivo.extension)} · ${formatearBytes(archivo.bytes)}`
						: undefined
				}
				actions={
					archivo && (
						<>
							<a
								className={buttonVariants({ variant: "outline" })}
								href={urlArchivo(firma, archivo.id, "descargar")}
							>
								<Download className="size-4" /> Descargar
							</a>
							{puede.editar && (
								<>
									<Button variant="outline" onClick={() => setEditando(true)}>
										<Pencil className="size-4" /> Editar datos
									</Button>
									<Button
										variant="outline"
										className="text-destructive"
										onClick={() => setEliminando(true)}
									>
										<Trash2 className="size-4" /> Eliminar
									</Button>
								</>
							)}
						</>
					)
				}
			/>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Vista</CardTitle>
				</CardHeader>
				<CardContent>
					{/* Alto fijo: la página no salta cuando termina de cargar el archivo (§6.4). */}
					<div className="bg-muted flex h-96 items-center justify-center overflow-hidden rounded-md border">
						{!archivo || !firma ? (
							<Skeleton className="size-full" />
						) : esImagen(archivo.extension) ? (
							<img
								src={urlArchivo(firma, archivo.id)}
								alt={archivo.altTexto ?? ""}
								className="max-h-full max-w-full object-contain"
							/>
						) : archivo.extension === "pdf" ? (
							<iframe
								title={`Vista de ${archivo.titulo}`}
								src={urlArchivo(firma, archivo.id)}
								className="size-full"
							/>
						) : (
							<p className="text-muted-foreground px-6 text-center text-sm">
								Los archivos de {etiquetaTipoArchivo(archivo.extension)} no se pueden mostrar en el
								navegador. Use “Descargar”.
							</p>
						)}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Datos</CardTitle>
				</CardHeader>
				<CardContent>
					{loading && !archivo ? (
						<Skeleton className="h-40 w-full" />
					) : (
						archivo && (
							<DataList>
								<DataItem label="Título visible" span={12} value={archivo.titulo} />
								<DataItem label="Nombre al descargar" span={6} value={archivo.nombreDescarga} />
								<DataItem label="Nombre original" span={6} value={archivo.nombreOriginal} />
								<DataItem label="Año" span={3} value={archivo.anio} />
								<DataItem label="Tamaño" span={3} value={formatearBytes(archivo.bytes)} />
								<DataItem
									label="Estado"
									span={6}
									value={
										archivo.publico ? (
											<Badge className="bg-success text-success-foreground">Público</Badge>
										) : (
											<Badge variant="secondary">No publicado</Badge>
										)
									}
								/>
								<DataItem
									label="Etiquetas"
									span={12}
									value={archivo.etiquetas.length > 0 ? archivo.etiquetas.join(", ") : null}
								/>
								{esImagen(archivo.extension) && (
									<DataItem label="Texto alternativo" span={12} value={archivo.altTexto} />
								)}
								{archivo.extension === "pdf" && (
									<DataItem
										label="En el sitio"
										span={12}
										value={
											archivo.soloLectura ? (
												<Badge variant="secondary">Solo consulta: sin descargar ni imprimir</Badge>
											) : (
												"Se puede ver y descargar"
											)
										}
									/>
								)}
								<DataItem
									label="Descripción"
									span={12}
									value={
										archivo.descripcion && (
											<span className="whitespace-pre-wrap">{archivo.descripcion}</span>
										)
									}
								/>
								<DataItem label="Subido por" span={6} value={archivo.subidoPor} />
								<DataItem label="Fecha" span={6} value={fecha(archivo.createdAt)} />
							</DataList>
						)
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Dónde se usa</CardTitle>
				</CardHeader>
				<CardContent>
					{archivo && archivo.usosDetalle.length === 0 ? (
						<p className="text-muted-foreground text-sm">Ninguna página lo usa todavía.</p>
					) : (
						<ul className="divide-y rounded-md border">
							{archivo?.usosDetalle.map((u) => (
								<li key={u.paginaId}>
									<button
										type="button"
										className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
										onClick={() => navigate(`${RUTA}/paginas/${u.paginaId}`)}
									>
										<span className="min-w-0">
											<span className="block truncate text-sm font-medium">{u.tituloMenu}</span>
											<span className="text-muted-foreground block truncate font-mono text-xs">
												/{u.ruta}
											</span>
										</span>
										<span className="flex shrink-0 gap-2">
											{u.enPublicada && (
												<Badge className="bg-success text-success-foreground">Publicada</Badge>
											)}
											{u.enBorrador && !u.enPublicada && (
												<Badge variant="secondary">Borrador</Badge>
											)}
										</span>
									</button>
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>

			{archivo && (
				<EditarArchivoDialog
					key={editando ? "abierto" : "cerrado"}
					archivo={archivo}
					open={editando}
					onOpenChange={setEditando}
					onGuardado={() => {
						setEditando(false)
						void refetch()
					}}
				/>
			)}
			{archivo && (
				<EliminarArchivoDialog
					archivo={archivo}
					open={eliminando}
					onOpenChange={setEliminando}
					onEliminado={() => navigate(`${RUTA}/archivos`)}
				/>
			)}
		</PageShell>
	)
}

/** Edición de metadatos (§8: 6 campos, cabe sin scroll → modal). El binario no cambia. */
function EditarArchivoDialog({
	archivo,
	open,
	onOpenChange,
	onGuardado,
}: {
	archivo: DetalleArchivo
	open: boolean
	onOpenChange: (v: boolean) => void
	onGuardado: () => void
}) {
	const { execute, loading } = usePost()
	const [titulo, setTitulo] = useState(archivo.titulo)
	const [nombreDescarga, setNombreDescarga] = useState(archivo.nombreDescarga)
	const [anio, setAnio] = useState(archivo.anio ? String(archivo.anio) : "")
	const [etiquetas, setEtiquetas] = useState(archivo.etiquetas.join(", "))
	const [altTexto, setAltTexto] = useState(archivo.altTexto ?? "")
	const [descripcion, setDescripcion] = useState(archivo.descripcion ?? "")
	const [soloLectura, setSoloLectura] = useState(archivo.soloLectura)
	const [errores, setErrores] = useState<Record<string, string>>({})
	const imagen = esImagen(archivo.extension)
	const pdf = archivo.extension === "pdf"

	async function guardar() {
		const res = await execute({
			url: `${BASE}/archivos/${archivo.id}`,
			method: "put",
			body: {
				titulo,
				nombreDescarga,
				anio: anio ? Number(anio) : null,
				etiquetas: etiquetas
					.split(",")
					.map((e) => e.trim())
					.filter(Boolean),
				altTexto: imagen ? altTexto : null,
				descripcion,
				...(pdf ? { soloLectura } : {}),
			},
		})
		if (res.ok) {
			toast.success("Datos del archivo guardados.")
			onGuardado()
			return
		}
		setErrores((res.detalle as Record<string, string> | undefined) ?? {})
		toast.error(mensajeError(res))
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Editar datos del archivo</DialogTitle>
					<DialogDescription>
						Los cambios se ven en todas las páginas que lo usan, incluidas las publicadas.
					</DialogDescription>
				</DialogHeader>
				<FormGrid>
					<Field
						label="Título visible"
						span={12}
						required
						error={errores.titulo}
						htmlFor="arch-titulo"
					>
						<Input
							id="arch-titulo"
							className="bg-card h-9 w-full"
							maxLength={300}
							value={titulo}
							onChange={(e) => setTitulo(e.target.value)}
						/>
					</Field>
					<Field
						label="Nombre al descargar"
						span={12}
						error={errores.nombreDescarga}
						hint={`La extensión .${archivo.extension} se conserva.`}
						htmlFor="arch-nombre"
					>
						<Input
							id="arch-nombre"
							className="bg-card h-9 w-full"
							maxLength={260}
							value={nombreDescarga}
							onChange={(e) => setNombreDescarga(e.target.value)}
						/>
					</Field>
					<Field label="Año" span={3} error={errores.anio} htmlFor="arch-anio">
						<Input
							id="arch-anio"
							type="number"
							inputMode="numeric"
							min={1500}
							max={2200}
							step={1}
							className="bg-card h-9 w-full text-right tabular-nums"
							value={anio}
							onChange={(e) => setAnio(e.target.value)}
						/>
					</Field>
					<Field
						label="Etiquetas"
						span={6}
						error={errores.etiquetas}
						hint="Separadas por coma."
						htmlFor="arch-etiquetas"
					>
						<Input
							id="arch-etiquetas"
							className="bg-card h-9 w-full"
							maxLength={500}
							value={etiquetas}
							onChange={(e) => setEtiquetas(e.target.value)}
						/>
					</Field>
					{imagen ? (
						<Field
							label="Texto alternativo"
							span={12}
							error={errores.altTexto}
							hint="Describa la imagen para quien no la ve."
							htmlFor="arch-alt"
						>
							<Input
								id="arch-alt"
								className="bg-card h-9 w-full"
								maxLength={300}
								value={altTexto}
								onChange={(e) => setAltTexto(e.target.value)}
							/>
						</Field>
					) : (
						<Field label="Descripción" span={12} error={errores.descripcion} htmlFor="arch-desc">
							<Input
								id="arch-desc"
								className="bg-card h-9 w-full"
								maxLength={1000}
								value={descripcion}
								onChange={(e) => setDescripcion(e.target.value)}
							/>
						</Field>
					)}
					{pdf && (
						<Field
							label="En el sitio"
							span={12}
							hint="Se ve en el visor del sitio, pero sin «Descargar», «Abrir» ni imprimir, en todas las páginas donde aparezca. Disuade, no protege: quien sepa cómo puede guardarlo igual."
						>
							<div className="flex h-9 items-center gap-2">
								<Checkbox
									id="arch-solo-lectura"
									checked={soloLectura}
									onCheckedChange={(v) => setSoloLectura(v === true)}
								/>
								<Label htmlFor="arch-solo-lectura" className="text-sm font-normal">
									Solo consulta (no se puede descargar)
								</Label>
							</div>
						</Field>
					)}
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

function EliminarArchivoDialog({
	archivo,
	open,
	onOpenChange,
	onEliminado,
}: {
	archivo: DetalleArchivo
	open: boolean
	onOpenChange: (v: boolean) => void
	onEliminado: () => void
}) {
	const { execute, loading } = usePost()
	const enUso = archivo.usosDetalle.length > 0
	async function eliminar() {
		const res = await execute({ url: `${BASE}/archivos/${archivo.id}`, method: "delete" })
		if (res.ok) {
			toast.success(`Se eliminó “${archivo.titulo}” de la biblioteca.`)
			onEliminado()
		} else toast.error(mensajeError(res, "No se pudo eliminar el archivo."))
	}
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent className="sm:max-w-md">
				<AlertDialogHeader>
					<AlertDialogTitle>¿Eliminar “{archivo.titulo}”?</AlertDialogTitle>
					<AlertDialogDescription>
						{enUso
							? `No se puede eliminar mientras lo usen ${archivo.usosDetalle.length} página(s). Quítelo de ellas primero (ver "Dónde se usa").`
							: "Se quita de la biblioteca. Las versiones anteriores de las páginas conservan la referencia en su historial."}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>{enUso ? "Entendido" : "Cancelar"}</AlertDialogCancel>
					{!enUso && (
						<AlertDialogAction
							className={buttonVariants({ variant: "destructive" })}
							disabled={loading}
							onClick={(e) => {
								e.preventDefault()
								void eliminar()
							}}
						>
							{loading && <Loader2 className="size-4 animate-spin" />}
							Eliminar archivo
						</AlertDialogAction>
					)}
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
