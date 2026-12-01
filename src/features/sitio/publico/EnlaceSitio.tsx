import { useRouter } from "@tanstack/react-router"
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react"

/**
 * Enlace interno del sitio: un `<a href>` real (clic medio, "abrir en otra pestaña", lector de
 * pantalla) que con un clic normal navega con el router sin recargar.
 *
 * Las páginas del constructor tienen rutas dinámicas (`/campanas/universidades-2026`) que el
 * router resuelve con la ruta comodín, así que se navega por `history` y no con `<Link to>`
 * tipado. Un enlace con ancla (`/#requisitos`) se deja al navegador para que haga el salto.
 */
export function EnlaceSitio({
	href,
	children,
	onClick,
	...resto
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) {
	const router = useRouter()
	return (
		<a
			href={href}
			{...resto}
			onClick={(e: MouseEvent<HTMLAnchorElement>) => {
				onClick?.(e)
				if (
					e.defaultPrevented ||
					e.button !== 0 ||
					e.metaKey ||
					e.ctrlKey ||
					e.shiftKey ||
					e.altKey
				)
					return
				if (href.includes("#") || !href.startsWith("/")) return
				e.preventDefault()
				router.history.push(href)
			}}
		>
			{children}
		</a>
	)
}

/** Adaptador para `EnlaceInterno` del renderer de bloques. */
export function EnlaceInternoBloques({
	href,
	className,
	children,
}: {
	href: string
	className?: string
	children: ReactNode
}) {
	return (
		<EnlaceSitio href={href} className={className}>
			{children}
		</EnlaceSitio>
	)
}
