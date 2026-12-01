import { createContext, useContext } from "react"
import type { ArchivoPublico } from "@redvida/bloques"
import type { Archivo, FirmaArchivos, Pagina } from "../tipos"

/**
 * Lo que los editores de bloque necesitan del editor de página: el sitio, la firma para ver
 * archivos, los metadatos de los archivos ya referenciados (para mostrar su nombre y para la
 * vista previa en vivo) y las páginas del sitio (para los enlaces internos).
 */
export interface EditorContexto {
	sitioId: number
	firma: FirmaArchivos | null
	archivos: Record<number, ArchivoPublico>
	registrarArchivos: (archivos: Archivo[]) => void
	paginasSitio: Pagina[]
	/**
	 * Última orden de "Expandir todo" / "Contraer todo" de la página. Las listas anidadas
	 * (bloques de una columna, secciones de un acordeón) la obedecen cuando cambia `vez`.
	 */
	senalPlegado: SenalPlegado | null
}

export interface SenalPlegado {
	plegar: boolean
	vez: number
}

export const ContextoEditor = createContext<EditorContexto | null>(null)

export function useEditorContexto(): EditorContexto {
	const ctx = useContext(ContextoEditor)
	if (!ctx) throw new Error("useEditorContexto fuera del editor de página.")
	return ctx
}
