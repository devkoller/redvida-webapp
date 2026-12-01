import { Check, Copy, Link2, Share2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { API_URL } from "@/api/config"
import { Button } from "@/components/ui/button"

/**
 * Compartir una página (las noticias, sobre todo). El enlace que se comparte NO es el de la
 * página: es el de la API (`/sitio/publico/compartir/<ruta>`), que entrega a Facebook, WhatsApp
 * o X las etiquetas Open Graph —título, descripción breve y portada— y a una persona la manda
 * de inmediato a la página. La SPA no puede darles esas etiquetas porque no ejecutan JavaScript.
 */
export function urlCompartir(ruta: string): string {
	return `${API_URL}/sitio/publico/compartir/${ruta.split("/").filter(Boolean).map(encodeURIComponent).join("/")}`
}

export function Compartir({
	ruta,
	titulo,
	descripcion,
}: {
	ruta: string
	titulo: string
	descripcion?: string | null
}) {
	const enlace = urlCompartir(ruta)
	const [copiado, setCopiado] = useState(false)
	const texto = encodeURIComponent(titulo)
	const destino = encodeURIComponent(enlace)
	const redes = [
		["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${destino}`],
		["WhatsApp", `https://wa.me/?text=${texto}%20${destino}`],
		["X", `https://x.com/intent/post?text=${texto}&url=${destino}`],
		["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${destino}`],
	] as const

	async function copiar(valor: string, mensaje: string) {
		try {
			await navigator.clipboard.writeText(valor)
			setCopiado(true)
			window.setTimeout(() => setCopiado(false), 2000)
			toast.success(mensaje)
		} catch {
			toast.error("No se pudo copiar. Seleccione el texto y cópielo a mano.")
		}
	}

	return (
		<aside aria-label="Compartir" className="bg-card border-border/70 mt-12 rounded-xl border p-5">
			<p className="flex items-center gap-2 text-sm font-semibold">
				<Share2 className="size-4" aria-hidden="true" /> Compartir
			</p>
			<div className="mt-3 flex flex-wrap gap-2">
				{typeof navigator !== "undefined" && "share" in navigator && (
					<Button
						size="sm"
						onClick={() =>
							navigator
								.share({ title: titulo, text: descripcion ?? undefined, url: enlace })
								.catch(() => undefined)
						}
					>
						<Share2 className="size-4" /> Compartir…
					</Button>
				)}
				{redes.map(([red, url]) => (
					<Button key={red} asChild size="sm" variant="outline">
						<a href={url} target="_blank" rel="noopener noreferrer">
							{red}
							<span className="sr-only"> (se abre en otra pestaña)</span>
						</a>
					</Button>
				))}
				<Button size="sm" variant="outline" onClick={() => copiar(enlace, "Enlace copiado.")}>
					{copiado ? <Check className="size-4" /> : <Link2 className="size-4" />} Copiar enlace
				</Button>
				{descripcion && (
					<Button
						size="sm"
						variant="ghost"
						onClick={() => copiar(`${descripcion}\n\n${enlace}`, "Descripción y enlace copiados.")}
					>
						<Copy className="size-4" /> Copiar texto para redes
					</Button>
				)}
			</div>
		</aside>
	)
}
