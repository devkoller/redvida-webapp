import {
	Node,
	NodeViewWrapper,
	ReactNodeViewRenderer,
	mergeAttributes,
	type NodeViewProps,
} from "@tiptap/react"
import { cn } from "@/features/sitio/admin/compat/ui"
import type { AlineacionImagenTexto, AnchoImagenTexto } from "@redvida/bloques"
import { ImageOff } from "lucide-react"
import { urlArchivo } from "../formato"
import { useEditorContexto } from "./contexto"

/**
 * Imagen de la biblioteca del sitio dentro del texto enriquecido. Es el nodo `image` que acepta
 * la lista blanca de @redvida/bloques (richtext.ts): guarda `archivoId`, `ancho`,
 * `alineacion` y `pie`, NUNCA una URL. Por eso una imagen pegada de Word o de otra página no
 * entra (no hay regla para leer un <img> cualquiera); solo las que se eligen de la biblioteca.
 *
 * Es atómica: se selecciona con un clic y sus opciones salen en la barra de herramientas
 * (RichTextEditor), no dentro de la imagen.
 */
export interface AtributosImagen {
	archivoId: number | null
	ancho: AnchoImagenTexto
	alineacion: AlineacionImagenTexto
	pie: string | null
}

const dato = (nombre: string, defecto: string | number | null, numero = false) => ({
	default: defecto,
	parseHTML: (el: HTMLElement) => {
		const v = el.getAttribute(`data-${nombre}`)
		if (v === null) return defecto
		return numero ? Number(v) || null : v
	},
	renderHTML: (attrs: Record<string, unknown>) => {
		const v = attrs[nombre === "archivo-id" ? "archivoId" : nombre]
		return v === null || v === undefined || v === "" ? {} : { [`data-${nombre}`]: String(v) }
	},
})

export const ImagenArchivo = Node.create({
	name: "image",
	group: "block",
	atom: true,
	selectable: true,
	draggable: true,

	addAttributes() {
		return {
			archivoId: dato("archivo-id", null, true),
			ancho: dato("ancho", "completo"),
			alineacion: dato("alineacion", "centro"),
			pie: dato("pie", null),
		}
	},

	// Solo se reconoce la marca propia (copiar y pegar DENTRO del CMS); un <img> ajeno se descarta.
	parseHTML() {
		return [{ tag: "figure[data-mcb-imagen]" }]
	},

	renderHTML({ HTMLAttributes }) {
		return ["figure", mergeAttributes({ "data-mcb-imagen": "" }, HTMLAttributes)]
	},

	addNodeView() {
		return ReactNodeViewRenderer(VistaImagen)
	},
})

function VistaImagen({ node, selected }: NodeViewProps) {
	const { archivos, firma } = useEditorContexto()
	const { archivoId, ancho, alineacion, pie } = node.attrs as AtributosImagen
	const archivo = archivoId ? archivos[archivoId] : undefined
	return (
		<NodeViewWrapper
			as="figure"
			data-drag-handle=""
			className={cn(
				"mcb-rt-imagen cursor-pointer rounded-md",
				`mcb-rt-imagen-${ancho}`,
				`mcb-rt-imagen-${alineacion}`,
				selected && "ring-ring ring-2 ring-offset-2",
			)}
		>
			{archivo ? (
				<img
					src={urlArchivo(firma, archivo.id)}
					alt={archivo.altTexto || pie || archivo.titulo}
					draggable={false}
				/>
			) : (
				<span className="bg-muted text-muted-foreground flex h-24 items-center justify-center gap-2 rounded-md text-xs">
					<ImageOff className="size-4" aria-hidden="true" /> Imagen no disponible
				</span>
			)}
			{pie && <figcaption>{pie}</figcaption>}
		</NodeViewWrapper>
	)
}
