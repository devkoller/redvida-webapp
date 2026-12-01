import { useState } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import TextAlign from "@tiptap/extension-text-align"
import {
	Button,
	Combobox,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
	Label,
	RadioGroup,
	RadioGroupItem,
	Separator,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
	cn,
} from "@/features/sitio/admin/compat/ui"
import {
	MAX_PIE_IMAGEN_TEXTO,
	esCorreo,
	esRutaInterna,
	esUrlExterna,
	interpretarHref,
	type DocumentoRico,
} from "@redvida/bloques"
import {
	AlignCenter,
	AlignJustify,
	AlignLeft,
	AlignRight,
	Bold,
	Heading2,
	Heading3,
	Heading4,
	ImagePlus,
	Italic,
	Link2,
	Link2Off,
	List,
	ListOrdered,
	Minus,
	Pilcrow,
	Quote,
	Redo2,
	Strikethrough,
	Underline,
	Undo2,
	type LucideIcon,
} from "lucide-react"
import { BibliotecaDialog } from "../BibliotecaDialog"
import { useEditorContexto } from "./contexto"
import { ImagenArchivo, type AtributosImagen } from "./ImagenEnTexto"
import { SelectorRuta, nombrePantalla } from "./SelectorRuta"

/**
 * Texto enriquecido con tiptap v3, configurado EXACTAMENTE con la lista blanca de
 * @redvida/bloques (richtext.ts): subtítulos 2–4 (el 1 es el título de la página),
 * listas, cita, línea, negritas/cursivas/subrayado/tachado, alineación, enlaces e imágenes de
 * la biblioteca del sitio (ImagenEnTexto.tsx). Sin código ni tablas, y sin imágenes por URL:
 * lo que se pegue de Word o del Google Site con esos elementos se descarta al pegar, en lugar
 * de fallar al guardar.
 *
 * Se guarda el JSON (`getJSON()`), nunca HTML.
 */
export function RichTextEditor({
	id,
	valor,
	onChange,
	etiqueta,
	minimo = "min-h-40",
}: {
	id: string
	valor: DocumentoRico
	onChange: (doc: DocumentoRico) => void
	etiqueta: string
	minimo?: "min-h-24" | "min-h-40" | "min-h-80"
}) {
	const editor = useEditor({
		extensions: [
			StarterKit.configure({
				heading: { levels: [2, 3, 4] },
				code: false,
				codeBlock: false,
				link: {
					openOnClick: false,
					autolink: true,
					defaultProtocol: "https",
					protocols: ["pagina", "archivo"],
					// La misma regla que el servidor: lo que no pase aquí tampoco pasaría al guardar.
					isAllowedUri: (url: string) => interpretarHref(url) !== null,
					HTMLAttributes: { rel: null, target: null },
				},
			}),
			TextAlign.configure({
				types: ["heading", "paragraph"],
				alignments: ["left", "center", "right", "justify"],
			}),
			ImagenArchivo,
		],
		content: valor,
		immediatelyRender: false,
		editorProps: {
			attributes: {
				id,
				role: "textbox",
				"aria-multiline": "true",
				"aria-label": etiqueta,
				class: cn("mcb-rt max-w-none px-3 py-2 text-sm focus:outline-none", minimo),
			},
		},
		onUpdate: ({ editor: e }) => onChange(e.getJSON() as DocumentoRico),
	})

	return (
		<div className="bg-card focus-within:ring-ring/50 rounded-md border focus-within:ring-[3px]">
			{editor && <BarraHerramientas editor={editor} />}
			<EditorContent editor={editor} />
		</div>
	)
}

function BotonHerramienta({
	icono: Icono,
	texto,
	activo,
	onClick,
	disabled,
}: {
	icono: LucideIcon
	texto: string
	activo?: boolean
	onClick: () => void
	disabled?: boolean
}) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Button
					type="button"
					variant={activo ? "secondary" : "ghost"}
					size="icon"
					className="size-8"
					aria-label={texto}
					aria-pressed={activo}
					disabled={disabled}
					onMouseDown={(e) => e.preventDefault()}
					onClick={onClick}
				>
					<Icono className="size-4" />
				</Button>
			</TooltipTrigger>
			<TooltipContent>{texto}</TooltipContent>
		</Tooltip>
	)
}

