import { useQuery } from "@tanstack/react-query"
import type {
	ArchivoPublico,
	PaginaPublica,
	RespuestaSitio,
	ResultadoBusqueda,
} from "@redvida/bloques"

import { API_URL } from "@/api/config"
import fetchApi, { ApiError } from "@/api/fetchApi"

/**
 * Cliente del sitio público (`/v1/sitio/publico`, solo consulta). Portado de `sia/sia-web/src/api.ts`.
 * Las respuestas salen de la "foto" de lo publicado que arma el servidor; aquí se guardan 60 s
 * en la caché de React Query, igual que la del servidor.
 */
const BASE = "/sitio/publico"

export type RespuestaPagina = PaginaPublica | { redirect: string }

export const esRedireccion = (r: RespuestaPagina): r is { redirect: string } => "redirect" in r

/** Sitio (nombre, contacto) y menú. Lo comparten encabezado, pie y páginas. */
export function useSitioPublico() {
	return useQuery<RespuestaSitio, ApiError>({
		queryKey: ["sitio-publico", "sitio"],
		queryFn: ({ signal }) => fetchApi.get<RespuestaSitio>(`${BASE}/sitio`, { signal }),
		staleTime: 60_000,
		retry: 1,
	})
}

/** Página publicada por ruta ('' = inicio). 404 llega como ApiError con status 404. */
export function usePaginaPublica(ruta: string) {
	return useQuery<RespuestaPagina, ApiError>({
		queryKey: ["sitio-publico", "pagina", ruta],
		queryFn: ({ signal }) =>
			fetchApi.get<RespuestaPagina>(`${BASE}/pagina`, { qs: { ruta }, signal }),
		staleTime: 60_000,
		retry: (intentos, error) => error.status !== 404 && intentos < 1,
	})
}

export function useBusquedaSitio(q: string) {
	const termino = q.trim()
	return useQuery<ResultadoBusqueda, ApiError>({
		queryKey: ["sitio-publico", "buscar", termino],
		queryFn: ({ signal }) =>
			fetchApi.get<ResultadoBusqueda>(`${BASE}/buscar`, { qs: { q: termino }, signal }),
		enabled: termino.length >= 2,
		staleTime: 60_000,
	})
}

/** URL pública de un archivo: inmutable por sha256 (caché larga). */
export function urlArchivo(
	a: Pick<ArchivoPublico, "sha256" | "nombreDescarga">,
	modo: "ver" | "descargar" = "ver",
): string {
	return `${API_URL}${BASE}/archivos/${a.sha256}/${encodeURIComponent(a.nombreDescarga)}?modo=${modo}`
}
