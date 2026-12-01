import { useRouterState } from "@tanstack/react-router"
import { ChevronDown, Menu, Search, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { NodoMenu } from "@redvida/bloques"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useSitioPublico } from "./api"
import { EnlaceSitio } from "./EnlaceSitio"
import { dentroDe, hrefDeRuta, rutaDePath } from "./navegacion"

/** Tope de caracteres de una sección en el menú de escritorio; el título completo va en `title`. */
const MAX_CARACTERES = 18

function recortar(titulo: string): string {
	if (titulo.length <= MAX_CARACTERES) return titulo
	const corte = titulo.lastIndexOf(" ", MAX_CARACTERES - 1)
	return `${titulo.slice(0, corte > MAX_CARACTERES / 2 ? corte : MAX_CARACTERES - 1).trimEnd()}…`
}

const claseItem = (activo: boolean) =>
	cn(
		"flex h-9 items-center gap-1 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors",
		activo
			? "bg-accent text-primary-accent"
			: "text-foreground/80 hover:bg-accent hover:text-foreground",
	)

/**
 * Menú del sitio: el árbol de páginas publicadas del constructor (= lo que el equipo acomoda en
 * Contenido › Páginas del sitio). Portado del encabezado de `sia-web`:
 *  - escritorio (lg+): una línea; cada sección con subpáginas abre un desplegable (clic o
 *    teclado; Esc, clic fuera o navegar lo cierran);
 *  - celular: botón «Menú» que abre un panel lateral con el árbol plegable.
 * Si la API no responde, el menú simplemente no aparece: el encabezado conserva el logotipo y
 * el botón de registro.
 */
export function MenuEscritorio() {
	const { data } = useSitioPublico()
	const rutaActual = rutaDePath(useRouterState({ select: (s) => s.location.pathname }))
	const [abierto, setAbierto] = useState<number | null>(null)
	const barra = useRef<HTMLElement>(null)

	useEffect(() => setAbierto(null), [rutaActual])
	useEffect(() => {
		if (abierto === null) return
		const fuera = (e: PointerEvent) => {
			if (barra.current && !barra.current.contains(e.target as Node)) setAbierto(null)
		}
		const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(null)
		document.addEventListener("pointerdown", fuera)
		document.addEventListener("keydown", esc)
		return () => {
			document.removeEventListener("pointerdown", fuera)
			document.removeEventListener("keydown", esc)
		}
	}, [abierto])

	const menu = data?.menu ?? []
	if (menu.length === 0) return null

	return (
		<nav ref={barra} aria-label="Menú principal" className="min-w-0 max-xl:hidden">
			<ul className="flex items-center gap-0.5">
				{menu.map((n, i) => (
					<li key={n.id} className="relative">
						{n.hijos.length === 0 ? (
							<EnlaceSitio
								href={hrefDeRuta(n.ruta)}
								aria-current={rutaActual === n.ruta ? "page" : undefined}
								title={n.titulo.length > MAX_CARACTERES ? n.titulo : undefined}
								className={claseItem(dentroDe(n, rutaActual))}
							>
								{recortar(n.titulo)}
							</EnlaceSitio>
						) : (
							<>
								<button
									type="button"
									aria-expanded={abierto === i}
									aria-controls={`submenu-${n.id}`}
									title={n.titulo.length > MAX_CARACTERES ? n.titulo : undefined}
									onClick={() => setAbierto(abierto === i ? null : i)}
									className={cn(claseItem(dentroDe(n, rutaActual)), "cursor-pointer")}
								>
									{recortar(n.titulo)}
									<ChevronDown
										className={cn("size-4 transition-transform", abierto === i && "rotate-180")}
										aria-hidden="true"
									/>
								</button>
								{abierto === i && (
									<div
										id={`submenu-${n.id}`}
										className="bg-popover text-popover-foreground border-border absolute start-0 top-full z-50 mt-2 w-80 rounded-xl border p-2 shadow-lg"
									>
										<EnlaceSitio
											href={hrefDeRuta(n.ruta)}
											className="hover:bg-accent text-primary-accent flex items-center justify-between rounded-lg px-3 py-2.5 font-semibold"
										>
											{n.titulo}
											<span className="text-muted-foreground text-xs font-medium">Ver sección</span>
										</EnlaceSitio>
										<ul className="border-border mt-1 border-t pt-1">
											{n.hijos.map((h) => (
												<li key={h.id}>
													<EnlaceSitio
														href={hrefDeRuta(h.ruta)}
														aria-current={rutaActual === h.ruta ? "page" : undefined}
														className="hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:text-primary-accent block rounded-lg px-3 py-2 text-sm font-medium"
													>
														{h.titulo}
													</EnlaceSitio>
													{h.hijos.length > 0 && (
														<ul className="border-border ms-4 border-s ps-2">
															{h.hijos.map((nieto) => (
																<li key={nieto.id}>
																	<EnlaceSitio
																		href={hrefDeRuta(nieto.ruta)}
																		className="hover:bg-accent text-muted-foreground block rounded-lg px-3 py-1.5 text-sm"
																	>
																		{nieto.titulo}
																	</EnlaceSitio>
																</li>
															))}
														</ul>
													)}
												</li>
											))}
										</ul>
									</div>
								)}
							</>
						)}
					</li>
				))}
			</ul>
		</nav>
	)
}

