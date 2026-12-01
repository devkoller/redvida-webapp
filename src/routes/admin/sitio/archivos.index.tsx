import { createFileRoute } from "@tanstack/react-router"

import { SitioArchivos } from "@/features/sitio/admin/pantallas/SitioArchivos"

/** Biblioteca de archivos del sitio. */
export const Route = createFileRoute("/admin/sitio/archivos/")({
	component: SitioArchivos,
})
