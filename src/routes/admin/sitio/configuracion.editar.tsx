import { createFileRoute } from "@tanstack/react-router"

import { RequierePermiso } from "@/features/auth/RequierePermiso"
import { SitioConfiguracionEditar } from "@/features/sitio/admin/pantallas/SitioConfiguracion"

export const Route = createFileRoute("/admin/sitio/configuracion/editar")({
	component: () => (
		<RequierePermiso permisos={["cms:publish"]}>
			<SitioConfiguracionEditar />
		</RequierePermiso>
	),
})