export function BotonBuscar() {
	return (
		<Button asChild variant="ghost" size="icon" aria-label="Buscar en el sitio">
			<EnlaceSitio href="/buscar">
				<Search className="size-4" aria-hidden="true" />
			</EnlaceSitio>
		</Button>
	)
}

export function MenuMovil() {
	const { data } = useSitioPublico()
	const rutaActual = rutaDePath(useRouterState({ select: (s) => s.location.pathname }))
	const [abierto, setAbierto] = useState(false)

	useEffect(() => setAbierto(false), [rutaActual])
	useEffect(() => {
		document.body.style.overflow = abierto ? "hidden" : ""
		if (!abierto) return
		const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false)
		document.addEventListener("keydown", esc)
		return () => {
			document.removeEventListener("keydown", esc)
			document.body.style.overflow = ""
		}
	}, [abierto])

	const menu = data?.menu ?? []
	if (menu.length === 0) return null

	return (
		<div className="xl:hidden">
			<Button
				variant="ghost"
				size="icon"
				aria-expanded={abierto}
				aria-controls="menu-movil"
				aria-label="Abrir menú"
				onClick={() => setAbierto(true)}
			>
				<Menu className="size-5" aria-hidden="true" />
			</Button>
			{/* Por portal: el encabezado tiene `backdrop-blur`, que vuelve a cualquier hijo `fixed`
			    relativo al encabezado en lugar de a la ventana. */}
			{abierto &&
				createPortal(
					<div
						id="menu-movil"
						role="dialog"
						aria-modal="true"
						aria-label="Menú del sitio"
						className="fixed inset-0 z-50"
					>
						<button
							type="button"
							aria-label="Cerrar menú"
							tabIndex={-1}
							className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
							onClick={() => setAbierto(false)}
						/>
						<div className="bg-background border-border absolute inset-y-2 end-2 flex w-[min(22rem,calc(100%-1rem))] flex-col rounded-xl border shadow-xl">
							<div className="flex items-center justify-between gap-3 px-4 py-3">
								<span className="font-semibold">
									Red<span className="text-primary-accent">Vida</span>
								</span>
								<Button
									variant="ghost"
									size="icon"
									onClick={() => setAbierto(false)}
									aria-label="Cerrar menú"
									autoFocus
								>
									<X className="size-5" aria-hidden="true" />
								</Button>
							</div>
							<nav
								aria-label="Menú principal"
								className="border-border flex-1 overflow-y-auto border-t px-2 py-2"
							>
								<ArbolMovil nodos={menu} rutaActual={rutaActual} />
							</nav>
							<div className="border-border grid gap-2 border-t p-3">
								<Button asChild variant="outline">
									<EnlaceSitio href="/buscar">
										<Search className="size-4" aria-hidden="true" /> Buscar en el sitio
									</EnlaceSitio>
								</Button>
							</div>
						</div>
					</div>,
					document.body,
				)}
		</div>
	)
}

function ArbolMovil({
	nodos,
	rutaActual,
	nivel = 1,
}: {
	nodos: NodoMenu[]
	rutaActual: string
	nivel?: number
}) {
	return (
		<ul className={nivel > 1 ? "border-border ms-4 border-s ps-2" : ""}>
			{nodos.map((n) =>
				n.hijos.length === 0 ? (
					<li key={n.id}>
						<EnlaceSitio
							href={hrefDeRuta(n.ruta)}
							aria-current={rutaActual === n.ruta ? "page" : undefined}
							className="aria-[current=page]:bg-accent aria-[current=page]:text-primary-accent flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
						>
							{n.titulo}
						</EnlaceSitio>
					</li>
				) : (
					<li key={n.id}>
						<details open={dentroDe(n, rutaActual)} className="[&[open]>summary>svg]:rotate-180">
							<summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg px-3 text-base font-semibold">
								{n.titulo}
								<ChevronDown className="size-4 transition-transform" aria-hidden="true" />
							</summary>
							<ul className="border-border ms-4 border-s ps-2">
								<li>
									<EnlaceSitio
										href={hrefDeRuta(n.ruta)}
										className="text-primary-accent flex min-h-11 items-center rounded-lg px-3 text-base font-semibold"
									>
										Ir a {n.titulo}
									</EnlaceSitio>
								</li>
							</ul>
							<ArbolMovil nodos={n.hijos} rutaActual={rutaActual} nivel={nivel + 1} />
						</details>
					</li>
				),
			)}
		</ul>
	)
}
