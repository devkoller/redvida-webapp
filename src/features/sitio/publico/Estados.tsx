import { Link } from "@tanstack/react-router"

import { ErrorState } from "@/components/layout/States"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function CargandoPagina() {
	return (
		<div className="mx-auto max-w-6xl space-y-6 px-4 py-16 sm:px-6" aria-busy="true">
			<span className="sr-only">Cargando…</span>
			<Skeleton className="h-40 w-full rounded-2xl" />
			<Skeleton className="h-6 w-3/4" />
			<Skeleton className="h-6 w-5/6" />
			<Skeleton className="h-6 w-2/3" />
		</div>
	)
}

export function PaginaNoEncontrada() {
	return (
		<div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
			<p className="text-primary-accent text-sm font-semibold">Error 404</p>
			<h1 className="mt-2 text-3xl font-bold tracking-tight">No encontramos esta página</h1>
			<p className="text-muted-foreground mt-3">
				Es posible que el enlace haya cambiado o que la dirección esté mal escrita.
			</p>
			<div className="mt-6 flex flex-wrap justify-center gap-3">
				<Button asChild>
					<Link to="/">Volver al inicio</Link>
				</Button>
				<Button asChild variant="outline">
					<Link to="/buscar" search={{ q: "" }}>
						Buscar en el sitio
					</Link>
				</Button>
			</div>
		</div>
	)
}

export function ErrorPagina({ onReintentar }: { onReintentar: () => void }) {
	return (
		<div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
			<h1 className="sr-only">Página no disponible</h1>
			<ErrorState
				title="No pudimos cargar esta página."
				description="Inténtelo de nuevo en unos momentos."
				onRetry={onReintentar}
			/>
		</div>
	)
}
