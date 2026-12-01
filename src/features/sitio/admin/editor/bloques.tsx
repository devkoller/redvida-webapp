import { useState, type CSSProperties } from "react"
import {
	Button,
	Combobox,
	Checkbox,
	Input,
	Label,
	RadioGroup,
	RadioGroupItem,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Textarea,
	toast,
} from "@/features/sitio/admin/compat/ui"
import {
	DISTRIBUCIONES,
	ETIQUETAS_ICONO,
	NOMBRES_ICONO,
	crearColumna,
	documentoVacio,
	etiquetaTipoArchivo,
	formatearBytes,
	nuevoId,
	type BloqueEntrada,
	type DocumentoRico,
	type Enlace,
	type NombreIcono,
} from "@redvida/bloques"
import { IconoNombrado } from "@redvida/bloques/react"
import { ArrowLeft, ArrowRight, FilePlus2 } from "lucide-react"
import { Field, FormGrid } from "@/features/sitio/admin/compat/layout"
import { BibliotecaDialog } from "../BibliotecaDialog"
import { useEditorContexto } from "./contexto"
import { EnlaceEditor } from "./EnlaceEditor"
import {
	AccionesOrden,
	BarraPlegado,
	BotonAgregar,
	BotonIcono,
	CampoImagen,
	CampoPdf,
	ElementoLista,
	mover,
	usePlegados,
} from "./piezas"
import { RichTextEditor } from "./RichTextEditor"

/**
 * Formularios de cada tipo de bloque. Trabajan sobre la ENTRADA del esquema (BloqueEntrada):
 * puede estar incompleta mientras se edita; la validación con @redvida/bloques decide
 * al guardar, y sus errores se pintan junto al bloque.
 */
type B<T extends BloqueEntrada["tipo"]> = Extract<BloqueEntrada, { tipo: T }>
type Props<T extends BloqueEntrada["tipo"]> = { bloque: B<T>; onChange: (b: B<T>) => void }

const doc = (v: unknown): DocumentoRico =>
	v && typeof v === "object" ? (v as DocumentoRico) : documentoVacio()

function Opciones<V extends string>({
	id,
	valor,
	opciones,
	onChange,
	etiqueta,
	disabled,
}: {
	id: string
	valor: V
	opciones: Array<[V, string]>
	onChange: (v: V) => void
	etiqueta: string
	disabled?: boolean
}) {
	return (
		<RadioGroup
			value={valor}
			onValueChange={(v) => onChange(v as V)}
			className="flex flex-wrap gap-4"
			aria-label={etiqueta}
			disabled={disabled}
		>
			{opciones.map(([v, t]) => (
				<div key={v} className="flex items-center gap-2">
					<RadioGroupItem value={v} id={`${id}-${v}`} />
					<Label htmlFor={`${id}-${v}`} className="text-sm font-normal">
						{t}
					</Label>
				</div>
			))}
		</RadioGroup>
	)
}

function SelectColumnas({
	id,
	valor,
	onChange,
}: {
	id: string
	valor: 2 | 3 | 4 | undefined
	onChange: (v: 2 | 3 | 4) => void
}) {
	return (
		<Select value={String(valor ?? 3)} onValueChange={(v) => onChange(Number(v) as 2 | 3 | 4)}>
			<SelectTrigger id={id} className="bg-card h-9 w-full">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				<SelectItem value="2">2 columnas</SelectItem>
				<SelectItem value="3">3 columnas</SelectItem>
				<SelectItem value="4">4 columnas</SelectItem>
			</SelectContent>
		</Select>
	)
}

/* ── Portada ──────────────────────────────────────────────────────────────────────────────── */

export function EditorHero({ bloque, onChange }: Props<"hero">) {
	const acciones = bloque.acciones ?? []
	const cambiarAcciones = (lista: typeof acciones) => onChange({ ...bloque, acciones: lista })
	const editarAccion = (id: string, cambio: Partial<(typeof acciones)[number]>) =>
		cambiarAcciones(acciones.map((a) => (a.id === id ? { ...a, ...cambio } : a)))
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field
					label="Antetítulo"
					span={12}
					htmlFor={`${bloque.id}-ante`}
					hint='Línea corta sobre el título, p. ej. "OPD Hospital Civil de Guadalajara".'
				>
					<Input
						id={`${bloque.id}-ante`}
						className="bg-card h-9 w-full"
						maxLength={120}
						value={bloque.antetitulo ?? ""}
						onChange={(e) => onChange({ ...bloque, antetitulo: e.target.value })}
					/>
				</Field>
				<Field label="Título" span={12} required htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field label="Subtítulo" span={12} htmlFor={`${bloque.id}-sub`}>
					<Input
						id={`${bloque.id}-sub`}
						className="bg-card h-9 w-full"
						maxLength={400}
						value={bloque.subtitulo ?? ""}
						onChange={(e) => onChange({ ...bloque, subtitulo: e.target.value })}
					/>
				</Field>
				<Field
					label="Nota"
					span={12}
					htmlFor={`${bloque.id}-nota`}
					hint="Línea pequeña bajo los botones, p. ej. «Gratuito · Voluntario»."
				>
					<Input
						id={`${bloque.id}-nota`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.nota ?? ""}
						onChange={(e) => onChange({ ...bloque, nota: e.target.value })}
					/>
				</Field>
				<Field label="Imagen de fondo" span={6} hint="Horizontal, de al menos 1600 px de ancho.">
					<CampoImagen
						opcional
						archivoId={bloque.imagen?.archivoId}
						onChange={(id) => onChange({ ...bloque, imagen: id ? { archivoId: id } : undefined })}
					/>
				</Field>
				<Field label="Alineación del texto" span={6}>
					<Opciones
						id={`${bloque.id}-alin`}
						etiqueta="Alineación"
						valor={bloque.alineacion ?? "izquierda"}
						opciones={[
							["izquierda", "Izquierda"],
							["centro", "Centro"],
						]}
						onChange={(v) => onChange({ ...bloque, alineacion: v })}
					/>
				</Field>
			</FormGrid>
			{acciones.map((a, i) => (
				<ElementoLista
					key={a.id}
					titulo={a.texto || (i === 0 ? "Botón principal" : "Botón secundario")}
					nombre="botón"
					indice={i}
					total={acciones.length}
					onMover={(d, h) => cambiarAcciones(mover(acciones, d, h))}
					onQuitar={() => cambiarAcciones(acciones.filter((x) => x.id !== a.id))}
				>
					<FormGrid>
						<Field
							label="Texto del botón"
							span={6}
							required
							htmlFor={`${a.id}-texto`}
							hint={i === 0 ? "El principal (blanco)." : "El secundario (vidrio)."}
						>
							<Input
								id={`${a.id}-texto`}
								className="bg-card h-9 w-full"
								maxLength={60}
								value={a.texto ?? ""}
								onChange={(e) => editarAccion(a.id, { texto: e.target.value })}
							/>
						</Field>
						<Field label="Lleva a" span={12} required>
							<EnlaceEditor
								id={`${a.id}-enlace`}
								valor={a.enlace as Partial<Enlace>}
								onChange={(enlace) => editarAccion(a.id, { enlace: enlace as Enlace })}
							/>
						</Field>
					</FormGrid>
				</ElementoLista>
			))}
			{acciones.length < 2 && (
				<BotonAgregar
					texto="Agregar botón a la portada"
					onClick={() =>
						cambiarAcciones([
							...acciones,
							{ id: nuevoId(), texto: "", enlace: { tipo: "pagina" } as unknown as Enlace },
						])
					}
				/>
			)}
		</div>
	)
}

/* ── Texto ────────────────────────────────────────────────────────────────────────────────── */

export function EditorTexto({ bloque, onChange }: Props<"texto">) {
	return (
		<FormGrid>
			<Field label="Ancho" span={12}>
				<Opciones
					id={`${bloque.id}-ancho`}
					etiqueta="Ancho"
					valor={bloque.ancho ?? "lectura"}
					opciones={[
						["lectura", "Lectura (renglones cortos)"],
						["completo", "Todo el ancho"],
					]}
					onChange={(ancho) => onChange({ ...bloque, ancho })}
				/>
			</Field>
			<div className="sm:col-span-12">
				<RichTextEditor
					id={`${bloque.id}-texto`}
					etiqueta="Texto"
					minimo="min-h-40"
					valor={doc(bloque.contenido)}
					onChange={(contenido) => onChange({ ...bloque, contenido })}
				/>
			</div>
		</FormGrid>
	)
}

/* ── Secciones plegables ──────────────────────────────────────────────────────────────────── */

