import { useMemo, useState } from "react"
import {
	Badge,
	Button,
	Card,
	CardContent,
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
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import { etiquetaTipoArchivo, formatearBytes } from "@redvida/bloques"
import { FolderOpen, Lock, Search, SlidersHorizontal, X } from "lucide-react"
import {
	PageSection,
	PageShell,
	EmptyState,
	ErrorState,
	TablaSkeleton,
} from "@/features/sitio/admin/compat/layout"
import { MiniaturaArchivo } from "@/features/sitio/admin/IconoArchivo"
import { usePuede } from "@/features/sitio/admin/permisos"
import { SitioEncabezado, useSitio } from "@/features/sitio/admin/SitioEncabezado"
import { SubirArchivos } from "@/features/sitio/admin/SubirArchivos"
import { BASE, RUTA, type ListaArchivos } from "@/features/sitio/admin/tipos"
import { useFirma } from "@/features/sitio/admin/usarFirma"
import { useFetch } from "@/features/sitio/admin/compat/hooks"

const COLUMNAS = 6
const POR_PAGINA = 50
const TIPOS = {
	todos: "Todos",
	pdf: "PDF",
	office: "Word, Excel, PowerPoint",
	imagen: "Imágenes",
} as const
const USOS = { todos: "Todos", publicos: "Publicados", sin_uso: "Sin usar" } as const

/**
 * Pestaña "Archivos": la biblioteca del sitio. Cada archivo vive UNA vez y las páginas lo
 * referencian (en el Google Site los mismos procedimientos estaban subidos en varias páginas).
 */
export function SitioArchivos() {
	const sitioId = Number(useSigmaParams().sitioId)
	const navigate = useSigmaNavigate()
	const sitio = useSitio(sitioId)
	const puede = usePuede(sitio.response?.data?.miRol)
	const firma = useFirma(sitioId)

	const [q, setQ] = useState("")
	const [tipo, setTipo] = useState<keyof typeof TIPOS>("todos")
	const [anio, setAnio] = useState("todos")
	const [uso, setUso] = useState<keyof typeof USOS>("todos")
	const [pagina, setPagina] = useState(1)

	const { response, loading, error, refetch } = useFetch<{ data: ListaArchivos }>({
		url: `${BASE}/sitios/${sitioId}/archivos`,
		qs: {
			q: q || undefined,
			tipo: tipo === "todos" ? undefined : tipo,
			anio: anio === "todos" ? undefined : anio,
			uso: uso === "todos" ? undefined : uso,
			pagina,
			porPagina: POR_PAGINA,
		},
	})
	const datos = response?.data
	const archivos = datos?.elementos ?? []
	const total = datos?.total ?? 0
	const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))

	const activos = useMemo(
		() =>
			[
				q ? { key: "q", label: `Búsqueda: ${q}`, quitar: () => setQ("") } : null,
				tipo !== "todos"
					? { key: "tipo", label: `Tipo: ${TIPOS[tipo]}`, quitar: () => setTipo("todos") }
					: null,
				anio !== "todos"
					? { key: "anio", label: `Año: ${anio}`, quitar: () => setAnio("todos") }
					: null,
				uso !== "todos"
					? { key: "uso", label: `Uso: ${USOS[uso]}`, quitar: () => setUso("todos") }
					: null,
			].filter((f): f is { key: string; label: string; quitar: () => void } => f !== null),
		[q, tipo, anio, uso],
	)

	function limpiar() {
		setQ("")
		setTipo("todos")
		setAnio("todos")
		setUso("todos")
		setPagina(1)
	}

	return (
		<PageShell>
			<SitioEncabezado sitio={sitio.response?.data} sitioId={sitioId} pestana="archivos" />

			{puede.editar && (
				<PageSection
					title="Subir a la biblioteca"
					description="Hasta 20 archivos a la vez. El tipo se verifica por contenido; los duplicados se reutilizan."
				>
					<SubirArchivos
						sitioId={sitioId}
						onSubidos={() => {
							setPagina(1)
							void refetch()
						}}
					/>
				</PageSection>
			)}

			{/* Barra de filtros (§9.1). */}
			<Card className="gap-0 py-0">
				<CardContent className="space-y-3 py-4">
					<div className="flex items-center gap-2">
						<SlidersHorizontal className="text-muted-foreground size-4" />
						<h2 className="text-sm font-medium">Filtros</h2>
					</div>
					<div className="flex flex-wrap items-end gap-3">
						<div className="space-y-1 max-sm:w-full sm:w-72">
							<Label htmlFor="archivos-buscar" className="text-muted-foreground text-xs">
								Buscar
							</Label>
							<div className="relative">
								<Search className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto size-4" />
								<Input
									id="archivos-buscar"
									type="search"
									className="bg-card h-9 w-full ps-9"
									placeholder="Título o nombre del archivo"
									value={q}
									onChange={(e) => {
										setQ(e.target.value)
										setPagina(1)
									}}
								/>
							</div>
						</div>
						<div className="w-56 space-y-1">
							<Label className="text-muted-foreground text-xs">Tipo</Label>
							<Select
								value={tipo}
								onValueChange={(v) => {
									setTipo(v as keyof typeof TIPOS)
									setPagina(1)
								}}
							>
								<SelectTrigger className="bg-card h-9 w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(TIPOS).map(([v, t]) => (
										<SelectItem key={v} value={v}>
											{t}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="w-40 space-y-1">
							<Label className="text-muted-foreground text-xs">Año</Label>
							<Select
								value={anio}
								onValueChange={(v) => {
									setAnio(v)
									setPagina(1)
								}}
							>
								<SelectTrigger className="bg-card h-9 w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="todos">Todos</SelectItem>
									{(datos?.anios ?? []).map((a) => (
										<SelectItem key={a} value={String(a)}>
											{a}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="w-40 space-y-1">
							<Label className="text-muted-foreground text-xs">Uso</Label>
							<Select
								value={uso}
								onValueChange={(v) => {
									setUso(v as keyof typeof USOS)
									setPagina(1)
								}}
							>
								<SelectTrigger className="bg-card h-9 w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(USOS).map(([v, t]) => (
										<SelectItem key={v} value={v}>
											{t}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<Button
							variant="ghost"
							className="ms-auto"
							onClick={limpiar}
							disabled={activos.length === 0}
						>
							Limpiar
						</Button>
					</div>
					<div className="flex min-h-6 flex-wrap items-center gap-2">
						{activos.map((f) => (
							<Badge key={f.key} variant="secondary" className="gap-1">
								{f.label}
								<button type="button" onClick={f.quitar} aria-label={`Quitar filtro ${f.label}`}>
									<X className="size-3" />
								</button>
							</Badge>
						))}
					</div>
				</CardContent>
			</Card>

			<Card className="gap-0 overflow-hidden py-0">
				<CardContent className="p-0">
					{error ? (
						<ErrorState error={error} onRetry={refetch} />
					) : (
						<>
							<div className="max-md:hidden md:block">
								<Table className="table-fixed">
									<TableHeader>
										<TableRow>
											<TableHead>Archivo</TableHead>
											<TableHead className="w-32">Tipo</TableHead>
											<TableHead className="w-24 text-right">Tamaño</TableHead>
											<TableHead className="w-20 text-right">Año</TableHead>
											<TableHead className="w-24 text-right">Páginas</TableHead>
											<TableHead className="w-32">Estado</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{loading && archivos.length === 0 && <TablaSkeleton rows={8} cols={COLUMNAS} />}
										{!loading && archivos.length === 0 && (
											<TableRow>
												<TableCell colSpan={COLUMNAS}>
													<EmptyState
														icon={<FolderOpen className="size-10" strokeWidth={1.5} />}
														title={
															activos.length > 0
																? "Ningún archivo coincide con los filtros"
																: "La biblioteca está vacía"
														}
														description={
															activos.length > 0
																? "Pruebe quitando algún filtro."
																: "Suba los PDF, formatos e imágenes del sitio."
														}
													/>
												</TableCell>
											</TableRow>
										)}
										{archivos.map((a) => (
											<TableRow
												key={a.id}
												className="hover:bg-muted/50 h-12 cursor-pointer"
												onClick={() => navigate(`${RUTA}/archivos/${a.id}`)}
											>
												<TableCell className="truncate">
													<span className="flex min-w-0 items-center gap-3">
														<MiniaturaArchivo archivo={a} firma={firma} />
														<span className="min-w-0">
															<span className="flex min-w-0 items-center gap-2">
																<span className="truncate font-medium" title={a.titulo}>
																	{a.titulo}
																</span>
																{a.soloLectura && <SoloConsultaIcono />}
															</span>
															<span
																className="text-muted-foreground block truncate text-xs"
																title={a.nombreDescarga}
															>
																{a.nombreDescarga}
															</span>
														</span>
													</span>
												</TableCell>
												<TableCell className="truncate">
													{etiquetaTipoArchivo(a.extension)}
												</TableCell>
												<TableCell className="text-right tabular-nums">
													{formatearBytes(a.bytes)}
												</TableCell>
												<TableCell className="text-right tabular-nums">{a.anio ?? "—"}</TableCell>
												<TableCell className="text-right tabular-nums">{a.usos}</TableCell>
												<TableCell>
													{a.publico ? (
														<Badge className="bg-success text-success-foreground min-w-24 justify-center">
															Público
														</Badge>
													) : a.usos === 0 ? (
														<Badge variant="outline" className="min-w-24 justify-center">
															Sin usar
														</Badge>
													) : (
														<Badge variant="secondary" className="min-w-24 justify-center">
															En borrador
														</Badge>
													)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</div>
							<ul className="divide-y max-md:block md:hidden">
								{archivos.map((a) => (
									<li key={a.id}>
										<button
											type="button"
											className="hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left"
											onClick={() => navigate(`${RUTA}/archivos/${a.id}`)}
										>
											<MiniaturaArchivo archivo={a} firma={firma} />
											<span className="min-w-0">
												<span className="block truncate text-sm font-medium">{a.titulo}</span>
												<span className="text-muted-foreground block text-xs">
													{[
														etiquetaTipoArchivo(a.extension),
														formatearBytes(a.bytes),
														a.anio,
														a.publico ? "Público" : null,
														a.soloLectura ? "Solo consulta" : null,
													]
														.filter(Boolean)
														.join(" · ")}
												</span>
											</span>
										</button>
									</li>
								))}
							</ul>
						</>
					)}
				</CardContent>
			</Card>

			{total > POR_PAGINA && (
				<div className="flex items-center justify-end gap-3">
					<span className="text-muted-foreground w-40 text-right text-xs tabular-nums">
						{(pagina - 1) * POR_PAGINA + 1}–{Math.min(pagina * POR_PAGINA, total)} de{" "}
						{total.toLocaleString("es-MX")}
					</span>
					<Button
						variant="outline"
						size="sm"
						disabled={pagina <= 1}
						onClick={() => setPagina((p) => p - 1)}
					>
						Anterior
					</Button>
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
		</PageShell>
	)
}

/** Candado junto al título: el PDF se ve en el sitio pero no se descarga. */
function SoloConsultaIcono() {
	return (
		<span
			className="text-muted-foreground shrink-0"
			title="Solo consulta: en el sitio no se puede descargar"
		>
			<Lock className="size-4" aria-hidden="true" />
			<span className="sr-only">Solo consulta</span>
		</span>
	)
}
