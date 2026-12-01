import { useRouter } from "@tanstack/react-router"
import { ArrowRight, FileText, Search } from "lucide-react"
import { useEffect, useState } from "react"
import { etiquetaTipoArchivo, formatearBytes } from "@redvida/bloques"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { urlArchivo, useBusquedaSitio } from "./api"
import { Cabecera } from "./Cabecera"
import { EnlaceSitio } from "./EnlaceSitio"
import { ponerMeta } from "./meta"
import { hrefDeRuta } from "./navegacion"

/** Buscador: páginas (título y contenido) y documentos (título y nombre), sin distinguir acentos. */
export function Busqueda({ q }: { q: string }) {
	const router = useRouter()
	const [texto, setTexto] = useState(q)
	const { data: resultado, isFetching, isError } = useBusquedaSitio(q)

	useEffect(() => {
		ponerMeta("Buscar · RedVida")
	}, [])
	useEffect(() => setTexto(q), [q])

	const total = (resultado?.paginas.length ?? 0) + (resultado?.archivos.length ?? 0)
	const buscando = q.trim().length >= 2

	return (
		<div className="pb-16">
			<Cabecera titulo="Buscar en el sitio" migas={[]}>
				<form
					role="search"
					className="mt-6 flex max-w-2xl flex-wrap gap-2"
					onSubmit={(e) => {
						e.preventDefault()
						router.history.push(`/buscar?q=${encodeURIComponent(texto.trim())}`)
					}}
				>
					<label htmlFor="q" className="sr-only">
						Qué buscas
					</label>
					<div className="relative min-w-0 flex-1">
						<Search
							className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto size-5"
							aria-hidden="true"
						/>
						<Input
							id="q"
							type="search"
							autoFocus
							className="bg-background text-foreground h-11 ps-10"
							placeholder="Por ejemplo: requisitos, toma de muestra, aviso de privacidad"
							value={texto}
							onChange={(e) => setTexto(e.target.value)}
						/>
					</div>
					<Button type="submit" size="lg" variant="secondary" className="h-11">
						Buscar
					</Button>
				</form>
			</Cabecera>

			<div aria-live="polite" className="mx-auto min-h-24 max-w-6xl space-y-10 px-4 pt-10 sm:px-6">
				{buscando && isFetching && <p className="text-muted-foreground">Buscando…</p>}
				{isError && <p>No pudimos buscar. Inténtelo de nuevo en unos momentos.</p>}
				{resultado && !isFetching && total === 0 && (
					<p className="bg-muted text-muted-foreground rounded-xl px-5 py-4">
						No encontramos nada para “{q}”. Pruebe con otra palabra o revise la ortografía.
					</p>
				)}
				{resultado && resultado.paginas.length > 0 && (
					<section className="space-y-4">
						<h2 className="text-xl font-semibold">
							Páginas{" "}
							<span className="text-muted-foreground text-base font-normal">
								({resultado.paginas.length})
							</span>
						</h2>
						<ul className="grid gap-3 sm:grid-cols-2">
							{resultado.paginas.map((p) => (
								<li key={p.id}>
									<EnlaceSitio
										href={hrefDeRuta(p.ruta)}
										className="bg-card border-border/70 group flex h-full items-center gap-3 rounded-xl border px-5 py-4 transition-shadow hover:shadow-md"
									>
										<span className="min-w-0 flex-1">
											<span className="text-primary-accent block font-semibold">{p.titulo}</span>
											<span className="text-muted-foreground block truncate text-sm">
												/{p.ruta}
											</span>
										</span>
										<ArrowRight
											className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-0.5"
											aria-hidden="true"
										/>
									</EnlaceSitio>
								</li>
							))}
						</ul>
					</section>
				)}
				{resultado && resultado.archivos.length > 0 && (
					<section className="space-y-4">
						<h2 className="text-xl font-semibold">
							Documentos{" "}
							<span className="text-muted-foreground text-base font-normal">
								({resultado.archivos.length})
							</span>
						</h2>
						<ul className="bg-card border-border/70 divide-border divide-y overflow-hidden rounded-xl border">
							{resultado.archivos.map((a) => (
								<li key={a.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
									<span className="bg-accent text-primary-accent flex size-11 shrink-0 items-center justify-center rounded-lg">
										<FileText className="size-5" aria-hidden="true" />
									</span>
									<div className="min-w-0 flex-1">
										<a
											href={urlArchivo(a)}
											target="_blank"
											rel="noopener noreferrer"
											className="text-primary-accent block font-semibold hover:underline"
										>
											{a.titulo}
											<span className="sr-only"> (se abre en otra pestaña)</span>
										</a>
										<span className="text-muted-foreground block text-sm">
											{[etiquetaTipoArchivo(a.extension), formatearBytes(a.bytes), a.anio]
												.filter(Boolean)
												.join(" · ")}
											{a.paginaRuta !== null && a.paginaRuta !== undefined && (
												<>
													{" · en "}
													<EnlaceSitio
														href={hrefDeRuta(a.paginaRuta)}
														className="underline underline-offset-2"
													>
														/{a.paginaRuta}
													</EnlaceSitio>
												</>
											)}
										</span>
									</div>
									{!a.soloLectura && (
										<Button asChild variant="outline" size="sm">
											<a href={urlArchivo(a, "descargar")} download={a.nombreDescarga}>
												Descargar
											</a>
										</Button>
									)}
								</li>
							))}
						</ul>
					</section>
				)}
			</div>
		</div>
	)
}
