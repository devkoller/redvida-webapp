import { Outlet, createFileRoute } from "@tanstack/react-router"

import { RequierePermiso } from "@/features/auth/RequierePermiso"
import { SitioProvider } from "@/features/sitio/admin/SitioContexto"

/**
 * Constructor de páginas del sitio público (portado de Micrositios de SIGMA). Todo el módulo
 * exige `cms:read`; editar (`cms:write`), publicar y configurar (`cms:publish`) se revisan en
 * cada pantalla y, sobre todo, en el servidor.
 */
export const Route = createFileRoute("/admin/sitio")({
	component: () => (
		<RequierePermiso permisos={["cms:read"]}>
			<SitioProvider>
				<Outlet />
			</SitioProvider>
		</RequierePermiso>
	),
})
