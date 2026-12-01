import { createFileRoute } from "@tanstack/react-router"

import { RequierePermiso } from "@/features/auth/RequierePermiso"
import { SitioPaginaEditar } from "@/features/sitio/admin/pantallas/SitioPaginaEditar"

export const Route = createFileRoute("/admin/sitio/paginas/$paginaId/editar")({
	component: () => (
		<RequierePermiso permisos={["cms:write"]}>
			<SitioPaginaEditar />
		</RequierePermiso>
	),
})
