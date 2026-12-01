import { useMemo, useState } from "react"
import { TablaSkeleton as ListaSkeleton } from "@/components/layout/States"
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
	Combobox,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Switch,
	Textarea,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import {
	EmptyState,
	ErrorState,
	Field,
	FormGrid,
	PageShell,
} from "@/features/sitio/admin/compat/layout"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"
import { ETIQUETAS_PUBLICACION, TIPOS_PUBLICACION, type TipoPublicacion } from "@redvida/bloques"
import {
	BookMarked,
	ExternalLink,
	Loader2,
	Pencil,
	Plus,
	Search,
	Trash2,
	Wand2,
	X,
} from "lucide-react"
import { mensajeError } from "@/features/sitio/admin/formato"
import { usePuede } from "@/features/sitio/admin/permisos"
import { SitioEncabezado, useSitio } from "@/features/sitio/admin/SitioEncabezado"
import { BASE, type Pagina } from "@/features/sitio/admin/tipos"

interface Miembro {
	paginaId: number
	titulo: string
	ruta: string
	publicada: boolean
}

interface Publicacion {
	id: number
	titulo: string
	autores: string | null
	medio: string | null
	anio: number | null
	tipo: TipoPublicacion
	url: string
	doi: string | null
	resumen: string | null
	visible: boolean
	miembros: Miembro[]
}

interface Lista {
	total: number
	pagina: number
	porPagina: number
	elementos: Publicacion[]
}

const POR_PAGINA = 25
const formatoNumero = new Intl.NumberFormat("es-MX")

/**
 * Perfiles a los que se puede ligar una publicación: las páginas dentro de «Quiénes somos»
 * (ahí viven los perfiles del equipo). Si no hay ninguna, cualquier página que no sea noticia.
 */
function usePerfiles(sitioId: number) {
	const { response } = useFetch<{ data: Pagina[] }>({
		url: `${BASE}/sitios/${sitioId}/paginas`,
		enabled: sitioId > 0,
	})
	return useMemo(() => {
		const todas = (response?.data ?? []).filter((p) => p.plantilla !== "noticia")
		const perfiles = todas.filter((p) => p.ruta.startsWith("quienes-somos/"))
		return (perfiles.length ? perfiles : todas).sort((a, b) =>
			a.tituloMenu.localeCompare(b.tituloMenu, "es"),
		)
	}, [response])
}

/**
 * Publicaciones del equipo (pestaña «Publicaciones»): enlaces a artículos, capítulos o
 * ponencias publicados fuera del sitio, ligados a los perfiles de quienes los firman. Se
 * muestran con el bloque «Publicaciones» (todas, o las de una persona en su perfil).
 */
