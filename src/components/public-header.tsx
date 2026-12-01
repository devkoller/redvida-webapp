import { Link } from "@tanstack/react-router"
import { LayoutDashboard, Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider"
import { LOGO } from "@/lib/logos"
import { BotonBuscar, MenuEscritorio, MenuMovil } from "@/features/sitio/publico/MenuSitio"
import { useSessionStore } from "@/stores/sessionStore"

export function PublicHeader() {
	const { resolved, setTheme } = useTheme()
	// Solo dice si HAY una sesión guardada en este equipo, para decidir si se
	// muestra el botón de acceso al panel. No es una comprobación de seguridad:
	// esa la hace el propio panel al cargar (ver `route.tsx` de `/admin`), así
	// que un token vencido simplemente redirige a `/login` al llegar allá.
	const hayPanel = useSessionStore((estado) => !!estado.accessToken)
	return (
		<header className="border-border/60 bg-background/85 sticky top-0 z-40 border-b backdrop-blur">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
				<Link
					to="/"
					className="flex shrink-0 items-center gap-2.5"
					aria-label="RedVida, ir al inicio"
				>
					<img src={LOGO} alt="" aria-hidden className="size-9 shrink-0 object-contain" />
					<span className="text-base leading-tight font-semibold tracking-tight">
						Red<span className="text-primary-accent">Vida</span>
					</span>
				</Link>

				{/* El menú es el árbol de páginas publicadas del constructor (Contenido › Páginas del sitio). */}
				<div className="flex min-w-0 flex-1 justify-center">
					<MenuEscritorio />
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{/* En celular la búsqueda va dentro del panel del menú. */}
					<div className="max-xl:hidden">
						<BotonBuscar />
					</div>
					<Button
						variant="ghost"
						size="icon"
						onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}
						aria-label={resolved === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
					>
						{resolved === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
					</Button>

					{hayPanel && (
						<Button asChild variant="outline" className="hidden sm:inline-flex">
							<Link to="/admin">
								<LayoutDashboard className="size-4" aria-hidden="true" />
								Ir al panel
							</Link>
						</Button>
					)}

					<Button asChild>
						<Link to="/registro">Registrarme</Link>
					</Button>

					<MenuMovil />
				</div>
			</div>
		</header>
	)
}

export default PublicHeader