function BarraHerramientas({ editor }: { editor: Editor }) {
	const ctx = useEditorContexto()
	const [enlaceAbierto, setEnlaceAbierto] = useState(false)
	const [bibliotecaAbierta, setBibliotecaAbierta] = useState(false)
	const estado = useEditorState({
		editor,
		selector: ({ editor: e }) => ({
			parrafo: e.isActive("paragraph"),
			h2: e.isActive("heading", { level: 2 }),
			h3: e.isActive("heading", { level: 3 }),
			h4: e.isActive("heading", { level: 4 }),
			negrita: e.isActive("bold"),
			cursiva: e.isActive("italic"),
			subrayado: e.isActive("underline"),
			tachado: e.isActive("strike"),
			vinetas: e.isActive("bulletList"),
			numerada: e.isActive("orderedList"),
			cita: e.isActive("blockquote"),
			enlace: e.isActive("link"),
			centro: e.isActive({ textAlign: "center" }),
			derecha: e.isActive({ textAlign: "right" }),
			justificado: e.isActive({ textAlign: "justify" }),
			deshacer: e.can().undo(),
			rehacer: e.can().redo(),
			imagen: e.isActive("image") ? (e.getAttributes("image") as AtributosImagen) : null,
		}),
	})
	const c = () => editor.chain().focus()

	return (
		<div
			className="flex flex-wrap items-center gap-1 border-b p-1"
			role="toolbar"
			aria-label="Formato del texto"
		>
			<BotonHerramienta
				icono={Pilcrow}
				texto="Párrafo"
				activo={estado.parrafo}
				onClick={() => c().setParagraph().run()}
			/>
			<BotonHerramienta
				icono={Heading2}
				texto="Subtítulo"
				activo={estado.h2}
				onClick={() => c().toggleHeading({ level: 2 }).run()}
			/>
			<BotonHerramienta
				icono={Heading3}
				texto="Subtítulo menor"
				activo={estado.h3}
				onClick={() => c().toggleHeading({ level: 3 }).run()}
			/>
			<BotonHerramienta
				icono={Heading4}
				texto="Subtítulo pequeño"
				activo={estado.h4}
				onClick={() => c().toggleHeading({ level: 4 }).run()}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={Bold}
				texto="Negritas"
				activo={estado.negrita}
				onClick={() => c().toggleBold().run()}
			/>
			<BotonHerramienta
				icono={Italic}
				texto="Cursivas"
				activo={estado.cursiva}
				onClick={() => c().toggleItalic().run()}
			/>
			<BotonHerramienta
				icono={Underline}
				texto="Subrayado"
				activo={estado.subrayado}
				onClick={() => c().toggleUnderline().run()}
			/>
			<BotonHerramienta
				icono={Strikethrough}
				texto="Tachado"
				activo={estado.tachado}
				onClick={() => c().toggleStrike().run()}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={List}
				texto="Lista con viñetas"
				activo={estado.vinetas}
				onClick={() => c().toggleBulletList().run()}
			/>
			<BotonHerramienta
				icono={ListOrdered}
				texto="Lista numerada"
				activo={estado.numerada}
				onClick={() => c().toggleOrderedList().run()}
			/>
			<BotonHerramienta
				icono={Quote}
				texto="Cita"
				activo={estado.cita}
				onClick={() => c().toggleBlockquote().run()}
			/>
			<BotonHerramienta
				icono={Minus}
				texto="Línea divisoria"
				onClick={() => c().setHorizontalRule().run()}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={AlignLeft}
				texto="Alinear a la izquierda"
				activo={!estado.centro && !estado.derecha && !estado.justificado}
				onClick={() => c().unsetTextAlign().run()}
			/>
			<BotonHerramienta
				icono={AlignCenter}
				texto="Centrar"
				activo={estado.centro}
				onClick={() => c().setTextAlign("center").run()}
			/>
			<BotonHerramienta
				icono={AlignRight}
				texto="Alinear a la derecha"
				activo={estado.derecha}
				onClick={() => c().setTextAlign("right").run()}
			/>
			<BotonHerramienta
				icono={AlignJustify}
				texto="Justificar"
				activo={estado.justificado}
				onClick={() => c().setTextAlign("justify").run()}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={Link2}
				texto="Enlace"
				activo={estado.enlace}
				onClick={() => setEnlaceAbierto(true)}
			/>
			<BotonHerramienta
				icono={Link2Off}
				texto="Quitar enlace"
				disabled={!estado.enlace}
				onClick={() => c().extendMarkRange("link").unsetLink().run()}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={ImagePlus}
				texto="Insertar imagen"
				onClick={() => setBibliotecaAbierta(true)}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={Undo2}
				texto="Deshacer"
				disabled={!estado.deshacer}
				onClick={() => c().undo().run()}
			/>
			<BotonHerramienta
				icono={Redo2}
				texto="Rehacer"
				disabled={!estado.rehacer}
				onClick={() => c().redo().run()}
			/>
			{estado.imagen && <OpcionesImagen editor={editor} atributos={estado.imagen} />}
			<DialogoEnlace editor={editor} open={enlaceAbierto} onOpenChange={setEnlaceAbierto} />
			<BibliotecaDialog
				sitioId={ctx.sitioId}
				firma={ctx.firma}
				open={bibliotecaAbierta}
				onOpenChange={setBibliotecaAbierta}
				soloImagenes
				titulo="Insertar imagen en el texto"
				onElegir={([a]) => {
					if (!a) return
					ctx.registrarArchivos([a])
					c()
						.insertContent({
							type: "image",
							attrs: { archivoId: a.id, ancho: "completo", alineacion: "centro", pie: null },
						})
						.run()
				}}
			/>
		</div>
	)
}