export function EditorAcordeon({ bloque, onChange }: Props<"acordeon">) {
	const elementos = bloque.elementos ?? []
	const cambiar = (lista: typeof elementos) => onChange({ ...bloque, elementos: lista })
	const { senalPlegado } = useEditorContexto()
	// Con muchas secciones (las funciones de cada puesto) el editor se volvía kilométrico.
	const plegado = usePlegados(
		elementos.map((e) => e.id),
		elementos.length > 3,
		senalPlegado,
	)
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field label="Al abrir la página" span={6}>
					<div className="flex h-9 items-center gap-2">
						<Checkbox
							id={`${bloque.id}-abierta`}
							checked={bloque.primeraAbierta ?? false}
							onCheckedChange={(v) => onChange({ ...bloque, primeraAbierta: v === true })}
						/>
						<Label htmlFor={`${bloque.id}-abierta`} className="text-sm font-normal">
							Mostrar abierta la primera sección
						</Label>
					</div>
				</Field>
			</FormGrid>
			{elementos.length > 1 && (
				<BarraPlegado
					total={elementos.length}
					plegados={elementos.filter((e) => plegado.plegados.has(e.id)).length}
					nombre="secciones"
					onExpandir={plegado.desplegarTodos}
					onContraer={plegado.plegarTodos}
				/>
			)}
			{elementos.map((e, i) => (
				<ElementoLista
					key={e.id}
					titulo={e.titulo || "Sección sin título"}
					nombre="sección"
					indice={i}
					total={elementos.length}
					plegado={plegado.plegados.has(e.id)}
					onAlternar={() => plegado.alternar(e.id)}
					onMover={(d, h) => cambiar(mover(elementos, d, h))}
					onQuitar={() => cambiar(elementos.filter((x) => x.id !== e.id))}
				>
					<Field label="Título de la sección" span={12} required htmlFor={`${e.id}-titulo`}>
						<Input
							id={`${e.id}-titulo`}
							className="bg-card h-9 w-full"
							maxLength={200}
							value={e.titulo ?? ""}
							onChange={(ev) =>
								cambiar(
									elementos.map((x) => (x.id === e.id ? { ...x, titulo: ev.target.value } : x)),
								)
							}
						/>
					</Field>
					<RichTextEditor
						id={`${e.id}-contenido`}
						etiqueta={`Contenido de ${e.titulo || "la sección"}`}
						valor={doc(e.contenido)}
						onChange={(contenido) =>
							cambiar(elementos.map((x) => (x.id === e.id ? { ...x, contenido } : x)))
						}
					/>
				</ElementoLista>
			))}
			<BotonAgregar
				texto="Agregar sección"
				onClick={() =>
					cambiar([...elementos, { id: nuevoId(), titulo: "", contenido: documentoVacio() }])
				}
			/>
		</div>
	)
}

/* ── Personas ─────────────────────────────────────────────────────────────────────────────── */

export function EditorPersonas({ bloque, onChange }: Props<"personas">) {
	const elementos = bloque.elementos ?? []
	const cambiar = (lista: typeof elementos) => onChange({ ...bloque, elementos: lista })
	const editar = (id: string, cambio: Partial<(typeof elementos)[number]>) =>
		cambiar(elementos.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field
					label="Presentación"
					span={6}
					hint="Tarjetas con foto, nombre y cargo: abren la página propia de la persona si tiene, o una ventana con su semblanza."
				>
					<Opciones
						id={`${bloque.id}-presentacion`}
						etiqueta="Presentación"
						valor={bloque.presentacion ?? "fichas"}
						opciones={[
							["fichas", "Fichas completas"],
							["ventana", "Tarjetas (abren su página o una ventana)"],
						]}
						onChange={(v) => onChange({ ...bloque, presentacion: v })}
					/>
				</Field>
			</FormGrid>
			{elementos.map((p, i) => (
				<ElementoLista
					key={p.id}
					titulo={p.nombre || "Persona sin nombre"}
					nombre="persona"
					indice={i}
					total={elementos.length}
					onMover={(d, h) => cambiar(mover(elementos, d, h))}
					onQuitar={() => cambiar(elementos.filter((x) => x.id !== p.id))}
				>
					<FormGrid>
						<Field label="Nombre" span={6} required htmlFor={`${p.id}-nombre`}>
							<Input
								id={`${p.id}-nombre`}
								className="bg-card h-9 w-full"
								maxLength={200}
								value={p.nombre ?? ""}
								onChange={(e) => editar(p.id, { nombre: e.target.value })}
							/>
						</Field>
						<Field label="Cargo" span={6} htmlFor={`${p.id}-cargo`}>
							<Input
								id={`${p.id}-cargo`}
								className="bg-card h-9 w-full"
								maxLength={300}
								value={p.cargo ?? ""}
								onChange={(e) => editar(p.id, { cargo: e.target.value })}
							/>
						</Field>
						<Field label="Correo" span={4} htmlFor={`${p.id}-correo`}>
							<Input
								id={`${p.id}-correo`}
								type="email"
								className="bg-card h-9 w-full"
								maxLength={200}
								value={p.correo ?? ""}
								onChange={(e) => editar(p.id, { correo: e.target.value })}
							/>
						</Field>
						<Field label="Teléfono" span={4} htmlFor={`${p.id}-tel`} hint='Puede incluir "Ext."'>
							<Input
								id={`${p.id}-tel`}
								type="tel"
								inputMode="tel"
								className="bg-card h-9 w-full"
								maxLength={100}
								value={p.telefono ?? ""}
								onChange={(e) => editar(p.id, { telefono: e.target.value })}
							/>
						</Field>
						<Field label="Foto" span={4}>
							<CampoImagen
								opcional
								archivoId={p.foto?.archivoId}
								onChange={(id) => editar(p.id, { foto: id ? { archivoId: id } : undefined })}
							/>
						</Field>
						<Field
							label="Resumen"
							span={12}
							htmlFor={`${p.id}-resumen`}
							hint="Una o dos líneas bajo el cargo."
						>
							<Textarea
								id={`${p.id}-resumen`}
								rows={2}
								className="bg-card w-full"
								maxLength={1000}
								value={p.resumen ?? ""}
								onChange={(e) => editar(p.id, { resumen: e.target.value })}
							/>
						</Field>
						<Field
							label="Título del detalle plegable"
							span={6}
							htmlFor={`${p.id}-dt`}
							hint='Por ejemplo, "Ver funciones".'
						>
							<Input
								id={`${p.id}-dt`}
								className="bg-card h-9 w-full"
								maxLength={150}
								value={p.detalleTitulo ?? ""}
								onChange={(e) => editar(p.id, { detalleTitulo: e.target.value })}
							/>
						</Field>
						<Field label="Detalle" span={6}>
							<div className="flex h-9 items-center gap-2">
								<Checkbox
									id={`${p.id}-condetalle`}
									checked={p.detalle !== undefined}
									onCheckedChange={(v) =>
										editar(p.id, { detalle: v === true ? documentoVacio() : undefined })
									}
								/>
								<Label htmlFor={`${p.id}-condetalle`} className="text-sm font-normal">
									Incluir texto plegable (funciones, semblanza…)
								</Label>
							</div>
						</Field>
					</FormGrid>
					{p.detalle !== undefined && (
						<RichTextEditor
							id={`${p.id}-detalle`}
							etiqueta={`Detalle de ${p.nombre || "la persona"}`}
							minimo="min-h-24"
							valor={doc(p.detalle)}
							onChange={(detalle) => editar(p.id, { detalle })}
						/>
					)}
					<FormGrid>
						<Field
							label="Página propia"
							span={12}
							hint={
								bloque.presentacion === "ventana"
									? "Si la elige, la tarjeta abre esa página en lugar de la ventana."
									: "Si la elige, la ficha muestra «Ver perfil»."
							}
						>
							<div className="flex h-9 items-center gap-2">
								<Checkbox
									id={`${p.id}-conenlace`}
									checked={p.enlace !== undefined}
									onCheckedChange={(v) =>
										editar(p.id, {
											enlace: v === true ? ({ tipo: "pagina" } as unknown as Enlace) : undefined,
										})
									}
								/>
								<Label htmlFor={`${p.id}-conenlace`} className="text-sm font-normal">
									Lleva a otra página (su perfil, una pantalla de RedVida o una dirección web)
								</Label>
							</div>
						</Field>
						{p.enlace !== undefined && (
							<Field label="Lleva a" span={12} required>
								<EnlaceEditor
									id={`${p.id}-enlace`}
									valor={p.enlace as Partial<Enlace>}
									onChange={(enlace) => editar(p.id, { enlace: enlace as Enlace })}
								/>
							</Field>
						)}
					</FormGrid>
				</ElementoLista>
			))}
			<BotonAgregar
				texto="Agregar persona"
				onClick={() => cambiar([...elementos, { id: nuevoId(), nombre: "" }])}
			/>
		</div>
	)
}

/* ── Documentos ───────────────────────────────────────────────────────────────────────────── */

