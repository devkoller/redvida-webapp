import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
	AlertTitle,
	Button,
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	Input,
	Skeleton,
	Tabs,
	TabsList,
	TabsTrigger,
	Textarea,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import {
	bloqueEnColumnaSchema,
	bloqueSchema,
	crearBloque,
	TIPOS_EN_COLUMNA,
	validarBloques,
	type ArchivoPublico,
	type Bloque,
	type BloqueEntrada,
	type PaginaEnlace,
	type PaginaPublica,
	type Plantilla,
	type TipoBloque,
} from "@redvida/bloques"
import { CircleAlert, FileText, LayoutTemplate, Loader2, Plus, Save } from "lucide-react"
import pdfWorker from "@redvida/bloques/pdf.worker.mjs?url"
import type { OpcionesRender } from "@redvida/bloques/react"
import {
	Field,
	FormGrid,
	BackLink,
	PageHeader,
	PageShell,
	ErrorState,
} from "@/features/sitio/admin/compat/layout"
import { mensajeError, urlArchivo } from "@/features/sitio/admin/formato"
import { usePuede } from "@/features/sitio/admin/permisos"
import {
	BASE,
	RUTA,
	aArchivoPublico,
	type Archivo,
	type DetallePagina,
	type Pagina,
	type VistaPrevia as TVistaPrevia,
} from "@/features/sitio/admin/tipos"
import { useFirma } from "@/features/sitio/admin/usarFirma"
import { VistaPrevia } from "@/features/sitio/admin/VistaPrevia"
import { ContextoEditor, type EditorContexto } from "@/features/sitio/admin/editor/contexto"
import { CatalogoDialog } from "@/features/sitio/admin/editor/catalogo"
import { CampoImagen } from "@/features/sitio/admin/editor/piezas"
import { Lienzo } from "@/features/sitio/admin/editor/Lienzo"
import {
	RAIZ,
	insertar,
	primerIncompleto,
	type Destino,
} from "@/features/sitio/admin/editor/lienzo-arbol"
import { ComponentesDialog } from "@/features/sitio/admin/editor/ComponentesDialog"
import { useFetch, usePost } from "@/features/sitio/admin/compat/hooks"
import { AvisoPlantilla } from "@/features/sitio/admin/AvisoPlantilla"

/**
 * Lo que la vista previa puede pintar de un bloque en edición: el bloque si ya valida. De una
 * sección se pintan las columnas con los bloques que ya están completos, para ver cómo queda
 * mientras se llena. Devuelve también cuántos bloques quedaron fuera.
 */
function paraVistaPrevia(b: BloqueEntrada): { bloque: Bloque | null; omitidos: number } {
	if (b.tipo !== "seccion") {
		const r = bloqueSchema.safeParse(b)
		return { bloque: r.success ? r.data : null, omitidos: r.success ? 0 : 1 }
	}
	let omitidos = 0
	const columnas = (b.columnas ?? []).map((c) => ({
		...c,
		bloques: (c.bloques ?? []).filter((h) => {
			const ok = bloqueEnColumnaSchema.safeParse(h).success
			if (!ok) omitidos++
			return ok
		}),
	}))
	const r = bloqueSchema.safeParse({ ...b, columnas })
	return r.success ? { bloque: r.data, omitidos } : { bloque: null, omitidos: omitidos + 1 }
}

