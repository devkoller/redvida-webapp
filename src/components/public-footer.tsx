import { Link } from "@tanstack/react-router"

import { useSitioPublico } from "@/features/sitio/publico/api"
import { EnlaceSitio } from "@/features/sitio/publico/EnlaceSitio"
import { hrefDeRuta } from "@/features/sitio/publico/navegacion"
import { LOGO } from "@/lib/logos"

export function PublicFooter() {
	// Secciones y contacto salen del constructor (Contenido › Configuración del sitio). Si la API
	// no responde, el pie conserva lo fijo: registro y enlaces legales.
	const { data } = useSitioPublico()
	const secciones = (data?.menu ?? []).filter((n) => n.ruta !== "")
	const contacto = data?.sitio.contacto

	return (
		<footer id="contacto" className="border-border/60 bg-muted/30 mt-auto scroll-mt-20 border-t">
			<div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
				<div>
					<div className="flex items-center gap-2.5">
						<img src={LOGO} alt="" aria-hidden className="size-9 shrink-0 object-contain" />
						<span className="font-semibold tracking-tight">
							Red<span className="text-primary-accent">Vida</span>
						</span>
					</div>
					<p className="text-muted-foreground mt-3 max-w-xs text-sm leading-relaxed">
						{data?.sitio.descripcion ??
							"Registro Público de Donadores Voluntarios de Células Madre Hematopoyéticas."}
					</p>
					{contacto && (contacto.correo || contacto.telefono || contacto.direccion) && (
						<ul className="text-muted-foreground mt-4 space-y-1 text-sm">
							{contacto.correo && (
								<li>
									<a
										href={`mailto:${contacto.correo}`}
										className="hover:text-foreground transition-colors"
									>
										{contacto.correo}
									</a>
								</li>
							)}
							{contacto.telefono && <li>{contacto.telefono}</li>}
							{contacto.direccion && <li>{contacto.direccion}</li>}
						</ul>
					)}
					{data?.sitio.pieTexto && (
						<p className="text-muted-foreground mt-3 max-w-xs text-xs whitespace-pre-wrap">
							{data.sitio.pieTexto}
						</p>
					)}
				</div>

				<nav aria-label="Secciones del sitio">
					<h2 className="text-sm font-semibold">El sitio</h2>
					<ul className="text-muted-foreground mt-3 space-y-2 text-sm">
						{secciones.map((n) => (
							<li key={n.id}>
								<EnlaceSitio
									href={hrefDeRuta(n.ruta)}
									className="hover:text-foreground transition-colors"
								>
									{n.titulo}
								</EnlaceSitio>
							</li>
						))}
						<li>
							<Link
								to="/buscar"
								search={{ q: "" }}
								className="hover:text-foreground transition-colors"
							>
								Buscar
							</Link>
						</li>
					</ul>
				</nav>

				<nav aria-label="Enlaces del sitio">
					<h2 className="text-sm font-semibold">El registro</h2>
					<ul className="text-muted-foreground mt-3 space-y-2 text-sm">
						<li>
							<Link to="/registro" className="hover:text-foreground transition-colors">
								Registrarme
							</Link>
						</li>
						<li>
							<Link to="/registro/estatus" className="hover:text-foreground transition-colors">
								Consultar mi avance
							</Link>
						</li>
					</ul>
				</nav>

				<nav aria-label="Enlaces legales">
					<h2 className="text-sm font-semibold">Legal</h2>
					<ul className="text-muted-foreground mt-3 space-y-2 text-sm">
						<li>
							<a href="/aviso-privacidad" className="hover:text-foreground transition-colors">
								Aviso de privacidad
							</a>
						</li>
						<li>
							<a href="/derechos-arco" className="hover:text-foreground transition-colors">
								Derechos ARCO
							</a>
						</li>
					</ul>
					<p className="text-muted-foreground mt-4 text-xs leading-relaxed">
						La donación de células madre es <strong>voluntaria, altruista y gratuita</strong>. La
						Ley General de Salud prohíbe cualquier forma de lucro.
					</p>
				</nav>
			</div>

			<div className="border-border/60 border-t">
				<div className="text-muted-foreground mx-auto max-w-6xl px-4 py-5 text-xs sm:px-6">
					<p>© {new Date().getFullYear()} RedVida®. Todos los derechos reservados.</p>
				</div>
			</div>
		</footer>
	)
}

export default PublicFooter
