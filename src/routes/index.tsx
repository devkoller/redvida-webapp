import { createFileRoute } from "@tanstack/react-router"

import { Portada } from "@/features/sitio/publico/Portada"

/** Portada: la página de inicio del constructor, con respaldo embebido (RV-7.5). */
export const Route = createFileRoute("/")({
	component: Portada,
})
