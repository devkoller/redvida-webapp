import axios from "axios"
import { toast } from "sonner"

/**
 * Lo que queda del cliente del CMS anterior: el manejo de errores que usan los documentos
 * legales. Las páginas del sitio se administran con el constructor (`features/sitio/admin`).
 */
export const manejarError = (error: unknown, porOmision: string) => {
	if (axios.isAxiosError(error)) {
		const cuerpo = error.response?.data
		const detalle = Array.isArray(cuerpo?.cause)
			? ` (${cuerpo.cause.map((e: { campo: string; mensaje: string }) => `${e.campo}: ${e.mensaje}`).join("; ")})`
			: ""
		toast.error((cuerpo?.message ?? porOmision) + detalle)
		return
	}
	toast.error(porOmision)
}
