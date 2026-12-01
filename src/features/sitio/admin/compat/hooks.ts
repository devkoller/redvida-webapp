import axios from "axios"
import { useCallback, useEffect, useRef, useState } from "react"

import { ApiError } from "@/api/fetchApi"
import { API_URL } from "@/api/config"

/**
 * Capa de compatibilidad con los hooks `useFetch` / `usePost` de SIGMA Administrativo.
 *
 * Las pantallas portadas esperan la semántica de allá, distinta de `@/hooks` de RedVida:
 *
 *   - `useFetch` devuelve en `response` el CUERPO completo (`{ data, … }`), no solo `data`, y
 *     `refetch()` resuelve con ese cuerpo (o `null` si falló).
 *   - `usePost` NO lanza ante un 4xx/5xx: resuelve con `{ ...cuerpo, status, ok }` para que la
 *     pantalla decida (`res.ok`, `res.status === 409`, `res.detalle.campo`…).
 *
 * El envelope de RedVida es `{ label, message, status, data, cause }`; aquí se traduce a los
 * nombres de SIGMA: `error` = `message` (solo si falló) y `detalle` = `cause` (errores por campo
 * `{ campo: mensaje }`, o `{ bloques: […] }` / `{ referencias: […] }` al guardar un borrador).
 *
 * Usa el `axios` global, que ya trae los interceptores de sesión (token y renovación ante 401)
 * y, a diferencia de la instancia de `fetchApi`, no fija `Content-Type: application/json`: con
 * un `FormData` axios pone `multipart/form-data` con su boundary (igual que la carga de HLA).
 */

interface Envelope {
	label?: string
	message?: string
	status?: number
	data?: unknown
	cause?: unknown
	meta?: Record<string, unknown>
}

const SIN_CONEXION =
	"No fue posible comunicarse con el servidor. Verifique su conexión e intente de nuevo."

const urlCompleta = (url: string) =>
	`${API_URL.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`

/** `undefined`/`null` fuera: un filtro "sin valor" no debe viajar como `?q=undefined`. */
const limpiarQs = (qs?: Record<string, unknown>) =>
	qs
		? Object.fromEntries(Object.entries(qs).filter(([, v]) => v !== undefined && v !== null))
		: undefined

export interface UseFetchOptions {
	url: string
	qs?: Record<string, unknown>
	enabled?: boolean
}

/**
 * GET con la sesión del panel. `enabled: false` pospone la carga (útil cuando falta un dato).
 * Al cambiar `url` o `qs` vuelve a consultar; mientras tanto conserva la respuesta anterior.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useFetch<T = any>({ url, qs, enabled = true }: UseFetchOptions) {
	const [response, setResponse] = useState<T | null>(null)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<ApiError | null>(null)
	const qsClave = JSON.stringify(qs ?? null)
	// La última consulta gana: si el filtro cambia rápido, una respuesta vieja no pisa la nueva.
	const turno = useRef(0)

	const refetch = useCallback(async (): Promise<T | null> => {
		const mio = ++turno.current
		setLoading(true)
		try {
			const { data } = await axios.get<Envelope>(urlCompleta(url), {
				params: limpiarQs(JSON.parse(qsClave) as Record<string, unknown> | undefined),
			})
			if (mio === turno.current) {
				setResponse(data as T)
				setError(null)
			}
			return data as T
		} catch (e) {
			if (mio === turno.current) {
				setError(aApiError(e))
				setResponse(null)
			}
			return null
		} finally {
			if (mio === turno.current) setLoading(false)
		}
	}, [url, qsClave])

	useEffect(() => {
		if (enabled) void refetch()
	}, [enabled, refetch])

	return { response, loading, error, refetch }
}

export interface ExecuteArgs {
	url: string
	body?: unknown
	method?: "get" | "post" | "put" | "patch" | "delete"
	/** El body es un `FormData` (subida de archivos). */
	hasFiles?: boolean
	qs?: Record<string, unknown>
}

/** Lo que resuelve `execute`: el envelope más los nombres que usan las pantallas de SIGMA. */
export interface RespuestaPost extends Envelope {
	ok: boolean
	status: number
	/** Mensaje del servidor cuando falló (lo lee `mensajeError`). */
	error?: string
	/** `cause` del envelope: errores por campo y similares. */
	detalle?: unknown
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	data?: any
}

/** Mutaciones (POST/PUT/PATCH/DELETE). Nunca lanza: ver el comentario del archivo. */
export function usePost() {
	const [loading, setLoading] = useState(false)

	const execute = useCallback(
		async ({ url, body, method = "post", hasFiles, qs }: ExecuteArgs): Promise<RespuestaPost> => {
			setLoading(true)
			try {
				const respuesta = await axios.request<Envelope>({
					url: urlCompleta(url),
					method,
					params: limpiarQs(qs),
					data: method === "get" ? undefined : hasFiles ? body : (body ?? {}),
				})
				return aRespuesta(respuesta.data, respuesta.status)
			} catch (e) {
				if (axios.isAxiosError(e) && e.response) {
					return aRespuesta(e.response.data as Envelope, e.response.status)
				}
				return { ok: false, status: 0, error: SIN_CONEXION }
			} finally {
				setLoading(false)
			}
		},
		[],
	)

	return { execute, loading }
}

function aRespuesta(cuerpo: Envelope | string | undefined, status: number): RespuestaPost {
	const envelope: Envelope = typeof cuerpo === "object" && cuerpo !== null ? cuerpo : {}
	const ok = status >= 200 && status < 300
	return {
		...envelope,
		ok,
		status,
		detalle: envelope.cause ?? undefined,
		error: ok ? undefined : envelope.message || undefined,
	}
}

function aApiError(e: unknown): ApiError {
	if (axios.isAxiosError(e)) {
		if (!e.response) return new ApiError(SIN_CONEXION, 0)
		const cuerpo = e.response.data as Envelope | undefined
		return new ApiError(
			cuerpo?.message || "Ocurrió un error al procesar la solicitud",
			e.response.status,
			[],
			cuerpo?.cause,
		)
	}
	return new ApiError(e instanceof Error ? e.message : "Ocurrió un error inesperado", 0)
}
