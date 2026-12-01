import { createFileRoute } from "@tanstack/react-router"

import { SitioArchivo } from "@/features/sitio/admin/pantallas/SitioArchivo"

export const Route = createFileRoute("/admin/sitio/archivos/$archivoId")({
	component: SitioArchivo,
})