export function EditorDocumentos({ bloque, onChange }: Props<"documentos">) {
	const ctx = useEditorContexto()
	const [agregandoEn, setAgregandoEn] = useState<string | null>(null)
	const grupos = bloque.grupos ?? []
	const cambiar = (lista: typeof grupos) => onChange({ ...bloque, grupos: lista })
	const editarGrupo = (id: string, cambio: Partial<(typeof grupos)[number]>) =>
		cambiar(grupos.map((g) => (g.id === id ? { ...g, ...cambio } : g)))

	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field
					label="Orden"
					span={6}
					hint="Por año: los marcados como vigentes arriba y el resto agrupado por año."
				>
					<Opciones
						id={`${bloque.id}-modo`}
						etiqueta="Orden de los documentos"
						valor={bloque.modo ?? "lista"}
						opciones={[
							["lista", "Como los acomode"],
							["por_anio", "Por año"],
						]}
						onChange={(v) => onChange({ ...bloque, modo: v })}
					/>
				</Field>
				<Field label="Descripción" span={12} htmlFor={`${bloque.id}-desc`}>
					<Textarea
						id={`${bloque.id}-desc`}
						rows={2}
						className="bg-card w-full"
						maxLength={1000}
						value={bloque.descripcion ?? ""}
						onChange={(e) => onChange({ ...bloque, descripcion: e.target.value })}
					/>
				</Field>
			</FormGrid>

			{grupos.map((g, gi) => {
				const archivos = g.archivos ?? []
				const cambiarArchivos = (lista: typeof archivos) => editarGrupo(g.id, { archivos: lista })
				return (
					<ElementoLista
						key={g.id}
						titulo={g.titulo || (grupos.length > 1 ? "Grupo sin título" : "Documentos")}
						nombre="grupo"
						indice={gi}
						total={grupos.length}
						onMover={(d, h) => cambiar(mover(grupos, d, h))}
						onQuitar={() => cambiar(grupos.filter((x) => x.id !== g.id))}
					>
						<Field
							label="Título del grupo"
							span={12}
							htmlFor={`${g.id}-titulo`}
							hint='Opcional. Por ejemplo, "Procedimientos" o "Formatos".'
						>
							<Input
								id={`${g.id}-titulo`}
								className="bg-card h-9 w-full"
								maxLength={200}
								value={g.titulo ?? ""}
								onChange={(e) => editarGrupo(g.id, { titulo: e.target.value })}
							/>
						</Field>
						{archivos.length > 0 && (
							<ul className="divide-y rounded-md border">
								{archivos.map((a, ai) => {
									const meta = ctx.archivos[a.archivoId]
									return (
										<li
											key={`${a.archivoId}-${ai}`}
											className="flex flex-wrap items-center gap-3 px-3 py-2"
										>
											<div className="min-w-0 flex-1 space-y-1">
												<Label
													htmlFor={`${g.id}-${ai}-titulo`}
													className="text-muted-foreground block truncate text-xs"
													title={meta?.titulo}
												>
													{meta
														? `${meta.titulo} · ${etiquetaTipoArchivo(meta.extension)} · ${formatearBytes(meta.bytes)}${meta.anio ? ` · ${meta.anio}` : ""}`
														: `Archivo #${a.archivoId} (no disponible)`}
												</Label>
												<Input
													id={`${g.id}-${ai}-titulo`}
													className="bg-card h-9 w-full"
													maxLength={300}
													placeholder={meta?.titulo ?? "Título visible"}
													value={a.titulo ?? ""}
													onChange={(e) =>
														cambiarArchivos(
															archivos.map((x, xi) =>
																xi === ai ? { ...x, titulo: e.target.value } : x,
															),
														)
													}
												/>
											</div>
											<div className="flex items-center gap-2">
												<Checkbox
													id={`${g.id}-${ai}-vigente`}
													checked={a.vigente ?? false}
													onCheckedChange={(v) =>
														cambiarArchivos(
															archivos.map((x, xi) =>
																xi === ai ? { ...x, vigente: v === true } : x,
															),
														)
													}
												/>
												<Label htmlFor={`${g.id}-${ai}-vigente`} className="text-sm font-normal">
													Vigente
												</Label>
											</div>
											<AccionesOrden
												indice={ai}
												total={archivos.length}
												nombre="documento"
												onMover={(d, h) => cambiarArchivos(mover(archivos, d, h))}
												onQuitar={() => cambiarArchivos(archivos.filter((_, xi) => xi !== ai))}
											/>
										</li>
									)
								})}
							</ul>
						)}
						<Button type="button" variant="outline" size="sm" onClick={() => setAgregandoEn(g.id)}>
							<FilePlus2 className="size-4" /> Agregar documentos
						</Button>
					</ElementoLista>
				)
			})}
			<BotonAgregar
				texto="Agregar grupo"
				onClick={() => cambiar([...grupos, { id: nuevoId(), archivos: [] }])}
			/>

			<BibliotecaDialog
				sitioId={ctx.sitioId}
				firma={ctx.firma}
				open={agregandoEn !== null}
				onOpenChange={(v) => !v && setAgregandoEn(null)}
				multiple
				onElegir={(elegidos) => {
					ctx.registrarArchivos(elegidos)
					const grupo = grupos.find((g) => g.id === agregandoEn)
					if (!grupo) return
					const ya = new Set((grupo.archivos ?? []).map((a) => a.archivoId))
					editarGrupo(grupo.id, {
						archivos: [
							...(grupo.archivos ?? []),
							...elegidos.filter((e) => !ya.has(e.id)).map((e) => ({ archivoId: e.id })),
						],
					})
				}}
			/>
		</div>
	)
}

/* ── Galería ──────────────────────────────────────────────────────────────────────────────── */

export function EditorGaleria({ bloque, onChange }: Props<"galeria">) {
	const ctx = useEditorContexto()
	const [agregando, setAgregando] = useState(false)
	const [documentoDe, setDocumentoDe] = useState<string | null>(null)
	const elementos = bloque.elementos ?? []
	const cambiar = (lista: typeof elementos) => onChange({ ...bloque, elementos: lista })
	const editar = (id: string, cambio: Partial<(typeof elementos)[number]>) =>
		cambiar(elementos.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field label="Cómo se muestran" span={6}>
					<Opciones
						id={`${bloque.id}-modo`}
						etiqueta="Cómo se muestran"
						valor={bloque.modo ?? "cuadricula"}
						opciones={[
							["cuadricula", "Cuadrícula"],
							["carrusel", "Carrusel (una a la vez)"],
						]}
						onChange={(modo) => onChange({ ...bloque, modo })}
					/>
				</Field>
				{(bloque.modo ?? "cuadricula") === "cuadricula" ? (
					<Field label="Columnas" span={4} htmlFor={`${bloque.id}-cols`}>
						<SelectColumnas
							id={`${bloque.id}-cols`}
							valor={bloque.columnas}
							onChange={(columnas) => onChange({ ...bloque, columnas })}
						/>
					</Field>
				) : (
					<Field
						label="Avance automático"
						span={4}
						htmlFor={`${bloque.id}-intervalo`}
						hint="Se detiene con el puntero encima y tiene botón de pausa."
					>
						<Select
							value={String(bloque.intervalo ?? 0)}
							onValueChange={(v) => onChange({ ...bloque, intervalo: Number(v) })}
						>
							<SelectTrigger id={`${bloque.id}-intervalo`} className="bg-card h-9 w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="0">No, solo con las flechas</SelectItem>
								<SelectItem value="4">Cada 4 segundos</SelectItem>
								<SelectItem value="6">Cada 6 segundos</SelectItem>
								<SelectItem value="8">Cada 8 segundos</SelectItem>
								<SelectItem value="12">Cada 12 segundos</SelectItem>
							</SelectContent>
						</Select>
					</Field>
				)}
			</FormGrid>
			{elementos.map((e, i) => {
				const documento = e.documento ? ctx.archivos[e.documento.archivoId] : undefined
				return (
					<ElementoLista
						key={e.id}
						titulo={e.pie || ctx.archivos[e.imagen?.archivoId ?? 0]?.titulo || "Imagen"}
						nombre="imagen"
						indice={i}
						total={elementos.length}
						onMover={(d, h) => cambiar(mover(elementos, d, h))}
						onQuitar={() => cambiar(elementos.filter((x) => x.id !== e.id))}
					>
						<FormGrid>
							<Field label="Imagen" span={6} required>
								<CampoImagen
									archivoId={e.imagen?.archivoId || undefined}
									onChange={(id) => id && editar(e.id, { imagen: { archivoId: id } })}
								/>
							</Field>
							<Field
								label="Documento relacionado"
								span={6}
								hint="Opcional: el PDF completo de la pieza."
							>
								<div className="flex items-center gap-2">
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => setDocumentoDe(e.id)}
									>
										{documento ? "Cambiar" : "Elegir documento"}
									</Button>
									{documento && (
										<>
											<span className="truncate text-sm" title={documento.titulo}>
												{documento.titulo}
											</span>
											<Button
												type="button"
												variant="ghost"
												size="sm"
												onClick={() => editar(e.id, { documento: undefined })}
											>
												Quitar
											</Button>
										</>
									)}
								</div>
							</Field>
							<Field label="Pie de imagen" span={12} htmlFor={`${e.id}-pie`}>
								<Input
									id={`${e.id}-pie`}
									className="bg-card h-9 w-full"
									maxLength={300}
									value={e.pie ?? ""}
									onChange={(ev) => editar(e.id, { pie: ev.target.value })}
								/>
							</Field>
						</FormGrid>
					</ElementoLista>
				)
			})}
			<BotonAgregar texto="Agregar imágenes" onClick={() => setAgregando(true)} />
			<BibliotecaDialog
				sitioId={ctx.sitioId}
				firma={ctx.firma}
				open={agregando}
				onOpenChange={setAgregando}
				multiple
				soloImagenes
				titulo="Agregar imágenes a la galería"
				onElegir={(elegidas) => {
					ctx.registrarArchivos(elegidas)
					cambiar([
						...elementos,
						...elegidas.map((a) => ({ id: nuevoId(), imagen: { archivoId: a.id }, pie: a.titulo })),
					])
				}}
			/>
			<BibliotecaDialog
				sitioId={ctx.sitioId}
				firma={ctx.firma}
				open={documentoDe !== null}
				onOpenChange={(v) => !v && setDocumentoDe(null)}
				titulo="Documento relacionado"
				onElegir={([a]) => {
					if (!a || !documentoDe) return
					ctx.registrarArchivos([a])
					editar(documentoDe, { documento: { archivoId: a.id } })
				}}
			/>
		</div>
	)
}