/**
 * Opciones de la imagen seleccionada: un renglón más de la barra (no dentro de la imagen, para
 * que escribir el pie no pelee con la selección del editor). Con ancho menor a completo y
 * alineada a un lado, el texto la rodea en el sitio.
 */
function OpcionesImagen({ editor, atributos }: { editor: Editor; atributos: AtributosImagen }) {
	const [pieAbierto, setPieAbierto] = useState(false)
	const cambiar = (cambio: Partial<AtributosImagen>) =>
		editor.chain().focus().updateAttributes("image", cambio).run()
	const anchos: Array<[AtributosImagen["ancho"], string]> = [
		["completo", "Completa"],
		["medio", "Mitad"],
		["tercio", "Un tercio"],
	]
	return (
		<div
			className="flex w-full flex-wrap items-center gap-1 border-t pt-1"
			role="group"
			aria-label="Opciones de la imagen"
		>
			<span className="text-muted-foreground px-2 text-xs">Imagen:</span>
			{anchos.map(([valor, texto]) => (
				<Button
					key={valor}
					type="button"
					size="sm"
					variant={atributos.ancho === valor ? "secondary" : "ghost"}
					aria-pressed={atributos.ancho === valor}
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => cambiar({ ancho: valor })}
				>
					{texto}
				</Button>
			))}
			<Separator orientation="vertical" className="mx-1 h-6" />
			<BotonHerramienta
				icono={AlignLeft}
				texto="Imagen a la izquierda (el texto la rodea)"
				activo={atributos.alineacion === "izquierda"}
				onClick={() => cambiar({ alineacion: "izquierda" })}
			/>
			<BotonHerramienta
				icono={AlignCenter}
				texto="Imagen centrada"
				activo={atributos.alineacion === "centro"}
				onClick={() => cambiar({ alineacion: "centro" })}
			/>
			<BotonHerramienta
				icono={AlignRight}
				texto="Imagen a la derecha (el texto la rodea)"
				activo={atributos.alineacion === "derecha"}
				onClick={() => cambiar({ alineacion: "derecha" })}
			/>
			<Separator orientation="vertical" className="mx-1 h-6" />
			<Button
				type="button"
				size="sm"
				variant="ghost"
				onMouseDown={(e) => e.preventDefault()}
				onClick={() => setPieAbierto(true)}
			>
				{atributos.pie ? "Editar pie" : "Agregar pie"}
			</Button>
			<Button
				type="button"
				size="sm"
				variant="ghost"
				className="text-destructive"
				onMouseDown={(e) => e.preventDefault()}
				onClick={() => editor.chain().focus().deleteSelection().run()}
			>
				Quitar imagen
			</Button>
			<DialogoPie
				open={pieAbierto}
				onOpenChange={setPieAbierto}
				actual={atributos.pie ?? ""}
				onAplicar={(pie) => cambiar({ pie: pie || null })}
			/>
		</div>
	)
}

