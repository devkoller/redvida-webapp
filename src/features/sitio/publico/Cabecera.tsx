import { ChevronRight, Home } from "lucide-react"
import type { ReactNode } from "react"

import { EnlaceSitio } from "./EnlaceSitio"

export interface Miga {
	href: string
	titulo: string
}

/**
 * Banda de título de una página interior: migas, el título (el único `<h1>` de la página) y un
 * renglón de apoyo opcional. Portada de `sia-web` con los tokens de RedVida (`contraste`).
 */
export function Cabecera({
	titulo,
	migas,
	pie,
	children,
}: {
	titulo: string
	migas: Miga[]
	pie?: ReactNode
	children?: ReactNode
}) {
	return (
		<div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
			<div className="bg-contraste text-contraste-foreground overflow-hidden rounded-2xl px-6 py-10 shadow-lg sm:px-10 md:py-12">
				<nav aria-label="Ruta de navegación">
					<ol className="flex flex-wrap items-center gap-1 text-sm opacity-85">
						<li>
							<EnlaceSitio href="/" className="flex items-center gap-1 rounded hover:underline">
								<Home className="size-4" aria-hidden="true" />
								Inicio
							</EnlaceSitio>
						</li>
						{migas.map((m) => (
							<li key={m.href} className="flex items-center gap-1">
								<ChevronRight className="size-4 opacity-60" aria-hidden="true" />
								<EnlaceSitio href={m.href} className="rounded hover:underline">
									{m.titulo}
								</EnlaceSitio>
							</li>
						))}
						<li className="flex items-center gap-1" aria-current="page">
							<ChevronRight className="size-4 opacity-60" aria-hidden="true" />
							<span className="font-medium">{titulo}</span>
						</li>
					</ol>
				</nav>
				<h1 className="mt-5 max-w-4xl text-[clamp(1.875rem,1.3rem+2.2vw,2.75rem)] leading-[1.1] font-bold tracking-tight text-balance">
					{titulo}
				</h1>
				{children}
				{pie && <p className="mt-5 text-sm opacity-75">{pie}</p>}
			</div>
		</div>
	)
}
