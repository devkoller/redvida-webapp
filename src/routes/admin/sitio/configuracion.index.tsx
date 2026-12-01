import { createFileRoute } from "@tanstack/react-router"

import { SitioConfiguracion } from "@/features/sitio/admin/pantallas/SitioConfiguracion"

export const Route = createFileRoute("/admin/sitio/configuracion/")({
	component: SitioConfiguracion,
})
