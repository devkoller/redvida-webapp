import { createFileRoute } from "@tanstack/react-router"

import { SitioPaginas } from "@/features/sitio/admin/pantallas/SitioPaginas"

/** Árbol de páginas (= menú del sitio): la pantalla de entrada del módulo. */
export const Route = createFileRoute("/admin/sitio/")({
	component: SitioPaginas,
})
