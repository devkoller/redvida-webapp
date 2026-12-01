import { useEffect } from "react"
import { useFetch } from "@/features/sitio/admin/compat/hooks"
import { BASE, type FirmaArchivos } from "./tipos"

/**
 * Firma de corta vida (30 min) para ver archivos del sitio con <img>/<a>. Se renueva sola
 * 2 minutos antes de caducar, para que una pantalla abierta mucho rato no se quede sin imágenes.
 */
export function useFirma(sitioId: number | null | undefined): FirmaArchivos | null {
	const habilitado = typeof sitioId === "number" && sitioId > 0
	const { response, refetch } = useFetch<{ data: FirmaArchivos }>({
		url: `${BASE}/sitios/${sitioId}/firma-archivos`,
		enabled: habilitado,
	})
	const firma = response?.data ?? null
	useEffect(() => {
		if (!firma) return
		const espera = Math.max(10_000, firma.exp - Date.now() - 2 * 60_000)
		const t = window.setTimeout(() => void refetch(), espera)
		return () => window.clearTimeout(t)
	}, [firma, refetch])
	return firma
}