/* ── Tarjetas ─────────────────────────────────────────────────────────────────────────────── */

export function EditorTarjetas({ bloque, onChange }: Props<"tarjetas">) {
	const elementos = bloque.elementos ?? []
	const cambiar = (lista: typeof elementos) => onChange({ ...bloque, elementos: lista })
	const editar = (id: string, cambio: Partial<(typeof elementos)[number]>) =>
		cambiar(elementos.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field label="Columnas" span={3} htmlFor={`${bloque.id}-cols`}>
					<SelectColumnas
						id={`${bloque.id}-cols`}
						valor={bloque.columnas}
						onChange={(columnas) => onChange({ ...bloque, columnas })}
					/>
				</Field>
			</FormGrid>
			{elementos.map((t, i) => (
				<ElementoLista
					key={t.id}
					titulo={t.titulo || "Tarjeta sin título"}
					nombre="tarjeta"
					indice={i}
					total={elementos.length}
					onMover={(d, h) => cambiar(mover(elementos, d, h))}
					onQuitar={() => cambiar(elementos.filter((x) => x.id !== t.id))}
				>
					<FormGrid>
						<Field label="Título" span={6} required htmlFor={`${t.id}-titulo`}>
							<Input
								id={`${t.id}-titulo`}
								className="bg-card h-9 w-full"
								maxLength={150}
								value={t.titulo ?? ""}
								onChange={(e) => editar(t.id, { titulo: e.target.value })}
							/>
						</Field>
						<Field
							label="Ícono"
							span={6}
							htmlFor={`${t.id}-icono`}
							hint="Si elige una imagen, se muestra la imagen."
						>
							<SelectIcono
								id={`${t.id}-icono`}
								valor={t.icono}
								onChange={(icono) => editar(t.id, { icono })}
							/>
						</Field>
						<Field label="Imagen (opcional)" span={12}>
							<CampoImagen
								opcional
								archivoId={t.imagen?.archivoId}
								onChange={(id) => editar(t.id, { imagen: id ? { archivoId: id } : undefined })}
							/>
						</Field>
						<Field label="Descripción" span={12} htmlFor={`${t.id}-desc`}>
							<Input
								id={`${t.id}-desc`}
								className="bg-card h-9 w-full"
								maxLength={400}
								value={t.descripcion ?? ""}
								onChange={(e) => editar(t.id, { descripcion: e.target.value })}
							/>
						</Field>
						<Field label="Lleva a" span={12} required>
							<EnlaceEditor
								id={`${t.id}-enlace`}
								valor={t.enlace as Partial<Enlace>}
								onChange={(enlace) => editar(t.id, { enlace: enlace as Enlace })}
							/>
						</Field>
					</FormGrid>
				</ElementoLista>
			))}
			<BotonAgregar
				texto="Agregar tarjeta"
				onClick={() =>
					cambiar([
						...elementos,
						{ id: nuevoId(), titulo: "", enlace: { tipo: "pagina" } as unknown as Enlace },
					])
				}
			/>
		</div>
	)
}

/* ── Botón ────────────────────────────────────────────────────────────────────────────────── */

export function EditorBoton({ bloque, onChange }: Props<"boton">) {
	return (
		<FormGrid>
			<Field
				label="Texto del botón"
				span={6}
				required
				htmlFor={`${bloque.id}-texto`}
				hint='Con verbo: "Enviar solicitud de capacitación".'
			>
				<Input
					id={`${bloque.id}-texto`}
					className="bg-card h-9 w-full"
					maxLength={80}
					value={bloque.texto ?? ""}
					onChange={(e) => onChange({ ...bloque, texto: e.target.value })}
				/>
			</Field>
			<Field label="Estilo" span={3}>
				<Opciones
					id={`${bloque.id}-var`}
					etiqueta="Estilo"
					valor={bloque.variante ?? "primario"}
					opciones={[
						["primario", "Relleno"],
						["secundario", "Contorno"],
					]}
					onChange={(variante) => onChange({ ...bloque, variante })}
				/>
			</Field>
			<Field label="Posición" span={3}>
				<Opciones
					id={`${bloque.id}-alin`}
					etiqueta="Posición"
					valor={bloque.alineacion ?? "izquierda"}
					opciones={[
						["izquierda", "Izquierda"],
						["centro", "Centro"],
					]}
					onChange={(alineacion) => onChange({ ...bloque, alineacion })}
				/>
			</Field>
			<Field label="Lleva a" span={12} required>
				<EnlaceEditor
					id={`${bloque.id}-enlace`}
					valor={bloque.enlace as Partial<Enlace>}
					onChange={(enlace) => onChange({ ...bloque, enlace: enlace as Enlace })}
				/>
			</Field>
		</FormGrid>
	)
}

/* ── Imagen ───────────────────────────────────────────────────────────────────────────────── */

/** Tamaños que ofrece el editor (% del ancho disponible). 100 = su tamaño natural. */
const TAMANOS_IMAGEN: Array<[number, string]> = [
	[100, "Original (sin reducir)"],
	[75, "Grande · 75 %"],
	[66, "Dos tercios · 66 %"],
	[50, "Mediana · 50 %"],
	[33, "Un tercio · 33 %"],
	[25, "Pequeña · 25 %"],
	[15, "Muy pequeña · 15 %"],
]

