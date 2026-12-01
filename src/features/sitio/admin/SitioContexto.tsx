import { createContext, useContext, type ReactNode } from "react"

import { Skeleton } from "@/components/ui/skeleton"

import { useFetch } from "./compat/hooks"
import { ErrorState, PageHeader, PageShell } from "./compat/layout"
import { BASE, type Sitio } from "./tipos"

/**
 * El sitio de RedVida. En SIGMA había un listado de micrositios y cada pantalla traía el
 * `sitioId` en la URL; aquí hay uno solo, así que se consulta UNA vez (`/sitios/actual`) al
 * entrar al módulo y las pantallas portadas lo leen de este contexto (ver `compat/sdk.ts`).
 */
const ContextoSitio = createContext<Sitio | null>(null)

export function SitioProvider({ children }: { children: ReactNode }) {
	const { response, error, refetch } = useFetch<{ data: Sitio }>({ url: `${BASE}/sitios/actual` })
	const sitio = response?.data

	if (error) {
		return (
			<PageShell>
				<PageHeader title="Sitio" />
				<ErrorState error={error} onRetry={refetch} />
			</PageShell>
		)
	}
	if (!sitio) {
		return (
			<PageShell>
				<div className="flex min-h-16 flex-col justify-center gap-2">
					<Skeleton className="h-7 w-64" />
					<Skeleton className="h-4 w-40" />
				</div>
				<Skeleton className="h-9 w-80" />
				<Skeleton className="h-96 w-full" />
			</PageShell>
		)
	}
	return <ContextoSitio.Provider value={sitio}>{children}</ContextoSitio.Provider>
}

/** El sitio que se administra. Solo dentro de `SitioProvider` (la ruta `/admin/sitio`). */
export function useSitioActual(): Sitio {
	const sitio = useContext(ContextoSitio)
	if (!sitio) throw new Error("useSitioActual fuera de SitioProvider.")
	return sitio
}
