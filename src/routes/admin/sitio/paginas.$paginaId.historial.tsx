import { createFileRoute } from "@tanstack/react-router"

import { SitioPaginaHistorial } from "@/features/sitio/admin/pantallas/SitioPaginaHistorial"

export const Route = createFileRoute("/admin/sitio/paginas/$paginaId/historial")({
	component: SitioPaginaHistorial,
})