/** ¿El error viene de un bloque DENTRO de una columna? (ruta `bloques[i].columnas[j].bloques[k]…`) */
const esErrorAnidado = (ruta: string) => /\.columnas\[\d+\]\.bloques\[/.test(ruta)

/**
 * Editor de contenido de una página (página completa, no modal: §8.0). Trabaja sobre el
 * BORRADOR: "Guardar borrador" inserta una versión nueva; publicar es otra acción, en el detalle.
 */
export function SitioPaginaEditar() {
	const paginaId = Number(useSigmaParams().paginaId)
	const detalle = useFetch<{ data: DetallePagina }>({ url: `${BASE}/paginas/${paginaId}` })
	const previa = useFetch<{ data: TVistaPrevia }>({
		url: `${BASE}/paginas/${paginaId}/vista-previa`,
		enabled: Boolean(detalle.response?.data?.borrador),
	})
	const d = detalle.response?.data
	const paginasSitio = useFetch<{ data: Pagina[] }>({
		url: `${BASE}/sitios/${d?.pagina.sitioId}/paginas`,
		enabled: Boolean(d),
	})

	if (detalle.error) {
		return (
			<PageShell>
				<PageHeader
					breadcrumb={<BackLink to={`${RUTA}/paginas/${paginaId}`}>Página</BackLink>}
					title="Editar contenido"
				/>
				<ErrorState error={detalle.error} onRetry={detalle.refetch} />
			</PageShell>
		)
	}
	if (!d || !d.borrador || !previa.response?.data || !paginasSitio.response?.data) {
		return (
			<PageShell>
				<PageHeader
					breadcrumb={<BackLink to={`${RUTA}/paginas/${paginaId}`}>Página</BackLink>}
					title="Editar contenido"
				/>
				<Skeleton className="h-96 w-full" />
			</PageShell>
		)
	}
	return (
		<Editor
			key={d.borrador.id}
			detalle={d}
			previa={previa.response.data}
			paginasSitio={paginasSitio.response.data}
		/>
	)
}

function Editor({
	detalle,
	previa,
	paginasSitio,
}: {
	detalle: DetallePagina
	previa: TVistaPrevia
	paginasSitio: Pagina[]
}) {
	const navigate = useSigmaNavigate()
	const pagina = detalle.pagina
	const borrador = detalle.borrador!
	const puede = usePuede(detalle.miRol)
	const firma = useFirma(pagina.sitioId) ?? previa.firma
	const { execute, loading: guardando } = usePost()

	const [titulo, setTitulo] = useState(borrador.titulo)
	const [descripcion, setDescripcion] = useState(borrador.descripcion ?? "")
	// Noticia (plantilla `noticia`): autor, fecha y portada se versionan con el contenido.
	const esNoticia = pagina.plantilla === "noticia"
	const [autorNota, setAutorNota] = useState(borrador.firma ?? "")
	const [fechaNota, setFechaNota] = useState(borrador.fechaNota ?? "")
	const [imagenId, setImagenId] = useState<number | undefined>(borrador.imagenId ?? undefined)
	const [nota, setNota] = useState("")
	const [bloques, setBloques] = useState<BloqueEntrada[]>(borrador.bloques as BloqueEntrada[])
	const [basadaEn, setBasadaEn] = useState<number | null>(borrador.id)
	const [numeroActual, setNumeroActual] = useState(borrador.numero)
	const [sucio, setSucio] = useState(false)
	const [archivos, setArchivos] = useState<Record<number, ArchivoPublico>>(previa.pagina.archivos)
	/** El bloque cuyo formulario está abierto en el lienzo (de la página o de una columna). */
	const [seleccionado, setSeleccionado] = useState<string | null>(null)
	const [vista, setVista] = useState<"editar" | "previa">("editar")
	const [agregarEn, setAgregarEn] = useState<Destino | null>(null)
	const [componentesEn, setComponentesEn] = useState<number | null>(null)
	const [conflicto, setConflicto] = useState(false)
	const [saliendo, setSaliendo] = useState(false)
	const [erroresServidor, setErroresServidor] = useState<string[]>([])
	const [intento, setIntento] = useState(false)
	const contenedor = useRef<HTMLDivElement>(null)

	// Aviso del navegador si se cierra la pestaña con cambios sin guardar.
	useEffect(() => {
		if (!sucio) return
		const h = (e: BeforeUnloadEvent) => {
			e.preventDefault()
		}
		window.addEventListener("beforeunload", h)
		return () => window.removeEventListener("beforeunload", h)
	}, [sucio])

	const cambiarBloques = useCallback((f: (actual: BloqueEntrada[]) => BloqueEntrada[]) => {
		setBloques(f)
		setSucio(true)
		setErroresServidor([])
	}, [])

	const contexto = useMemo<EditorContexto>(
		() => ({
			sitioId: pagina.sitioId,
			firma,
			archivos,
			paginasSitio,
			registrarArchivos: (lista: Archivo[]) =>
				setArchivos((a) => ({
					...a,
					...Object.fromEntries(lista.map((x) => [x.id, aArchivoPublico(x)])),
				})),
			senalPlegado: null,
		}),
		[pagina.sitioId, firma, archivos, paginasSitio],
	)

	const paginasEnlace = useMemo<Record<number, PaginaEnlace>>(
		() =>
			Object.fromEntries(
				paginasSitio.map((p) => [p.id, { id: p.id, ruta: p.ruta, titulo: p.tituloMenu }]),
			),
		[paginasSitio],
	)

	/** Lo que necesita el renderer del sitio para las vistas previas del lienzo (como VistaPrevia). */
	const opcionesRender = useMemo<OpcionesRender>(
		() => ({
			archivos,
			paginas: paginasEnlace,
			vistaPrevia: true,
			urlArchivo: (a: ArchivoPublico, modo) => urlArchivo(firma, a.id, modo),
			pdfWorker,
			hrefPagina: (p) => `#/${p.ruta}`,
		}),
		[archivos, paginasEnlace, firma],
	)

	// Validación en vivo con el MISMO esquema del servidor: errores por bloque.
	const validacion = useMemo(() => validarBloques(bloques), [bloques])
	const erroresPorBloque = useMemo(() => {
		const m = new Map<number, string[]>()
		if (!validacion.ok)
			for (const e of validacion.errores) {
				if (e.bloque === undefined) continue
				// Los de dentro de una columna se ven junto a su bloque; aquí basta con avisar.
				const mensaje = esErrorAnidado(e.ruta)
					? "Hay bloques incompletos dentro de las columnas (marcados abajo)."
					: e.mensaje
				m.set(e.bloque, [...(m.get(e.bloque) ?? []), mensaje])
			}
		return m
	}, [validacion])

	// Vista previa: cada bloque que ya valida se pinta; los incompletos se omiten (y se avisa).
	const [previaPagina, incompletos] = useMemo<[PaginaPublica, number]>(() => {
		const partes = bloques.map(paraVistaPrevia)
		const validos = partes.flatMap((x) => (x.bloque ? [x.bloque] : []))
		return [
			{
				...previa.pagina,
				titulo: titulo || pagina.tituloMenu,
				descripcion,
				...(esNoticia ? { firma: autorNota, fechaNota, imagenId: imagenId ?? null } : {}),
				bloques: validos,
				archivos,
				paginas: paginasEnlace,
			},
			partes.reduce((n, x) => n + x.omitidos, 0),
		]
	}, [
		bloques,
		paginasEnlace,
		previa.pagina,
		titulo,
		descripcion,
		archivos,
		pagina.tituloMenu,
		esNoticia,
		autorNota,
		fechaNota,
		imagenId,
	])

	/** Agrega un bloque nuevo en la página o en una columna, y abre su formulario. */
	function agregar(tipo: TipoBloque, destino: Destino) {
		const nuevo = crearBloque(tipo)
		cambiarBloques((bs) => insertar(bs, destino, nuevo))
		setAgregarEn(null)
		setSeleccionado(nuevo.id)
		window.setTimeout(
			() =>
				contenedor.current
					?.querySelector(`[data-bloque="${nuevo.id}"]`)
					?.scrollIntoView({ behavior: "smooth", block: "center" }),
			50,
		)
	}

	/** Inserta un componente prediseñado (uno o varios bloques) y lleva la vista al primero. */
	function insertarComponente(p: Plantilla, posicion: number) {
		const nuevos = p.crear()
		cambiarBloques((bs) => [...bs.slice(0, posicion), ...nuevos, ...bs.slice(posicion)])
		setComponentesEn(null)
		const incompletos = nuevos.some((b) => !bloqueSchema.safeParse(b).success)
		toast.success(
			`Se agregó “${p.nombre}”.${incompletos ? " Complete lo marcado en rojo (imágenes o destinos)." : " Ajuste el texto a su página."}`,
		)
		window.setTimeout(
			() =>
				contenedor.current
					?.querySelector(`[data-bloque="${nuevos[0]?.id}"]`)
					?.scrollIntoView({ behavior: "smooth", block: "start" }),
			50,
		)
	}

	async function guardar() {
		setIntento(true)
		if (!titulo.trim()) {
			toast.error("Falta el título de la página.")
			return
		}
		if (!validacion.ok) {
			toast.error("Hay bloques incompletos. Revise los que están marcados en rojo.")
			setVista("editar")
			// Abre el primero que falta para que se vea qué le falta.
			const id = primerIncompleto(bloques)
			if (id) {
				setSeleccionado(id)
				window.setTimeout(
					() =>
						contenedor.current
							?.querySelector(`[data-bloque="${id}"]`)
							?.scrollIntoView({ behavior: "smooth", block: "center" }),
					50,
				)
			}
			return
		}
		const res = await execute({
			url: `${BASE}/paginas/${pagina.id}/versiones`,
			body: {
				titulo,
				descripcion,
				nota,
				bloques: validacion.bloques,
				basadaEnVersionId: basadaEn,
				...(esNoticia ? { firma: autorNota, fechaNota, imagenId: imagenId ?? null } : {}),
			},
		})
		if (res.ok) {
			const nuevo = res.data as DetallePagina
			setBasadaEn(nuevo.borrador?.id ?? null)
			if (nuevo.borrador) setNumeroActual(nuevo.borrador.numero)
			setSucio(false)
			setNota("")
			setIntento(false)
			toast.success(
				`Borrador guardado (versión ${nuevo.borrador?.numero}).${
					puede.publicar
						? esNoticia
							? " Actívela o publique sus cambios en Noticias."
							: " Publíquelo desde la página."
						: ""
				}`,
			)
			return
		}
		if (res.status === 409) {
			setConflicto(true)
			return
		}
		const detalle = res.detalle as
			| { referencias?: string[]; estructura?: string[]; bloques?: Array<{ mensaje: string }> }
			| undefined
		setErroresServidor(
			detalle?.referencias ?? detalle?.estructura ?? detalle?.bloques?.map((e) => e.mensaje) ?? [],
		)
		toast.error(mensajeError(res, "No se pudo guardar el borrador."))
	}

	// Una noticia vuelve a su administrador, no al detalle de página (ahí se activa y se publica).
	const destinoVolver =
		pagina.plantilla === "noticia" ? `${RUTA}/noticias` : `${RUTA}/paginas/${pagina.id}`
	const volver = () => navigate(destinoVolver)

	return (
		<ContextoEditor.Provider value={contexto}>
			<PageShell>
				<PageHeader
					breadcrumb={
						<BackLink to={destinoVolver}>
							{pagina.plantilla === "noticia" ? "Noticias" : pagina.tituloMenu}
						</BackLink>
					}
					title="Editar contenido"
					description={`/${pagina.ruta} · editando sobre la versión ${numeroActual}`}
					actions={
						<>
							<Button variant="outline" onClick={() => (sucio ? setSaliendo(true) : volver())}>
								Volver
							</Button>
							<Button onClick={guardar} disabled={guardando || !puede.editar}>
								{guardando ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Save className="size-4" />
								)}
								Guardar borrador
							</Button>
						</>
					}
				/>

				{conflicto && (
					<Alert variant="destructive">
						<CircleAlert className="size-4" />
						<AlertTitle>Alguien más guardó esta página mientras usted la editaba</AlertTitle>
						<AlertDescription className="flex flex-wrap items-center gap-3">
							<span>
								Sus cambios siguen aquí, pero no se guardaron. Copie lo que necesite, recargue y
								vuelve a aplicarlos.
							</span>
							<Button variant="outline" size="sm" onClick={() => window.location.reload()}>
								Recargar (pierde mis cambios)
							</Button>
						</AlertDescription>
					</Alert>
				)}
				{erroresServidor.length > 0 && (
					<Alert variant="destructive">
						<CircleAlert className="size-4" />
						<AlertTitle>No se pudo guardar</AlertTitle>
						<AlertDescription>
							<ul className="list-disc ps-4">
								{erroresServidor.map((e) => (
									<li key={e}>{e}</li>
								))}
							</ul>
						</AlertDescription>
					</Alert>
				)}

				<AvisoPlantilla plantilla={pagina.plantilla} bloques={bloques} />

				<Tabs value={vista} onValueChange={(v) => setVista(v as "editar" | "previa")}>
					<TabsList>
						<TabsTrigger value="editar">Editar</TabsTrigger>
						<TabsTrigger value="previa">Vista previa</TabsTrigger>
					</TabsList>
				</Tabs>

				{vista === "previa" ? (
					<div className="space-y-4">
						{incompletos > 0 && (
							<p className="text-muted-foreground text-sm">
								{incompletos} bloque(s) están incompletos y no aparecen en la vista previa.
								Complételos en “Editar”.
							</p>
						)}
						<VistaPrevia pagina={previaPagina} firma={firma} />
					</div>
				) : (
					<div ref={contenedor} className="space-y-4">
						<Card>
							<CardHeader>
								<CardTitle className="text-base">Página</CardTitle>
							</CardHeader>
							<CardContent>
								<FormGrid>
									<Field
										label="Título"
										span={12}
										required
										error={intento && !titulo.trim() ? "El título es obligatorio." : undefined}
										hint="El encabezado principal de la página y el título de la pestaña."
										htmlFor="ed-titulo"
									>
										<Input
											id="ed-titulo"
											className="bg-card h-9 w-full"
											maxLength={300}
											value={titulo}
											onChange={(e) => {
												setTitulo(e.target.value)
												setSucio(true)
											}}
										/>
									</Field>
									<Field
										label={esNoticia ? "Descripción breve" : "Descripción para buscadores"}
										span={12}
										hint={
											esNoticia
												? `La que se ve al compartir en redes y en la lista de noticias. Una o dos frases (${descripcion.length}/500).`
												: "Opcional. Una o dos frases."
										}
										htmlFor="ed-desc"
									>
										<Textarea
											id="ed-desc"
											rows={2}
											className="bg-card w-full"
											maxLength={500}
											value={descripcion}
											onChange={(e) => {
												setDescripcion(e.target.value)
												setSucio(true)
											}}
										/>
									</Field>
									{esNoticia && (
										<>
											<Field
												label="Autor"
												span={6}
												htmlFor="ed-firma"
												hint="Se muestra como «Por …»."
											>
												<Input
													id="ed-firma"
													className="bg-card h-9 w-full"
													maxLength={200}
													value={autorNota}
													onChange={(e) => {
														setAutorNota(e.target.value)
														setSucio(true)
													}}
												/>
											</Field>
											<Field
												label="Fecha de la noticia"
												span={6}
												htmlFor="ed-fecha"
												hint="Ordena la lista de noticias (la más reciente primero)."
											>
												<Input
													id="ed-fecha"
													type="date"
													className="bg-card h-9 w-full"
													value={fechaNota}
													onChange={(e) => {
														setFechaNota(e.target.value)
														setSucio(true)
													}}
												/>
											</Field>
											<Field
												label="Imagen de portada"
												span={12}
												hint="Encabeza la noticia, aparece en la lista y es la que se ve al compartir en redes. Horizontal, de preferencia 1200 × 630 px."
											>
												<CampoImagen
													opcional
													archivoId={imagenId}
													onChange={(id) => {
														setImagenId(id)
														setSucio(true)
													}}
												/>
											</Field>
										</>
									)}
									<Field
										label="Nota de este cambio"
										span={12}
										hint="Opcional. Aparece en el historial de versiones."
										htmlFor="ed-nota"
									>
										<Input
											id="ed-nota"
											className="bg-card h-9 w-full"
											maxLength={500}
											value={nota}
											onChange={(e) => setNota(e.target.value)}
										/>
									</Field>
								</FormGrid>
							</CardContent>
						</Card>

						{bloques.length === 0 && (
							<Card>
								<CardContent className="flex flex-col items-center gap-3 py-12 text-center">
									<FileText className="text-muted-foreground size-10" strokeWidth={1.5} />
									<div className="space-y-1">
										<p className="text-sm font-medium">La página no tiene bloques</p>
										<p className="text-muted-foreground text-xs">
											Empiece con un componente prediseñado o agregue bloques uno por uno.
										</p>
									</div>
									<div className="flex flex-wrap justify-center gap-2">
										<Button size="sm" onClick={() => setComponentesEn(0)}>
											<LayoutTemplate className="size-4" /> Componentes prediseñados
										</Button>
										<Button
											size="sm"
											variant="outline"
											onClick={() => setAgregarEn({ contenedor: RAIZ, indice: 0 })}
										>
											<Plus className="size-4" /> Agregar bloque
										</Button>
									</div>
								</CardContent>
							</Card>
						)}

						{bloques.length > 0 && (
							<Lienzo
								bloques={bloques}
								cambiarBloques={cambiarBloques}
								erroresRaiz={erroresPorBloque}
								intento={intento}
								seleccionado={seleccionado}
								onSeleccionar={setSeleccionado}
								onAgregar={setAgregarEn}
								opcionesRender={opcionesRender}
							/>
						)}

						{bloques.length > 0 && (
							<div className="flex flex-wrap justify-center gap-2">
								<Button
									variant="outline"
									onClick={() => setAgregarEn({ contenedor: RAIZ, indice: bloques.length })}
								>
									<Plus className="size-4" /> Agregar bloque
								</Button>
								<Button variant="outline" onClick={() => setComponentesEn(bloques.length)}>
									<LayoutTemplate className="size-4" /> Componentes prediseñados
								</Button>
							</div>
						)}
					</div>
				)}

				<CatalogoDialog
					open={agregarEn !== null}
					onOpenChange={(v) => !v && setAgregarEn(null)}
					onElegir={(tipo) =>
						agregar(tipo, agregarEn ?? { contenedor: RAIZ, indice: bloques.length })
					}
					// En una columna caben todos menos la portada y otra sección; los componentes son de página.
					tipos={agregarEn && agregarEn.contenedor !== RAIZ ? TIPOS_EN_COLUMNA : undefined}
					descripcion={
						agregarEn && agregarEn.contenedor !== RAIZ
							? "Dentro de una columna caben todos los bloques menos la portada y otras columnas."
							: undefined
					}
					// Cambiar de diálogo, no apilarlos (§8.2): se cierra este y se abre el de componentes.
					onVerComponentes={
						agregarEn && agregarEn.contenedor !== RAIZ
							? undefined
							: () => {
									const posicion = agregarEn?.indice ?? bloques.length
									setAgregarEn(null)
									setComponentesEn(posicion)
								}
					}
				/>
				<ComponentesDialog
					open={componentesEn !== null}
					onOpenChange={(v) => !v && setComponentesEn(null)}
					onElegir={(p) => insertarComponente(p, componentesEn ?? bloques.length)}
				/>

				<AlertDialog open={saliendo} onOpenChange={setSaliendo}>
					<AlertDialogContent className="sm:max-w-md">
						<AlertDialogHeader>
							<AlertDialogTitle>¿Salir sin guardar?</AlertDialogTitle>
							<AlertDialogDescription>
								Los cambios que no guardó como borrador se perderán.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Seguir editando</AlertDialogCancel>
							<AlertDialogAction onClick={volver}>Salir sin guardar</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</PageShell>
		</ContextoEditor.Provider>
	)
}
