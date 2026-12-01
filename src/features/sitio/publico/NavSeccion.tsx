import type { NodoMenu } from "@redvida/bloques"

import { cn } from "@/lib/utils"
import { EnlaceSitio } from "./EnlaceSitio"
import { dentroDe, hrefDeRuta } from "./navegacion"

/**
 * "En esta sección": las páginas de la sección actual, junto al contenido en escritorio (fija
 * al hacer scroll) y al final en celular. Portada de `sia-web`.
 */
export function NavSeccion({ raiz, rutaActual }: { raiz: NodoMenu; rutaActual: string }) {
	const actual = (ruta: string) => (rutaActual === ruta ? "page" : undefined)
	return (
		<nav
			aria-label={`En esta sección: ${raiz.titulo}`}
			className="bg-card border-border/70 rounded-xl border p-3 shadow-sm lg:sticky lg:top-24"
		>
			<p className="text-muted-foreground px-3 pt-1 pb-2 text-xs font-semibold tracking-[0.08em] uppercase">
				En esta sección
			</p>
			<EnlaceSitio
				href={hrefDeRuta(raiz.ruta)}
				aria-current={actual(raiz.ruta)}
				className="text-primary-accent hover:bg-accent aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground block rounded-lg px-3 py-2.5 font-semibold transition-colors"
			>
				{raiz.titulo}
			</EnlaceSitio>
			<ul className="mt-1 space-y-0.5">
				{raiz.hijos.map((h) => (
					<li key={h.id}>
						<EnlaceSitio
							href={hrefDeRuta(h.ruta)}
							aria-current={actual(h.ruta)}
							className={cn(
								"block rounded-lg px-3 py-2 text-[0.9375rem] transition-colors",
								"aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:font-semibold",
								dentroDe(h, rutaActual) ? "text-primary-accent font-semibold" : "hover:bg-accent",
							)}
						>
							{h.titulo}
						</EnlaceSitio>
						{h.hijos.length > 0 && dentroDe(h, rutaActual) && (
							<ul className="border-border my-1 ms-4 space-y-0.5 border-s ps-2">
								{h.hijos.map((n) => (
									<li key={n.id}>
										<EnlaceSitio
											href={hrefDeRuta(n.ruta)}
											aria-current={actual(n.ruta)}
											className="text-muted-foreground hover:text-foreground aria-[current=page]:text-primary-accent block rounded-md px-3 py-1.5 text-sm aria-[current=page]:font-semibold"
										>
											{n.titulo}
										</EnlaceSitio>
									</li>
								))}
							</ul>
						)}
					</li>
				))}
			</ul>
		</nav>
	)
}
