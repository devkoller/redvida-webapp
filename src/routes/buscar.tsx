import { createFileRoute } from "@tanstack/react-router"

import { Busqueda } from "@/features/sitio/publico/Busqueda"

export const Route = createFileRoute("/buscar")({
	validateSearch: (search: Record<string, unknown>) => ({
		q: typeof search.q === "string" ? search.q.slice(0, 100) : "",
	}),
	component: PaginaBusqueda,
})

function PaginaBusqueda() {
	const { q } = Route.useSearch()
	return <Busqueda q={q} />
}