export function EditorImagen({ bloque, onChange }: Props<"imagen">) {
	const [conEnlace, setConEnlace] = useState(bloque.enlace !== undefined)
	const completa = bloque.ancho === "completo"
	const tamano = bloque.tamano ?? 100
	// Un valor que no está en la lista (puesto a mano o por el importador) se conserva y se muestra.
	const opcionesTamano = TAMANOS_IMAGEN.some(([v]) => v === tamano)
		? TAMANOS_IMAGEN
		: [...TAMANOS_IMAGEN, [tamano, `Personalizado · ${tamano} %`] as [number, string]]
	return (
		<FormGrid>
			<Field label="Imagen" span={6} required>
				<CampoImagen
					archivoId={bloque.imagen?.archivoId || undefined}
					onChange={(id) => id && onChange({ ...bloque, imagen: { archivoId: id } })}
				/>
			</Field>
			<Field label="Ancho" span={6}>
				<Opciones
					id={`${bloque.id}-ancho`}
					etiqueta="Ancho"
					valor={bloque.ancho ?? "normal"}
					opciones={[
						["normal", "Normal"],
						["completo", "Todo el ancho"],
					]}
					onChange={(ancho) => onChange({ ...bloque, ancho })}
				/>
			</Field>
			<Field
				label="Tamaño"
				span={6}
				htmlFor={`${bloque.id}-tamano`}
				hint={
					completa
						? "Con «Todo el ancho» la imagen ocupa todo el espacio."
						: "Porcentaje del ancho de la página (o de la columna)."
				}
			>
				<Select
					value={String(tamano)}
					onValueChange={(v) => onChange({ ...bloque, tamano: Number(v) })}
					disabled={completa}
				>
					<SelectTrigger id={`${bloque.id}-tamano`} className="bg-card h-9 w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{opcionesTamano.map(([v, t]) => (
							<SelectItem key={v} value={String(v)}>
								{t}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</Field>
			<Field label="Posición" span={6}>
				<Opciones
					id={`${bloque.id}-alin`}
					etiqueta="Posición"
					valor={bloque.alineacion ?? "izquierda"}
					opciones={[
						["izquierda", "Izquierda"],
						["centro", "Centro"],
						["derecha", "Derecha"],
					]}
					onChange={(alineacion) => onChange({ ...bloque, alineacion })}
				/>
			</Field>
			<Field label="Pie de imagen" span={12} htmlFor={`${bloque.id}-pie`}>
				<Input
					id={`${bloque.id}-pie`}
					className="bg-card h-9 w-full"
					maxLength={300}
					value={bloque.pie ?? ""}
					onChange={(e) => onChange({ ...bloque, pie: e.target.value })}
				/>
			</Field>
			<Field label="Enlace" span={12}>
				<div className="space-y-3">
					<div className="flex items-center gap-2">
						<Checkbox
							id={`${bloque.id}-conenlace`}
							checked={conEnlace}
							onCheckedChange={(v) => {
								setConEnlace(v === true)
								if (v !== true) onChange({ ...bloque, enlace: undefined })
							}}
						/>
						<Label htmlFor={`${bloque.id}-conenlace`} className="text-sm font-normal">
							Al hacer clic en la imagen, llevar a otro lugar
						</Label>
					</div>
					{conEnlace && (
						<EnlaceEditor
							id={`${bloque.id}-enlace`}
							valor={bloque.enlace as Partial<Enlace> | undefined}
							onChange={(enlace) => onChange({ ...bloque, enlace: enlace as Enlace })}
						/>
					)}
				</div>
			</Field>
		</FormGrid>
	)
}

/* ── Visor de PDF ─────────────────────────────────────────────────────────────────────────── */

export function EditorPdf({ bloque, onChange }: Props<"pdf">) {
	const vista = bloque.vista ?? "visor"
	// Si el PDF trae la medida de su primera hoja (se guarda al subirlo), esa manda.
	const archivo = useEditorContexto().archivos[bloque.archivo?.archivoId ?? 0]
	const medida =
		archivo?.ancho && archivo.alto ? { ancho: archivo.ancho, alto: archivo.alto } : null
	return (
		<FormGrid>
			<Field label="Documento" span={6} required hint="Se ve dentro de la página, sin descargarlo.">
				<CampoPdf
					archivoId={bloque.archivo?.archivoId || undefined}
					onChange={(id) => onChange({ ...bloque, archivo: { archivoId: id } })}
				/>
			</Field>
			<Field
				label="Título del bloque"
				span={6}
				htmlFor={`${bloque.id}-titulo`}
				hint="Opcional. Va arriba del visor."
			>
				<Input
					id={`${bloque.id}-titulo`}
					className="bg-card h-9 w-full"
					maxLength={200}
					value={bloque.titulo ?? ""}
					onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
				/>
			</Field>
			<Field
				label="Cómo se muestra"
				span={6}
				hint="«Hoja completa»: solo la primera hoja; un clic en ella abre el documento para leerlo."
			>
				<Opciones
					id={`${bloque.id}-vista`}
					etiqueta="Cómo se muestra"
					valor={vista}
					opciones={[
						["visor", "Visor con barra"],
						["hoja", "Hoja completa"],
					]}
					onChange={(v) => onChange({ ...bloque, vista: v })}
				/>
			</Field>
			<Field
				label="Orientación de las hojas"
				span={6}
				hint={
					medida
						? `Se toma del PDF: hoja ${medida.ancho > medida.alto ? "horizontal" : "vertical"} de ${Math.round((medida.ancho / 72) * 2.54)} × ${Math.round((medida.alto / 72) * 2.54)} cm.`
						: "Elija la de su documento para que la hoja llene el visor sin espacio negro."
				}
			>
				<Opciones
					id={`${bloque.id}-orientacion`}
					etiqueta="Orientación de las hojas"
					disabled={!!medida}
					valor={
						medida
							? medida.ancho > medida.alto
								? "horizontal"
								: "vertical"
							: (bloque.orientacion ?? "vertical")
					}
					opciones={[
						["vertical", "Vertical"],
						["horizontal", "Horizontal"],
					]}
					onChange={(orientacion) => onChange({ ...bloque, orientacion })}
				/>
			</Field>
			{/* En «hoja completa» el alto lo da la hoja: el campo se queda en su lugar, deshabilitado (§6). */}
			<Field
				label="Alto del visor"
				span={6}
				hint={
					vista === "hoja"
						? "No aplica con «Hoja completa»: mide lo que mide la hoja."
						: "Es el alto máximo: en una columna angosta se acorta a la forma de la hoja."
				}
			>
				<Opciones
					id={`${bloque.id}-alto`}
					etiqueta="Alto del visor"
					valor={bloque.alto ?? "medio"}
					opciones={[
						["bajo", "Bajo"],
						["medio", "Medio"],
						["alto", "Alto"],
					]}
					disabled={vista === "hoja"}
					onChange={(alto) => onChange({ ...bloque, alto })}
				/>
			</Field>
			<Field
				label="Descarga"
				span={6}
				hint={
					archivo?.soloLectura
						? "Este PDF es de solo consulta (se marca en la Biblioteca): en el sitio solo se ve, sin «Abrir» ni «Descargar»."
						: "Sin esta opción el PDF solo se lee en el sitio: sin «Descargar», sin «Abrir» en otra pestaña y sin imprimir."
				}
			>
				<div className="flex h-9 items-center gap-2">
					<Checkbox
						id={`${bloque.id}-descarga`}
						checked={!archivo?.soloLectura && (bloque.descarga ?? false)}
						disabled={archivo?.soloLectura}
						onCheckedChange={(v) => onChange({ ...bloque, descarga: v === true })}
					/>
					<Label htmlFor={`${bloque.id}-descarga`} className="text-sm font-normal">
						Mostrar también el botón «Descargar»
					</Label>
				</div>
			</Field>
		</FormGrid>
	)
}

/* ── Título ───────────────────────────────────────────────────────────────────────────────── */

export function EditorTitulo({ bloque, onChange }: Props<"titulo">) {
	return (
		<FormGrid>
			<Field label="Título" span={12} required htmlFor={`${bloque.id}-texto`}>
				<Input
					id={`${bloque.id}-texto`}
					className="bg-card h-9 w-full"
					maxLength={200}
					value={bloque.texto ?? ""}
					onChange={(e) => onChange({ ...bloque, texto: e.target.value })}
				/>
			</Field>
			<Field
				label="Subtítulo"
				span={12}
				htmlFor={`${bloque.id}-sub`}
				hint="Opcional. Una línea de apoyo bajo el título."
			>
				<Input
					id={`${bloque.id}-sub`}
					className="bg-card h-9 w-full"
					maxLength={400}
					value={bloque.subtitulo ?? ""}
					onChange={(e) => onChange({ ...bloque, subtitulo: e.target.value })}
				/>
			</Field>
			<Field label="Tamaño" span={6}>
				<Opciones
					id={`${bloque.id}-nivel`}
					etiqueta="Tamaño"
					valor={bloque.nivel ?? "h2"}
					opciones={[
						["h2", "Título de sección"],
						["h3", "Subtítulo"],
					]}
					onChange={(nivel) => onChange({ ...bloque, nivel })}
				/>
			</Field>
			<Field label="Posición" span={6}>
				<Opciones
					id={`${bloque.id}-alin`}
					etiqueta="Posición"
					valor={bloque.alineacion ?? "izquierda"}
					opciones={[
						["izquierda", "Izquierda"],
						["centro", "Centro"],
					]}
					onChange={(alineacion) => onChange({ ...bloque, alineacion })}
				/>
			</Field>
		</FormGrid>
	)
}

/** Despacha al editor de cada tipo. */
/* ── Selector de ícono (lista cerrada del paquete, con el mismo dibujo que el sitio) ───────── */

