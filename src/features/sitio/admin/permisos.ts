import { usePermissionCode } from "@/features/sitio/admin/compat/sdk"
import { PERMISO_EDITAR, PERMISO_PUBLICAR, type MiRol } from "./tipos"

/**
 * Qué puede hacer la persona en ESTE sitio: el permiso global (que viaja en el JWT) Y su rol en
 * el sitio. Es la misma regla que aplica el backend (sitio.access.ts): el front solo
 * OCULTA lo que el backend de todos modos bloquearía.
 */
export function usePuede(miRol: MiRol | null | undefined) {
	const editar = usePermissionCode(PERMISO_EDITAR)
	const publicar = usePermissionCode(PERMISO_PUBLICAR)
	const rol = miRol ?? null
	return {
		editar: editar && rol !== null,
		publicar: publicar && (rol === "publicador" || rol === "administrador" || rol === "admin"),
		administrar: rol === "administrador" || rol === "admin",
	}
}