function DialogoPie({
	open,
	onOpenChange,
	actual,
	onAplicar,
}: {
	open: boolean
	onOpenChange: (v: boolean) => void
	actual: string
	onAplicar: (pie: string) => void
}) {
	const [valor, setValor] = useState(actual)
	return (
		<Dialog
			open={open}
			onOpenChange={(v) => {
				if (v) setValor(actual)
				onOpenChange(v)
			}}
		>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Pie de imagen</DialogTitle>
					<DialogDescription>
						Texto corto que aparece debajo de la imagen. Déjelo vacío para quitarlo.
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-2">
					<Label htmlFor="pie-imagen-texto">Pie</Label>
					<Input
						id="pie-imagen-texto"
						className="bg-card h-9 w-full"
						maxLength={MAX_PIE_IMAGEN_TEXTO}
						value={valor}
						onChange={(e) => setValor(e.target.value)}
					/>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={() => {
							onAplicar(valor.trim())
							onOpenChange(false)
						}}
					>
						Aplicar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

type TipoHref = "pagina" | "ruta" | "externo" | "correo" | "telefono"

/**
 * Enlace dentro del texto (§8: 1–3 campos, cabe sin scroll → modal). Para enlazar archivos se
 * usa el bloque "Documentos", que además muestra tipo y tamaño: aquí no se abre la biblioteca
 * porque un modal no abre otro modal (§8.2).
 */
function DialogoEnlace({
	editor,
	open,
	onOpenChange,
}: {
	editor: Editor
	open: boolean
	onOpenChange: (v: boolean) => void
}) {
	const { paginasSitio } = useEditorContexto()
	const [tipo, setTipo] = useState<TipoHref>("pagina")
	const [valor, setValor] = useState("")
	const [error, setError] = useState("")
	/** Cambia en cada apertura para que el selector de pantallas arranque limpio. */
	const [apertura, setApertura] = useState(0)

	function alAbrir(abierto: boolean) {
		if (abierto) {
			const actual = String(editor.getAttributes("link").href ?? "")
			const d = actual ? interpretarHref(actual) : null
			if (d?.tipo === "pagina") {
				setTipo("pagina")
				setValor(String(d.paginaId))
			} else if (d?.tipo === "ruta") {
				setTipo("ruta")
				setValor(d.ruta)
			} else if (d?.tipo === "correo") {
				setTipo("correo")
				setValor(d.correo)
			} else if (d?.tipo === "telefono") {
				setTipo("telefono")
				setValor(d.telefono)
			} else {
				setTipo(d ? "externo" : "pagina")
				setValor(d?.tipo === "externo" ? d.url : "")
			}
			setError("")
			setApertura((n) => n + 1)
		}
		onOpenChange(abierto)
	}

	function aplicar() {
		const v = valor.trim()
		let href = ""
		if (tipo === "pagina") href = v ? `pagina:${v}` : ""
		if (tipo === "ruta") href = esRutaInterna(v) ? v : ""
		if (tipo === "externo") href = esUrlExterna(v) ? v : ""
		if (tipo === "correo") href = esCorreo(v) ? `mailto:${v}` : ""
		if (tipo === "telefono") href = interpretarHref(`tel:${v}`) ? `tel:${v}` : ""
		if (!href) {
			setError(
				tipo === "pagina"
					? "Elija una página."
					: tipo === "ruta"
						? "Elija una pantalla de RedVida o escriba una dirección que empiece con /."
						: tipo === "externo"
							? "Escriba una dirección que empiece con https:// o http://"
							: tipo === "correo"
								? "El correo no es válido."
								: "El teléfono no es válido.",
			)
			return
		}
		const cadena = editor.chain().focus().extendMarkRange("link")
		if (editor.state.selection.empty && !editor.isActive("link")) {
			// Sin texto seleccionado: inserta el destino como texto enlazado.
			const textoVisible =
				tipo === "pagina"
					? (paginasSitio.find((p) => String(p.id) === v)?.tituloMenu ?? v)
					: tipo === "ruta"
						? (nombrePantalla(v) ?? v)
						: v
			cadena
				.insertContent({
					type: "text",
					text: textoVisible,
					marks: [{ type: "link", attrs: { href } }],
				})
				.run()
		} else {
			cadena.setLink({ href }).run()
		}
		onOpenChange(false)
	}

	return (
		<Dialog open={open} onOpenChange={alAbrir}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Enlace</DialogTitle>
					<DialogDescription>
						Seleccione el texto antes de abrir esto para convertirlo en enlace.
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-4">
					<RadioGroup
						value={tipo}
						onValueChange={(v) => {
							setTipo(v as TipoHref)
							setValor("")
							setError("")
						}}
						className="grid grid-cols-2 gap-3"
					>
						{(
							[
								["pagina", "Página del sitio"],
								["ruta", "Pantalla de RedVida"],
								["externo", "Dirección web"],
								["correo", "Correo"],
								["telefono", "Teléfono"],
							] as const
						).map(([v, t]) => (
							<div key={v} className="flex items-center gap-2">
								<RadioGroupItem value={v} id={`enlace-${v}`} />
								<Label htmlFor={`enlace-${v}`} className="text-sm font-normal">
									{t}
								</Label>
							</div>
						))}
					</RadioGroup>
					<div className="space-y-2">
						{tipo === "ruta" ? (
							<SelectorRuta
								key={apertura}
								id="enlace-ruta"
								valor={valor}
								onChange={(r) => {
									setValor(r)
									setError("")
								}}
								error={error || undefined}
							/>
						) : tipo === "pagina" ? (
							<Combobox
								options={paginasSitio.map((p) => ({
									value: String(p.id),
									label: `${p.tituloMenu} — /${p.ruta}`,
								}))}
								value={valor}
								onValueChange={(v: string) => setValor(v)}
								placeholder="Elija la página"
								searchPlaceholder="Buscar página…"
								emptyText="Ninguna página coincide"
							/>
						) : (
							<Input
								className="bg-card h-9 w-full"
								type={tipo === "correo" ? "email" : tipo === "telefono" ? "tel" : "url"}
								inputMode={tipo === "telefono" ? "tel" : undefined}
								placeholder={
									tipo === "correo"
										? "nombre@hcg.gob.mx"
										: tipo === "telefono"
											? "33 3883 4400"
											: "https://"
								}
								value={valor}
								aria-invalid={Boolean(error) || undefined}
								aria-label="Destino del enlace"
								onChange={(e) => setValor(e.target.value)}
							/>
						)}
						{tipo !== "ruta" && (
							<p
								className={cn(
									"min-h-5 text-xs",
									error ? "text-destructive" : "text-muted-foreground",
								)}
							>
								{error}
							</p>
						)}
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={aplicar}>Aplicar enlace</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