export function SelectIcono({
	id,
	valor,
	onChange,
}: {
	id: string
	valor: NombreIcono | undefined
	onChange: (v: NombreIcono | undefined) => void
}) {
	return (
		<Select
			value={valor ?? "ninguno"}
			onValueChange={(v) => onChange(v === "ninguno" ? undefined : (v as NombreIcono))}
		>
			<SelectTrigger id={id} className="bg-card h-9 w-full">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				<SelectItem value="ninguno">Sin ícono</SelectItem>
				{NOMBRES_ICONO.map((n) => (
					<SelectItem key={n} value={n}>
						<span className="flex items-center gap-2">
							<IconoNombrado nombre={n} className="size-4" />
							{ETIQUETAS_ICONO[n]}
						</span>
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}

/* ── Cifras ───────────────────────────────────────────────────────────────────────────────── */

export function EditorCifras({ bloque, onChange }: Props<"cifras">) {
	const elementos = bloque.elementos ?? []
	const cambiar = (lista: typeof elementos) => onChange({ ...bloque, elementos: lista })
	const editar = (id: string, cambio: Partial<(typeof elementos)[number]>) =>
		cambiar(elementos.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field
					label="Subtítulo"
					span={6}
					htmlFor={`${bloque.id}-subtitulo`}
					hint="Frase de apoyo bajo el título (opcional)."
				>
					<Input
						id={`${bloque.id}-subtitulo`}
						className="bg-card h-9 w-full"
						maxLength={400}
						value={bloque.subtitulo ?? ""}
						onChange={(e) => onChange({ ...bloque, subtitulo: e.target.value })}
					/>
				</Field>
			</FormGrid>
			{elementos.map((c, i) => (
				<ElementoLista
					key={c.id}
					titulo={c.valor ? `${c.valor} · ${c.etiqueta ?? ""}` : "Cifra"}
					nombre="cifra"
					indice={i}
					total={elementos.length}
					onMover={(d, h) => cambiar(mover(elementos, d, h))}
					onQuitar={() => cambiar(elementos.filter((x) => x.id !== c.id))}
				>
					<FormGrid>
						<Field
							label="Cifra"
							span={3}
							required
							htmlFor={`${c.id}-valor`}
							hint='"22", "1792", "+150 mil".'
						>
							<Input
								id={`${c.id}-valor`}
								className="bg-card h-9 w-full"
								maxLength={20}
								value={c.valor ?? ""}
								onChange={(e) => editar(c.id, { valor: e.target.value })}
							/>
						</Field>
						<Field label="Qué cuenta" span={6} required htmlFor={`${c.id}-etiqueta`}>
							<Input
								id={`${c.id}-etiqueta`}
								className="bg-card h-9 w-full"
								maxLength={120}
								value={c.etiqueta ?? ""}
								onChange={(e) => editar(c.id, { etiqueta: e.target.value })}
							/>
						</Field>
						<Field label="Nota" span={12} htmlFor={`${c.id}-desc`} hint="Opcional, una línea.">
							<Input
								id={`${c.id}-desc`}
								className="bg-card h-9 w-full"
								maxLength={200}
								value={c.descripcion ?? ""}
								onChange={(e) => editar(c.id, { descripcion: e.target.value })}
							/>
						</Field>
					</FormGrid>
				</ElementoLista>
			))}
			{elementos.length < 8 && (
				<BotonAgregar
					texto="Agregar cifra"
					onClick={() => cambiar([...elementos, { id: nuevoId(), valor: "", etiqueta: "" }])}
				/>
			)}
		</div>
	)
}

/* ── Destacado ────────────────────────────────────────────────────────────────────────────── */

export function EditorDestacado({ bloque, onChange }: Props<"destacado">) {
	const boton = bloque.boton
	return (
		<FormGrid>
			<Field label="Tono" span={6}>
				<Opciones
					id={`${bloque.id}-var`}
					etiqueta="Tono"
					valor={bloque.variante ?? "suave"}
					opciones={[
						["marca", "Institucional"],
						["suave", "Informativo"],
						["aviso", "Aviso"],
					]}
					onChange={(variante) => onChange({ ...bloque, variante })}
				/>
			</Field>
			<Field label="Ícono" span={6} htmlFor={`${bloque.id}-icono`}>
				<SelectIcono
					id={`${bloque.id}-icono`}
					valor={bloque.icono}
					onChange={(icono) => onChange({ ...bloque, icono })}
				/>
			</Field>
			<Field label="Título" span={12} required htmlFor={`${bloque.id}-titulo`}>
				<Input
					id={`${bloque.id}-titulo`}
					className="bg-card h-9 w-full"
					maxLength={200}
					value={bloque.titulo ?? ""}
					onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
				/>
			</Field>
			<Field label="Texto" span={12} htmlFor={`${bloque.id}-texto`}>
				<Textarea
					id={`${bloque.id}-texto`}
					rows={3}
					className="bg-card w-full"
					maxLength={600}
					value={bloque.texto ?? ""}
					onChange={(e) => onChange({ ...bloque, texto: e.target.value })}
				/>
			</Field>
			<Field
				label="Nota"
				span={12}
				htmlFor={`${bloque.id}-nota`}
				hint="Línea pequeña bajo el botón (opcional)."
			>
				<Input
					id={`${bloque.id}-nota`}
					className="bg-card h-9 w-full"
					maxLength={200}
					value={bloque.nota ?? ""}
					onChange={(e) => onChange({ ...bloque, nota: e.target.value })}
				/>
			</Field>
			<Field label="Botón" span={12}>
				<div className="flex h-9 items-center gap-2">
					<Checkbox
						id={`${bloque.id}-con-boton`}
						checked={Boolean(boton)}
						onCheckedChange={(v) =>
							onChange({
								...bloque,
								boton:
									v === true
										? { texto: "", enlace: { tipo: "pagina" } as unknown as Enlace }
										: undefined,
							})
						}
					/>
					<Label htmlFor={`${bloque.id}-con-boton`} className="text-sm font-normal">
						Agregar un botón
					</Label>
				</div>
			</Field>
			{boton && (
				<>
					<Field
						label="Texto del botón"
						span={6}
						required
						htmlFor={`${bloque.id}-boton-texto`}
						hint='Con verbo: "Enviar solicitud".'
					>
						<Input
							id={`${bloque.id}-boton-texto`}
							className="bg-card h-9 w-full"
							maxLength={60}
							value={boton.texto ?? ""}
							onChange={(e) => onChange({ ...bloque, boton: { ...boton, texto: e.target.value } })}
						/>
					</Field>
					<Field label="Lleva a" span={12} required>
						<EnlaceEditor
							id={`${bloque.id}-boton-enlace`}
							valor={boton.enlace as Partial<Enlace>}
							onChange={(enlace) =>
								onChange({ ...bloque, boton: { ...boton, enlace: enlace as Enlace } })
							}
						/>
					</Field>
				</>
			)}
		</FormGrid>
	)
}

/* ── Línea del tiempo ─────────────────────────────────────────────────────────────────────── */

/* ── Publicaciones (RedVida) ──────────────────────────────────────────────────────────────── */

/**
 * Lista de publicaciones del equipo (pestaña «Publicaciones»): todas, o solo las de una persona
 * (para su perfil). Las publicaciones se capturan allá; este bloque solo elige cuáles mostrar.
 */
export function EditorPublicaciones({ bloque, onChange }: Props<"publicaciones">) {
	const ctx = useEditorContexto()
	const perfiles = ctx.paginasSitio
		.filter((p) => p.plantilla !== "noticia" && p.ruta.startsWith("quienes-somos/"))
		.sort((a, b) => a.tituloMenu.localeCompare(b.tituloMenu, "es"))
	const opciones = [
		{ value: "todas", label: "Todas las publicaciones" },
		...(perfiles.length ? perfiles : ctx.paginasSitio.filter((p) => p.plantilla !== "noticia")).map(
			(p) => ({
				value: String(p.id),
				label: `Solo las de ${p.tituloMenu} — /${p.ruta}`,
			}),
		),
	]
	return (
		<FormGrid>
			<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
				<Input
					id={`${bloque.id}-titulo`}
					className="bg-card h-9 w-full"
					maxLength={200}
					value={bloque.titulo ?? ""}
					onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
				/>
			</Field>
			<Field label="Cuántas" span={3} htmlFor={`${bloque.id}-cantidad`} hint="Las más recientes.">
				<Input
					id={`${bloque.id}-cantidad`}
					type="number"
					min={1}
					max={200}
					className="bg-card h-9 w-full"
					value={bloque.cantidad ?? 50}
					onChange={(e) =>
						onChange({
							...bloque,
							cantidad: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
						})
					}
				/>
			</Field>
			<Field label="Agrupar" span={3}>
				<Opciones
					id={`${bloque.id}-agrupar`}
					etiqueta="Agrupar"
					valor={bloque.agrupar ?? "anio"}
					opciones={[
						["anio", "Por año"],
						["ninguno", "Sin agrupar"],
					]}
					onChange={(agrupar) => onChange({ ...bloque, agrupar })}
				/>
			</Field>
			<Field
				label="Cuáles"
				span={8}
				hint="En el perfil de una persona, elija «Solo las de …» para mostrar únicamente las suyas."
			>
				<Combobox
					options={opciones}
					value={bloque.autor?.paginaId ? String(bloque.autor.paginaId) : "todas"}
					onValueChange={(v: string) =>
						onChange({ ...bloque, autor: v && v !== "todas" ? { paginaId: Number(v) } : undefined })
					}
					placeholder="Todas las publicaciones"
					searchPlaceholder="Buscar persona…"
					emptyText="Ninguna coincide"
				/>
			</Field>
			<Field label="Resumen" span={4}>
				<div className="flex h-9 items-center gap-2">
					<Checkbox
						id={`${bloque.id}-resumen`}
						checked={bloque.mostrarResumen ?? false}
						onCheckedChange={(v) => onChange({ ...bloque, mostrarResumen: v === true })}
					/>
					<Label htmlFor={`${bloque.id}-resumen`} className="text-sm font-normal">
						Mostrar el resumen de cada una
					</Label>
				</div>
			</Field>
		</FormGrid>
	)
}

/* ── Noticias (RedVida) ───────────────────────────────────────────────────────────────────── */

/**
 * Lista automática de noticias: se elige la página de la que salen (la que tiene las noticias
 * como subpáginas), cuántas y cómo se ven. Las noticias en sí se escriben como páginas con
 * plantilla «Noticia»; este bloque no las guarda, solo las muestra.
 */
export function EditorNoticias({ bloque, onChange }: Props<"noticias">) {
	const ctx = useEditorContexto()
	// Se ofrecen primero las páginas que ya tienen noticias debajo.
	const conNoticias = new Set(
		ctx.paginasSitio
			.filter((p) => p.plantilla === "noticia" && p.padreId)
			.map((p) => p.padreId as number),
	)
	const opciones = [...ctx.paginasSitio]
		.filter((p) => p.plantilla !== "noticia")
		.sort((a, b) => Number(conNoticias.has(b.id)) - Number(conNoticias.has(a.id)))
		.map((p) => ({
			value: String(p.id),
			label: `${p.tituloMenu} — /${p.ruta}${conNoticias.has(p.id) ? " (tiene noticias)" : ""}`,
		}))
	return (
		<FormGrid>
			<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
				<Input
					id={`${bloque.id}-titulo`}
					className="bg-card h-9 w-full"
					maxLength={200}
					value={bloque.titulo ?? ""}
					onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
				/>
			</Field>
			<Field label="Cuántas" span={3} htmlFor={`${bloque.id}-cantidad`} hint="Las más recientes.">
				<Input
					id={`${bloque.id}-cantidad`}
					type="number"
					min={1}
					max={24}
					className="bg-card h-9 w-full"
					value={bloque.cantidad ?? 6}
					onChange={(e) =>
						onChange({
							...bloque,
							cantidad: Math.max(1, Math.min(24, Number(e.target.value) || 1)),
						})
					}
				/>
			</Field>
			<Field label="Presentación" span={3}>
				<Opciones
					id={`${bloque.id}-pres`}
					etiqueta="Presentación"
					valor={bloque.presentacion ?? "tarjetas"}
					opciones={[
						["tarjetas", "Tarjetas con foto"],
						["lista", "Lista"],
					]}
					onChange={(presentacion) => onChange({ ...bloque, presentacion })}
				/>
			</Field>
			<Field
				label="Noticias de"
				span={8}
				required
				hint="La página que tiene las noticias como subpáginas (por ejemplo «Noticias»)."
			>
				<Combobox
					options={opciones}
					value={bloque.origen?.paginaId ? String(bloque.origen.paginaId) : ""}
					onValueChange={(v: string) => onChange({ ...bloque, origen: { paginaId: Number(v) } })}
					placeholder="Elija la página de noticias"
					searchPlaceholder="Buscar página…"
					emptyText="Ninguna página coincide"
				/>
			</Field>
			<Field label="Enlace" span={4}>
				<div className="flex h-9 items-center gap-2">
					<Checkbox
						id={`${bloque.id}-todas`}
						checked={bloque.verTodas ?? false}
						onCheckedChange={(v) => onChange({ ...bloque, verTodas: v === true })}
					/>
					<Label htmlFor={`${bloque.id}-todas`} className="text-sm font-normal">
						Mostrar «Ver todas las noticias»
					</Label>
				</div>
			</Field>
		</FormGrid>
	)
}

export function EditorCronologia({ bloque, onChange }: Props<"cronologia">) {
	const elementos = bloque.elementos ?? []
	const cambiar = (lista: typeof elementos) => onChange({ ...bloque, elementos: lista })
	const editar = (id: string, cambio: Partial<(typeof elementos)[number]>) =>
		cambiar(elementos.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
	return (
		<div className="space-y-4">
			<FormGrid>
				<Field label="Título del bloque" span={6} htmlFor={`${bloque.id}-titulo`}>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field
					label="Subtítulo"
					span={6}
					htmlFor={`${bloque.id}-subtitulo`}
					hint="Frase de apoyo bajo el título (opcional)."
				>
					<Input
						id={`${bloque.id}-subtitulo`}
						className="bg-card h-9 w-full"
						maxLength={400}
						value={bloque.subtitulo ?? ""}
						onChange={(e) => onChange({ ...bloque, subtitulo: e.target.value })}
					/>
				</Field>
			</FormGrid>
			{elementos.map((e, i) => (
				<ElementoLista
					key={e.id}
					titulo={e.fecha ? `${e.fecha} · ${e.titulo ?? ""}` : "Momento"}
					nombre="momento"
					indice={i}
					total={elementos.length}
					onMover={(d, h) => cambiar(mover(elementos, d, h))}
					onQuitar={() => cambiar(elementos.filter((x) => x.id !== e.id))}
				>
					<FormGrid>
						<Field
							label="Fecha"
							span={3}
							required
							htmlFor={`${e.id}-fecha`}
							hint='"1792", "Marzo de 1945".'
						>
							<Input
								id={`${e.id}-fecha`}
								className="bg-card h-9 w-full"
								maxLength={40}
								value={e.fecha ?? ""}
								onChange={(ev) => editar(e.id, { fecha: ev.target.value })}
							/>
						</Field>
						<Field label="Título" span={6} required htmlFor={`${e.id}-titulo`}>
							<Input
								id={`${e.id}-titulo`}
								className="bg-card h-9 w-full"
								maxLength={150}
								value={e.titulo ?? ""}
								onChange={(ev) => editar(e.id, { titulo: ev.target.value })}
							/>
						</Field>
						<Field label="Texto" span={12} htmlFor={`${e.id}-texto`}>
							<Textarea
								id={`${e.id}-texto`}
								rows={2}
								className="bg-card w-full"
								maxLength={600}
								value={e.texto ?? ""}
								onChange={(ev) => editar(e.id, { texto: ev.target.value })}
							/>
						</Field>
						<Field label="Imagen (opcional)" span={12}>
							<CampoImagen
								opcional
								archivoId={e.imagen?.archivoId}
								onChange={(id) => editar(e.id, { imagen: id ? { archivoId: id } : undefined })}
							/>
						</Field>
					</FormGrid>
				</ElementoLista>
			))}
			<BotonAgregar
				texto="Agregar momento"
				onClick={() => cambiar([...elementos, { id: nuevoId(), fecha: "", titulo: "" }])}
			/>
		</div>
	)
}

/* ── Sección con columnas ─────────────────────────────────────────────────────────────────── */

type Columna = NonNullable<B<"seccion">["columnas"]>[number]

const NOMBRE_ANCHO: Record<number, string> = {
	3: "angosta",
	4: "un tercio",
	6: "mitad",
	8: "dos tercios",
	9: "ancha",
	12: "completa",
}

/** "3 columnas · angosta, mitad, angosta" */
function etiquetaDistribucion(anchos: readonly number[]): string {
	if (anchos.length === 1) return "1 columna (ancho completo)"
	const iguales = anchos.every((a) => a === anchos[0])
	return `${anchos.length} columnas · ${iguales ? "iguales" : anchos.map((a) => NOMBRE_ANCHO[a] ?? `${a}/12`).join(", ")}`
}

const OPCIONES_DISTRIBUCION = ([1, 2, 3, 4] as const).flatMap((n) =>
	DISTRIBUCIONES[n].map((d) => ({ valor: d.join("-"), anchos: d })),
)

/**
 * Ajustes de la sección: cómo se reparten las columnas, el fondo y, por columna, su alineación,
 * su apariencia y su lugar en celular. Los BLOQUES de cada columna se manejan en el lienzo
 * (Lienzo.tsx), donde las columnas se ven lado a lado y se arrastra entre ellas; aquí los ajustes
 * de cada columna van debajo de ella, con su mismo ancho.
 */
export function EditorSeccion({ bloque, onChange }: Props<"seccion">) {
	const columnas = bloque.columnas ?? []
	const actual = columnas.map((c) => c.ancho ?? 0).join("-")
	const conocida = OPCIONES_DISTRIBUCION.some((o) => o.valor === actual)
	const cambiarColumnas = (lista: Columna[]) => onChange({ ...bloque, columnas: lista })
	const editarColumna = (id: string, cambio: Partial<Columna>) =>
		cambiarColumnas(columnas.map((c) => (c.id === id ? { ...c, ...cambio } : c)))

	function distribuir(valor: string) {
		const anchos = valor.split("-").map(Number)
		let lista: Columna[] = columnas
			.slice(0, anchos.length)
			.map((c, i) => ({ ...c, ancho: anchos[i] }))
		while (lista.length < anchos.length) lista.push(crearColumna(anchos[lista.length] ?? 12))
		const sobrantes = columnas.slice(anchos.length).flatMap((c) => c.bloques ?? [])
		if (sobrantes.length > 0) {
			// Nada se pierde al quitar columnas: sus bloques pasan al final de la última que queda.
			const ultima = lista[lista.length - 1]
			if (ultima)
				lista[lista.length - 1] = { ...ultima, bloques: [...(ultima.bloques ?? []), ...sobrantes] }
			toast(
				`${sobrantes.length} bloque(s) de las columnas quitadas pasaron a la columna ${lista.length}.`,
			)
		}
		// Un lugar en celular mayor al número de columnas ya no aplica.
		lista = lista.map((c) =>
			(c.ordenMovil ?? 0) > lista.length ? { ...c, ordenMovil: undefined } : c,
		)
		cambiarColumnas(lista)
	}

	return (
		<div className="space-y-4">
			<FormGrid>
				<Field
					label="Título de la sección"
					span={6}
					htmlFor={`${bloque.id}-titulo`}
					hint="Opcional. Va arriba de las columnas."
				>
					<Input
						id={`${bloque.id}-titulo`}
						className="bg-card h-9 w-full"
						maxLength={200}
						value={bloque.titulo ?? ""}
						onChange={(e) => onChange({ ...bloque, titulo: e.target.value })}
					/>
				</Field>
				<Field
					label="Distribución"
					span={6}
					htmlFor={`${bloque.id}-dist`}
					hint="En celular las columnas se apilan."
				>
					<Select value={conocida ? actual : ""} onValueChange={distribuir}>
						<SelectTrigger id={`${bloque.id}-dist`} className="bg-card h-9 w-full">
							<SelectValue className="truncate" placeholder="Personalizada" />
						</SelectTrigger>
						<SelectContent>
							{OPCIONES_DISTRIBUCION.map((o) => (
								<SelectItem key={o.valor} value={o.valor}>
									{etiquetaDistribucion(o.anchos)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</Field>
				<Field
					label="Fondo"
					span={6}
					htmlFor={`${bloque.id}-fondo`}
					hint="Colores del tema del sitio."
				>
					<Select
						value={bloque.fondo ?? "ninguno"}
						onValueChange={(v) =>
							onChange({ ...bloque, fondo: v as NonNullable<B<"seccion">["fondo"]> })
						}
					>
						<SelectTrigger id={`${bloque.id}-fondo`} className="bg-card h-9 w-full">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="ninguno">Sin fondo</SelectItem>
							<SelectItem value="suave">Gris suave</SelectItem>
							<SelectItem value="acento">Azul suave</SelectItem>
							<SelectItem value="primario">Azul institucional (texto blanco)</SelectItem>
						</SelectContent>
					</Select>
				</Field>
				<Field label="Espacio entre columnas" span={6}>
					<Opciones
						id={`${bloque.id}-esp`}
						etiqueta="Espacio entre columnas"
						valor={bloque.espaciado ?? "normal"}
						opciones={[
							["compacto", "Compacto"],
							["normal", "Normal"],
							["amplio", "Amplio"],
						]}
						onChange={(espaciado) => onChange({ ...bloque, espaciado })}
					/>
				</Field>
			</FormGrid>

			{/* Ajustes de cada columna, con el mismo ancho que tiene en la rejilla de 12. */}
			<div className="grid gap-3 md:grid-cols-12">
				{columnas.map((c, i) => (
					<div
						key={c.id}
						className="min-w-0 space-y-3 rounded-md border p-3 md:[grid-column:span_var(--span)/span_var(--span)]"
						style={{ "--span": c.ancho ?? 12 } as CSSProperties}
					>
						<div className="flex items-center justify-between gap-2">
							<p className="min-w-0 truncate text-sm font-medium">
								Columna {i + 1}{" "}
								<span className="text-muted-foreground font-normal">· {c.ancho} de 12</span>
							</p>
							{columnas.length > 1 && (
								<div className="flex shrink-0 items-center">
									<BotonIcono
										texto="Mover la columna a la izquierda"
										disabled={i === 0}
										onClick={() => cambiarColumnas(mover(columnas, i, i - 1))}
									>
										<ArrowLeft className="size-4" />
									</BotonIcono>
									<BotonIcono
										texto="Mover la columna a la derecha"
										disabled={i === columnas.length - 1}
										onClick={() => cambiarColumnas(mover(columnas, i, i + 1))}
									>
										<ArrowRight className="size-4" />
									</BotonIcono>
								</div>
							)}
						</div>
						<Field label="Alineación vertical" span={12}>
							<Opciones
								id={`${c.id}-alin`}
								etiqueta="Alineación vertical"
								valor={c.alineacion ?? "arriba"}
								opciones={[
									["arriba", "Arriba"],
									["centro", "Centro"],
									["abajo", "Abajo"],
								]}
								onChange={(alineacion) => editarColumna(c.id, { alineacion })}
							/>
						</Field>
						<Field label="Apariencia" span={12}>
							<div className="flex min-h-9 items-center gap-2">
								<Checkbox
									id={`${c.id}-tarjeta`}
									checked={c.estilo === "tarjeta"}
									onCheckedChange={(v) =>
										editarColumna(c.id, { estilo: v === true ? "tarjeta" : "simple" })
									}
								/>
								<Label htmlFor={`${c.id}-tarjeta`} className="text-sm font-normal">
									Como tarjeta (panel de vidrio)
								</Label>
							</div>
						</Field>
						{columnas.length > 1 && (
							<Field
								label="Lugar en celular"
								span={12}
								htmlFor={`${c.id}-orden`}
								hint="Al apilarse en pantallas chicas."
							>
								<Select
									value={c.ordenMovil ? String(c.ordenMovil) : "natural"}
									onValueChange={(v) =>
										editarColumna(c.id, { ordenMovil: v === "natural" ? undefined : Number(v) })
									}
								>
									<SelectTrigger id={`${c.id}-orden`} className="bg-card h-9 w-full">
										<SelectValue className="truncate" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="natural">El mismo que en escritorio ({i + 1}.º)</SelectItem>
										{columnas.map((_, k) => (
											<SelectItem key={k} value={String(k + 1)}>
												{k === 0 ? "Primero" : `${k + 1}.º lugar`}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
						)}
					</div>
				))}
			</div>
		</div>
	)
}

export function EditorDeBloque({
	bloque,
	onChange,
}: {
	bloque: BloqueEntrada
	onChange: (b: BloqueEntrada) => void
}) {
	switch (bloque.tipo) {
		case "hero":
			return <EditorHero bloque={bloque} onChange={onChange} />
		case "texto":
			return <EditorTexto bloque={bloque} onChange={onChange} />
		case "acordeon":
			return <EditorAcordeon bloque={bloque} onChange={onChange} />
		case "personas":
			return <EditorPersonas bloque={bloque} onChange={onChange} />
		case "documentos":
			return <EditorDocumentos bloque={bloque} onChange={onChange} />
		case "galeria":
			return <EditorGaleria bloque={bloque} onChange={onChange} />
		case "tarjetas":
			return <EditorTarjetas bloque={bloque} onChange={onChange} />
		case "boton":
			return <EditorBoton bloque={bloque} onChange={onChange} />
		case "imagen":
			return <EditorImagen bloque={bloque} onChange={onChange} />
		case "pdf":
			return <EditorPdf bloque={bloque} onChange={onChange} />
		case "titulo":
			return <EditorTitulo bloque={bloque} onChange={onChange} />
		case "separador":
			return (
				<p className="text-muted-foreground text-sm">
					Una línea divisoria entre el bloque anterior y el siguiente. No tiene opciones.
				</p>
			)
		case "cifras":
			return <EditorCifras bloque={bloque} onChange={onChange} />
		case "destacado":
			return <EditorDestacado bloque={bloque} onChange={onChange} />
		case "cronologia":
			return <EditorCronologia bloque={bloque} onChange={onChange} />
		case "noticias":
			return <EditorNoticias bloque={bloque} onChange={onChange} />
		case "publicaciones":
			return <EditorPublicaciones bloque={bloque} onChange={onChange} />
		case "seccion":
			return <EditorSeccion bloque={bloque} onChange={onChange} />
	}
}