export function SitioPublicaciones() {
	const sitioId = Number(useSigmaParams().sitioId)
	const sitio = useSitio(sitioId)
	const puede = usePuede(sitio.response?.data?.miRol)
	const perfiles = usePerfiles(sitioId)
	const { execute } = usePost()

	const [q, setQ] = useState("")
	const [miembro, setMiembro] = useState("todos")
	const [visible, setVisible] = useState<"todas" | "si" | "no">("todas")
	const [pagina, setPagina] = useState(1)
	const [editando, setEditando] = useState<Publicacion | "nueva" | null>(null)
	const [eliminando, setEliminando] = useState<Publicacion | null>(null)
	const [cambiando, setCambiando] = useState<number | null>(null)

	const { response, loading, error, refetch } = useFetch<{ data: Lista }>({
		url: `${BASE}/sitios/${sitioId}/publicaciones`,
		qs: {
			q: q || undefined,
			miembro: miembro === "todos" ? undefined : miembro,
			visible: visible === "todas" ? undefined : visible,
			pagina,
			porPagina: POR_PAGINA,
		},
		enabled: sitioId > 0,
	})
	const datos = response?.data
	const lista = datos?.elementos ?? []
	const total = datos?.total ?? 0
	const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))

	async function alternar(p: Publicacion, v: boolean) {
		setCambiando(p.id)
		const res = await execute({
			url: `${BASE}/sitios/${sitioId}/publicaciones/${p.id}/visible`,
			method: "put",
			body: { visible: v },
		})
		setCambiando(null)
		if (res.ok) {
			toast.success(v ? "Publicación visible en el sitio." : "Publicación oculta.")
			void refetch()
		} else toast.error(mensajeError(res, "No se pudo cambiar."))
	}

	async function eliminar(p: Publicacion) {
		const res = await execute({
			url: `${BASE}/sitios/${sitioId}/publicaciones/${p.id}`,
			method: "delete",
		})
		setEliminando(null)
		if (res.ok) {
			toast.success("Publicación eliminada.")
			void refetch()
		} else toast.error(mensajeError(res, "No se pudo eliminar."))
	}

	return (
		<PageShell>
			<SitioEncabezado
				sitio={sitio.response?.data}
				sitioId={sitioId}
				pestana="publicaciones"
				actions={
					puede.editar && (
						<Button onClick={() => setEditando("nueva")}>
							<Plus className="size-4" /> Nueva publicación
						</Button>
					)
				}
			/>

			<Card className="gap-0 py-0">
				<CardContent className="flex flex-wrap items-end gap-3 py-4">
					<div className="space-y-1 max-sm:w-full sm:w-80">
						<Label htmlFor="pub-buscar" className="text-muted-foreground text-xs">
							Buscar
						</Label>
						<div className="relative">
							<Search className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto size-4" />
							<Input
								id="pub-buscar"
								className="bg-card h-9 ps-9"
								placeholder="Título, autores, revista o DOI"
								value={q}
								onChange={(e) => {
									setQ(e.target.value)
									setPagina(1)
								}}
							/>
						</div>
					</div>
					<div className="space-y-1 max-sm:w-full sm:w-64">
						<Label htmlFor="pub-miembro" className="text-muted-foreground text-xs">
							Integrante
						</Label>
						<Select
							value={miembro}
							onValueChange={(v) => {
								setMiembro(v)
								setPagina(1)
							}}
						>
							<SelectTrigger id="pub-miembro" className="bg-card h-9 w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="todos">Todos</SelectItem>
								{perfiles.map((p) => (
									<SelectItem key={p.id} value={String(p.id)}>
										{p.tituloMenu}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="space-y-1 max-sm:w-full sm:w-44">
						<Label htmlFor="pub-visible" className="text-muted-foreground text-xs">
							En el sitio
						</Label>
						<Select
							value={visible}
							onValueChange={(v) => {
								setVisible(v as typeof visible)
								setPagina(1)
							}}
						>
							<SelectTrigger id="pub-visible" className="bg-card h-9 w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="todas">Todas</SelectItem>
								<SelectItem value="si">Visibles</SelectItem>
								<SelectItem value="no">Ocultas</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<p className="text-muted-foreground ms-auto text-xs">
						{total === 1 ? "1 publicación" : `${formatoNumero.format(total)} publicaciones`}
					</p>
				</CardContent>
			</Card>

			<Card className="gap-0 py-0">
				<CardContent className="p-0">
					{loading && !datos ? (
						<ListaSkeleton rows={6} />
					) : error ? (
						<ErrorState error={error} onRetry={() => refetch()} />
					) : lista.length === 0 ? (
						<EmptyState
							icon={<BookMarked className="size-8" />}
							title={
								q || miembro !== "todos" || visible !== "todas"
									? "Ninguna publicación coincide"
									: "Todavía no hay publicaciones"
							}
							description="Agregue artículos, capítulos o ponencias con «Nueva publicación»; con el DOI se llenan solos."
						/>
					) : (
						<ul className="divide-y">
							{lista.map((p) => (
								<li key={p.id} className="flex flex-wrap items-start gap-4 p-4">
									<div className="min-w-0 flex-1 space-y-1">
										<p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
											{ETIQUETAS_PUBLICACION[p.tipo]}
											{p.anio ? ` · ${p.anio}` : ""}
										</p>
										<a
											href={p.url}
											target="_blank"
											rel="noopener noreferrer"
											className="text-primary-accent inline-flex items-start gap-1 font-medium hover:underline"
										>
											{p.titulo}
											<ExternalLink className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
											<span className="sr-only"> (se abre en otra pestaña)</span>
										</a>
										{p.autores && <p className="text-muted-foreground text-sm">{p.autores}</p>}
										{(p.medio || p.doi) && (
											<p className="text-muted-foreground text-sm">
												{p.medio && <i>{p.medio}</i>}
												{p.medio && p.doi && " · "}
												{p.doi && `DOI ${p.doi}`}
											</p>
										)}
										{p.miembros.length > 0 && (
											<div className="flex flex-wrap gap-1.5 pt-1">
												{p.miembros.map((m) => (
													<Badge
														key={m.paginaId}
														variant="outline"
														title={
															m.publicada
																? `/${m.ruta}`
																: "Su perfil no está publicado: no se enlaza en el sitio"
														}
													>
														{m.titulo}
														{!m.publicada && " (perfil sin publicar)"}
													</Badge>
												))}
											</div>
										)}
									</div>
									<div className="flex items-center gap-3">
										<div className="flex items-center gap-2">
											{cambiando === p.id ? (
												<Loader2
													className="text-muted-foreground size-4 animate-spin"
													aria-label="Guardando"
												/>
											) : (
												<Switch
													id={`pub-visible-${p.id}`}
													checked={p.visible}
													disabled={!puede.publicar}
													onCheckedChange={(v) => alternar(p, v === true)}
													aria-label={`${p.visible ? "Ocultar" : "Mostrar"} «${p.titulo}»`}
												/>
											)}
											<Label htmlFor={`pub-visible-${p.id}`} className="text-sm font-normal">
												{p.visible ? "Visible" : "Oculta"}
											</Label>
										</div>
										{puede.editar && (
											<>
												<Button size="sm" variant="outline" onClick={() => setEditando(p)}>
													<Pencil className="size-4" /> Editar
												</Button>
												<Button
													size="icon"
													variant="ghost"
													aria-label={`Eliminar «${p.titulo}»`}
													onClick={() => setEliminando(p)}
												>
													<Trash2 className="size-4" />
												</Button>
											</>
										)}
									</div>
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>

			{paginas > 1 && (
				<div className="flex items-center justify-end gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={pagina <= 1}
						onClick={() => setPagina((n) => n - 1)}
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
						onClick={() => setPagina((n) => n + 1)}
					>
						Siguiente
					</Button>
				</div>
			)}

			{editando !== null && (
				<FormularioPublicacion
					key={editando === "nueva" ? "nueva" : editando.id}
					sitioId={sitioId}
					inicial={editando === "nueva" ? null : editando}
					perfiles={perfiles}
					puedePublicar={puede.publicar}
					onCerrar={() => setEditando(null)}
					onGuardada={() => {
						setEditando(null)
						void refetch()
					}}
				/>
			)}

			<AlertDialog open={eliminando !== null} onOpenChange={(v) => !v && setEliminando(null)}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>¿Eliminar esta publicación?</AlertDialogTitle>
						<AlertDialogDescription>
							«{eliminando?.titulo}» deja de aparecer en el sitio y en los perfiles del equipo.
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

/** Alta y edición. Con el DOI se pueden autocompletar título, autores, revista, año y enlace. */
function FormularioPublicacion({
	sitioId,
	inicial,
	perfiles,
	puedePublicar,
	onCerrar,
	onGuardada,
}: {
	sitioId: number
	inicial: Publicacion | null
	perfiles: Pagina[]
	puedePublicar: boolean
	onCerrar: () => void
	onGuardada: () => void
}) {
	const { execute, loading } = usePost()
	const [buscandoDoi, setBuscandoDoi] = useState(false)
	const [errores, setErrores] = useState<Record<string, string>>({})
	const [f, setF] = useState({
		titulo: inicial?.titulo ?? "",
		autores: inicial?.autores ?? "",
		medio: inicial?.medio ?? "",
		anio: inicial?.anio ? String(inicial.anio) : "",
		tipo: (inicial?.tipo ?? "articulo") as TipoPublicacion,
		url: inicial?.url ?? "",
		doi: inicial?.doi ?? "",
		resumen: inicial?.resumen ?? "",
		visible: inicial?.visible ?? false,
		miembros: inicial?.miembros.map((m) => m.paginaId) ?? ([] as number[]),
	})
	const cambiar = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
		setF((x) => ({ ...x, [k]: v }))
		setErrores((e) => ({ ...e, [k]: "" }))
	}
	const nombre = (id: number) =>
		perfiles.find((p) => p.id === id)?.tituloMenu ??
		inicial?.miembros.find((m) => m.paginaId === id)?.titulo ??
		`Página ${id}`

	async function autocompletar() {
		setBuscandoDoi(true)
		const res = await execute({
			url: `${BASE}/sitios/${sitioId}/publicaciones/doi`,
			method: "get",
			qs: { doi: f.doi },
		})
		setBuscandoDoi(false)
		if (!res.ok) {
			toast.error(mensajeError(res, "No se encontró el DOI."))
			return
		}
		const d = res.data as {
			doi: string
			titulo: string | null
			autores: string | null
			medio: string | null
			anio: number | null
			url: string
			tipo: TipoPublicacion
		}
		setF((x) => ({
			...x,
			doi: d.doi,
			titulo: d.titulo ?? x.titulo,
			autores: d.autores ?? x.autores,
			medio: d.medio ?? x.medio,
			anio: d.anio ? String(d.anio) : x.anio,
			url: d.url || x.url,
			tipo: d.tipo ?? x.tipo,
		}))
		toast.success("Datos tomados de Crossref. Revíselos antes de guardar.")
	}

	async function guardar() {
		const body = {
			titulo: f.titulo,
			autores: f.autores || null,
			medio: f.medio || null,
			anio: f.anio ? Number(f.anio) : null,
			tipo: f.tipo,
			url: f.url,
			doi: f.doi || null,
			resumen: f.resumen || null,
			visible: f.visible,
			miembros: f.miembros,
		}
		const res = await execute({
			url: inicial
				? `${BASE}/sitios/${sitioId}/publicaciones/${inicial.id}`
				: `${BASE}/sitios/${sitioId}/publicaciones`,
			method: inicial ? "put" : "post",
			body,
		})
		if (res.ok) {
			toast.success(inicial ? "Publicación actualizada." : "Publicación agregada.")
			onGuardada()
			return
		}
		setErrores((res.detalle as Record<string, string> | undefined) ?? {})
		toast.error(mensajeError(res, "No se pudo guardar."))
	}

	const disponibles = perfiles.filter((p) => !f.miembros.includes(p.id))

	return (
		<Dialog open onOpenChange={(v) => !v && onCerrar()}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>{inicial ? "Editar publicación" : "Nueva publicación"}</DialogTitle>
					<DialogDescription>
						Un enlace a un artículo, capítulo o ponencia publicado fuera del sitio. Si tiene DOI,
						escríbalo y use «Autocompletar».
					</DialogDescription>
				</DialogHeader>
				<FormGrid>
					<Field
						label="DOI"
						span={12}
						htmlFor="pub-doi"
						error={errores.doi}
						hint="Opcional. Ej. 10.1016/j.bbmt.2025.01.002 o https://doi.org/…"
					>
						<div className="flex gap-2">
							<Input
								id="pub-doi"
								className="bg-card h-9 w-full font-mono"
								value={f.doi}
								onChange={(e) => cambiar("doi", e.target.value)}
							/>
							<Button
								type="button"
								variant="outline"
								disabled={!f.doi.trim() || buscandoDoi}
								onClick={() => void autocompletar()}
							>
								{buscandoDoi ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Wand2 className="size-4" />
								)}{" "}
								Autocompletar
							</Button>
						</div>
					</Field>
					<Field label="Título" span={12} required htmlFor="pub-titulo" error={errores.titulo}>
						<Textarea
							id="pub-titulo"
							rows={2}
							className="bg-card w-full"
							maxLength={500}
							value={f.titulo}
							onChange={(e) => cambiar("titulo", e.target.value)}
						/>
					</Field>
					<Field
						label="Autores"
						span={12}
						htmlFor="pub-autores"
						hint="Como en la cita: «García L, Pérez M, Ruiz A»."
					>
						<Input
							id="pub-autores"
							className="bg-card h-9 w-full"
							maxLength={1000}
							value={f.autores}
							onChange={(e) => cambiar("autores", e.target.value)}
						/>
					</Field>
					<Field label="Revista, libro o sitio" span={6} htmlFor="pub-medio">
						<Input
							id="pub-medio"
							className="bg-card h-9 w-full"
							maxLength={300}
							value={f.medio}
							onChange={(e) => cambiar("medio", e.target.value)}
						/>
					</Field>
					<Field label="Año" span={3} htmlFor="pub-anio" error={errores.anio}>
						<Input
							id="pub-anio"
							type="number"
							min={1900}
							max={2200}
							className="bg-card h-9 w-full"
							value={f.anio}
							onChange={(e) => cambiar("anio", e.target.value)}
						/>
					</Field>
					<Field label="Tipo" span={3} htmlFor="pub-tipo">
						<Select value={f.tipo} onValueChange={(v) => cambiar("tipo", v as TipoPublicacion)}>
							<SelectTrigger id="pub-tipo" className="bg-card h-9 w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{TIPOS_PUBLICACION.map((t) => (
									<SelectItem key={t} value={t}>
										{ETIQUETAS_PUBLICACION[t]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</Field>
					<Field
						label="Enlace"
						span={12}
						required
						htmlFor="pub-url"
						error={errores.url}
						hint="Donde se lee la publicación (revista, repositorio, sitio web)."
					>
						<Input
							id="pub-url"
							className="bg-card h-9 w-full"
							placeholder="https://"
							maxLength={2000}
							value={f.url}
							onChange={(e) => cambiar("url", e.target.value)}
						/>
					</Field>
					<Field
						label="Resumen"
						span={12}
						htmlFor="pub-resumen"
						hint="Opcional. Se muestra si el bloque lo pide."
					>
						<Textarea
							id="pub-resumen"
							rows={3}
							className="bg-card w-full"
							maxLength={1000}
							value={f.resumen}
							onChange={(e) => cambiar("resumen", e.target.value)}
						/>
					</Field>
					<Field
						label="Integrantes del equipo"
						span={12}
						hint="Quienes la firman. Su perfil la mostrará y la publicación enlazará a su perfil."
					>
						<div className="space-y-2">
							{f.miembros.length > 0 && (
								<div className="flex flex-wrap gap-1.5">
									{f.miembros.map((id) => (
										<Badge key={id} variant="secondary" className="gap-1 pe-1">
											{nombre(id)}
											<button
												type="button"
												className="hover:bg-muted rounded-full p-0.5"
												aria-label={`Quitar a ${nombre(id)}`}
												onClick={() =>
													cambiar(
														"miembros",
														f.miembros.filter((x) => x !== id),
													)
												}
											>
												<X className="size-3" />
											</button>
										</Badge>
									))}
								</div>
							)}
							<Combobox
								options={disponibles.map((p) => ({
									value: String(p.id),
									label: `${p.tituloMenu} — /${p.ruta}`,
								}))}
								value=""
								onValueChange={(v: string) => v && cambiar("miembros", [...f.miembros, Number(v)])}
								placeholder={disponibles.length ? "Agregar integrante…" : "No hay más perfiles"}
								searchPlaceholder="Buscar persona…"
								emptyText="Ningún perfil coincide"
							/>
						</div>
					</Field>
					{puedePublicar && (
						<div className="flex items-center gap-2 sm:col-span-12">
							<Switch
								id="pub-form-visible"
								checked={f.visible}
								onCheckedChange={(v) => cambiar("visible", v === true)}
							/>
							<Label htmlFor="pub-form-visible" className="text-sm font-normal">
								Visible en el sitio
							</Label>
						</div>
					)}
				</FormGrid>
				<DialogFooter>
					<Button variant="outline" onClick={onCerrar}>
						Cancelar
					</Button>
					<Button
						onClick={() => void guardar()}
						disabled={loading || f.titulo.trim().length < 3 || !f.url.trim()}
					>
						{loading && <Loader2 className="size-4 animate-spin" />}
						Guardar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
