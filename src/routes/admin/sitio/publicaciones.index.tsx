import { createFileRoute } from "@tanstack/react-router"

import { SitioPublicaciones } from "@/features/sitio/admin/pantallas/SitioPublicaciones"

/** Publicaciones del equipo: artículos, capítulos y ponencias ligados a los perfiles. */
export const Route = createFileRoute("/admin/sitio/publicaciones/")({
	component: SitioPublicaciones,
})
