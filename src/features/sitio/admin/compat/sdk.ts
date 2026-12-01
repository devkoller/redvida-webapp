import { useNavigate, useParams } from "@tanstack/react-router"
import { useCallback } from "react"

import { usePermission } from "@/stores/sessionStore"

import { useSitioActual } from "../SitioContexto"

/**
 * Capa de compatibilidad con `@sigma/sdk`: navegación, parámetros de ruta y permisos con los
 * mismos nombres que usaban las pantallas de SIGMA.
 */

/**
 * `navigate("/admin/sitio/paginas/3?x=1")`: SIGMA navega con una cadena. TanStack Router quiere
 * la búsqueda aparte, así que se separa aquí.
 */
export function useSigmaNavigate() {
	const navigate = useNavigate()
	return useCallback(
		(destino: string) => {
			const [ruta, consulta] = destino.split("?")
			const search = consulta ? Object.fromEntries(new URLSearchParams(consulta)) : undefined
			void navigate({ to: ruta, ...(search ? { search } : {}) })
		},
		[navigate],
	)
}

/**
 * Parámetros de la ruta actual (`paginaId`, `archivoId`) más `sitioId`. RedVida tiene un solo
 * sitio, así que el id no viaja en la URL: sale del contexto del módulo (`SitioProvider`).
 */
export function useSigmaParams(): Record<string, string | undefined> {
	const params = useParams({ strict: false }) as Record<string, string | undefined>
	const sitio = useSitioActual()
	return { ...params, sitioId: String(sitio.id) }
}

/** ¿La sesión trae este permiso? (RBAC de RedVida, `cms:*`). */
export function usePermissionCode(codigo: string): boolean {
	return usePermission(codigo)
}
