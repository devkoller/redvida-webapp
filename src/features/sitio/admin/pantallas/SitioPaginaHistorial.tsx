import { useEffect, useState } from "react"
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
	CardHeader,
	CardTitle,
	Skeleton,
	cn,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import { History, Loader2, RotateCcw } from "lucide-react"
import {
	BackLink,
	PageHeader,
	PageShell,
	EmptyState,
	ErrorState,
} from "@/features/sitio/admin/compat/layout"
import { fecha, mensajeError } from "@/features/sitio/admin/formato"
import { usePuede } from "@/features/sitio/admin/permisos"
import {
	BASE,
	RUTA,
	type DetallePagina,
	type Publicacion,
	type VersionResumen,
	type VistaPrevia as TVistaPrevia,
} from "@/features/sitio/admin/tipos"
import { VistaPrevia } from "@/features/sitio/admin/VistaPrevia"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"

const ORIGEN: Record<VersionResumen["origen"], string> = {
	edicion: "Edición",
	restauracion: "Restauración",
	importacion: "Importación",
}

/**
 * Historial de versiones (vista partida §5.6: lista a la izquierda, detalle de SOLO LECTURA a la
 * derecha, de alto fijo). Restaurar no reescribe la historia: copia la versión a una NUEVA.
 */
export function SitioPaginaHistorial() {
	const paginaId = Number(useSigmaParams().paginaId)
	const navigate = useSigmaNavigate()
	const detalle = useFetch<{ data: DetallePagina }>({ url: `${BASE}/paginas/${paginaId}` })
	const versiones = useFetch<{ data: VersionResumen[] }>({
		url: `${BASE}/paginas/${paginaId}/versiones`,
	})
	const publicaciones = useFetch<{ data: Publicacion[] }>({
		url: `${BASE}/paginas/${paginaId}/publicaciones`,
	})
	const lista = versiones.response?.data ?? []
	const [elegida, setElegida] = useState<number | null>(null)
	const [restaurando, setRestaurando] = useState<VersionResumen | null>(null)
	const pagina = detalle.response?.data?.pagina
	const puede = usePuede(detalle.response?.data?.miRol)
	const { execute, loading } = usePost()

	useEffect(() => {
		if (elegida === null && lista[0]) setElegida(lista[0].id)
	}, [lista, elegida])

	const previa = useFetch<{ data: TVistaPrevia }>({
		url: `${BASE}/paginas/${paginaId}/vista-previa`,
		qs: { version: elegida ?? undefined },
		enabled: elegida !== null,
	})
	const actual = lista.find((v) => v.id === elegida)

	async function restaurar() {
		if (!restaurando || !pagina) return
		const res = await execute({
			url: `${BASE}/paginas/${paginaId}/versiones/${restaurando.id}/restaurar`,
			body: { basadaEnVersionId: pagina.versionBorradorId },
		})
		if (res.ok) {
			toast.success(`La versión ${restaurando.numero} es ahora el borrador. Revíselo y publíquelo.`)
			setRestaurando(null)
			navigate(`${RUTA}/paginas/${paginaId}`)
		} else toast.error(mensajeError(res, "No se pudo restaurar."))
	}

	if (versiones.error) {
		return (
			<PageShell>
				<PageHeader
					breadcrumb={<BackLink to={`${RUTA}/paginas/${paginaId}`}>Página</BackLink>}
					title="Historial"
				/>
				<ErrorState error={versiones.error} onRetry={versiones.refetch} />
			</PageShell>
		)
	}

	return (
		<PageShell>
			<PageHeader
				breadcrumb={
					<BackLink to={`${RUTA}/paginas/${paginaId}`}>{pagina?.tituloMenu ?? "Página"}</BackLink>
				}
				title="Historial de versiones"
				description="Cada vez que se guarda un borrador queda una versión. Nada se borra."
				actions={
					puede.editar &&
					actual &&
					!actual.esBorrador && (
						<Button variant="outline" onClick={() => setRestaurando(actual)}>
							<RotateCcw className="size-4" /> Restaurar esta versión
						</Button>
					)
				}
			/>

			<div className="grid gap-4 lg:grid-cols-3">
				<Card className="lg:col-span-1">
					<CardHeader>
						<CardTitle className="text-base">Versiones</CardTitle>
					</CardHeader>
					<CardContent className="p-0">
						{versiones.loading && lista.length === 0 ? (
							<div className="space-y-2 p-4">
								<Skeleton className="h-12 w-full" />
								<Skeleton className="h-12 w-full" />
							</div>
						) : lista.length === 0 ? (
							<EmptyState
								icon={<History className="size-10" strokeWidth={1.5} />}
								title="Sin versiones"
							/>
						) : (
							<ul className="divide-y border-t lg:max-h-[640px] lg:overflow-y-auto">
								{lista.map((v) => (
									<li key={v.id}>
										<button
											type="button"
											className={cn(
												"hover:bg-muted/50 flex w-full flex-col gap-1 px-4 py-3 text-left",
												v.id === elegida && "bg-muted",
											)}
											aria-current={v.id === elegida}
											onClick={() => setElegida(v.id)}
										>
											<span className="flex items-center justify-between gap-2">
												<span className="text-sm font-medium">Versión {v.numero}</span>
												<span className="flex gap-1">
													{v.esPublicada && (
														<Badge className="bg-success text-success-foreground">Publicada</Badge>
													)}
													{v.esBorrador && <Badge variant="secondary">Borrador</Badge>}
												</span>
											</span>
											<span className="text-muted-foreground text-xs">
												{fecha(v.createdAt)} · {v.autor} · {ORIGEN[v.origen]}
											</span>
											{v.nota && (
												<span className="text-muted-foreground truncate text-xs">“{v.nota}”</span>
											)}
										</button>
									</li>
								))}
							</ul>
						)}
					</CardContent>
				</Card>

				<div className="space-y-4 lg:col-span-2">
					{/* Alto mínimo fijo: elegir otra versión no hace saltar la página (§5.6, vista partida). */}
					<div className="min-h-96">
						{previa.error ? (
							<ErrorState error={previa.error} onRetry={previa.refetch} />
						) : !previa.response?.data ? (
							<Skeleton className="h-96 w-full" />
						) : (
							<VistaPrevia
								pagina={previa.response.data.pagina}
								firma={previa.response.data.firma}
							/>
						)}
					</div>

					<Card>
						<CardHeader>
							<CardTitle className="text-base">Bitácora de publicación</CardTitle>
						</CardHeader>
						<CardContent>
							{(publicaciones.response?.data ?? []).length === 0 ? (
								<p className="text-muted-foreground text-sm">La página nunca se ha publicado.</p>
							) : (
								<ul className="divide-y rounded-md border">
									{publicaciones.response?.data.map((p) => (
										<li key={p.id} className="space-y-1 px-3 py-2">
											<p className="text-sm">
												<span className="font-medium">
													{p.accion === "publicar"
														? `Publicó la versión ${p.versionNumero ?? "?"}`
														: "Retiró la página"}
												</span>
												<span className="text-muted-foreground">
													{" "}
													· {p.usuario} · {fecha(p.fecha)}
												</span>
											</p>
											<p className="text-muted-foreground text-xs whitespace-pre-wrap">
												{p.motivo}
											</p>
										</li>
									))}
								</ul>
							)}
						</CardContent>
					</Card>
				</div>
			</div>

			<AlertDialog open={restaurando !== null} onOpenChange={(v) => !v && setRestaurando(null)}>
				<AlertDialogContent className="sm:max-w-md">
					<AlertDialogHeader>
						<AlertDialogTitle>¿Restaurar la versión {restaurando?.numero}?</AlertDialogTitle>
						<AlertDialogDescription>
							Se copia como una versión nueva y queda como borrador. Lo publicado en internet no
							cambia hasta que alguien lo publique.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							disabled={loading}
							onClick={(e) => {
								e.preventDefault()
								void restaurar()
							}}
						>
							{loading && <Loader2 className="size-4 animate-spin" />}
							Restaurar como borrador
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</PageShell>
	)
}
