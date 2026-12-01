import { createFileRoute } from "@tanstack/react-router"

import { SitioNoticias } from "@/features/sitio/admin/pantallas/SitioNoticias"

/** Administrador de noticias: lista, alta, activar/desactivar y vistas. */
export const Route = createFileRoute("/admin/sitio/noticias/")({
	component: SitioNoticias,
})
