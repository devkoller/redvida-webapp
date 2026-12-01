import { API_URL } from "@/api/config"
import { BASE, type EstadoPagina, type EstadoSitio, type FirmaArchivos } from "./tipos"

/**
 * Fechas del constructor: ISO del servidor. Si llegan sin zona, `new Date()` las toma como hora
 * local, que es lo correcto; si traen zona, se respeta.
 */
export function fecha(valor: string | null | undefined, conHora = true): string {
	if (!valor) return ""
	const d = new Date(valor)
	if (Number.isNaN(d.getTime())) return ""
	return d.toLocaleString("es-MX", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
	})
}

export const ETIQUETA_ESTADO_PAGINA: Record<EstadoPagina, string> = {
	borrador: "Borrador",
	publicada: "Publicada",
	con_cambios: "Con cambios",
	despublicada: "Retirada",
}

export const ETIQUETA_ESTADO_SITIO: Record<EstadoSitio, string> = {
	borrador: "En preparación",
	activo: "En línea",
	inactivo: "Retirado",
}

/**
 * URL de un archivo de la biblioteca para <img> y enlaces del CMS. Lleva la firma de corta
 * vida del sitio (ver sitio.firma.ts del backend) porque el navegador no manda el header
 * Authorization en esas peticiones.
 */
export function urlArchivo(
	firma: FirmaArchivos | null | undefined,
	archivoId: number,
	modo: "ver" | "descargar" = "ver",
): string {
	const qs = new URLSearchParams({ modo })
	if (firma) {
		qs.set("sitio", String(firma.sitioId))
		qs.set("exp", String(firma.exp))
		qs.set("firma", firma.firma)
	}
	return `${API_URL.replace(/\/$/, "")}${BASE}/archivos/${archivoId}/contenido?${qs.toString()}`
}

/** Mensaje del backend (`{ error }`) o uno genérico; nunca el crudo de la red. */
export function mensajeError(
	res: { error?: unknown } | null | undefined,
	porDefecto = "No pudimos completar la operación.",
): string {
	return typeof res?.error === "string" && res.error.length > 0 ? res.error : porDefecto
}
