import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

type Theme = "light" | "dark"

interface ThemeProviderState {
	theme: Theme
	setTheme: (theme: Theme) => void
	resolved: Theme
}

const ALMACEN = "redvida-theme"

const ThemeContext = createContext<ThemeProviderState>({
	theme: "dark",
	setTheme: () => undefined,
	resolved: "dark",
})

/** Lee la elección guardada. Cualquier otro valor (o ninguno) cae en oscuro. */
function temaGuardado(porOmision: Theme): Theme {
	try {
		return localStorage.getItem(ALMACEN) === "light" ? "light" : porOmision
	} catch {
		/* Safari en navegación privada lanza al tocar localStorage. */
		return porOmision
	}
}

/**
 * Claro u oscuro de la página.
 *
 * Por omisión siempre es **oscuro**, sin importar la preferencia del sistema
 * operativo. Quien cambia a claro con el botón del encabezado deja la elección
 * en `localStorage` y la conserva en sus siguientes visitas.
 *
 * La combinación de color (Limpia y médica) y el logotipo (Propuesta 2) ya no
 * son elegibles: la paleta va fija como `data-paleta="limpia"` en el `<html>`
 * de `index.html`, y el logo en `src/lib/logos.ts`.
 *
 * La clase se aplica al `<html>` y no a un contenedor, para que alcance también
 * a lo que se renderiza en portales: menús, diálogos y avisos quedan fuera del
 * árbol de la aplicación.
 */
export function ThemeProvider({
	children,
	defaultTheme = "dark",
}: {
	children: ReactNode
	defaultTheme?: Theme
}) {
	const [theme, setThemeState] = useState<Theme>(() => temaGuardado(defaultTheme))

	useEffect(() => {
		const root = window.document.documentElement
		root.classList.remove("light", "dark")
		root.classList.add(theme)
	}, [theme])

	const setTheme = (nuevo: Theme) => {
		try {
			localStorage.setItem(ALMACEN, nuevo)
		} catch {
			/* Sin localStorage la elección dura solo esta visita. */
		}
		setThemeState(nuevo)
	}

	return (
		<ThemeContext.Provider value={{ theme, setTheme, resolved: theme }}>
			{children}
		</ThemeContext.Provider>
	)
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext)
