import { createFileRoute } from "@tanstack/react-router"

import { SitioPagina } from "@/features/sitio/admin/pantallas/SitioPagina"

export const Route = createFileRoute("/admin/sitio/paginas/$paginaId/")({
	component: SitioPagina,
})
