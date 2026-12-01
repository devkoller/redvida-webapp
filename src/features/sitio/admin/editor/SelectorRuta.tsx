import { esRutaInterna } from "@redvida/bloques"
import { useState } from "react"

import {
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	cn,
} from "@/features/sitio/admin/compat/ui"

/**
 * Pantallas propias de RedVida que no viven en el constructor (el registro de donadores, el
 * aviso de privacidad…). Se enlazan con el destino `{ tipo: 'ruta' }` o, en el texto
 * enriquecido, con un href absoluto del mismo sitio (`/registro`). Ver `enlaces.ts` del paquete.
 */
export const PANTALLAS_REDVIDA: ReadonlyArray<{ ruta: string; nombre: string }> = [
	{ ruta: "/registro", nombre: "Registro de donadores" },
	{ ruta: "/registro/estatus", nombre: "Consultar el estatus del registro" },
	{ ruta: "/mi-cita", nombre: "Mi cita" },
	{ ruta: "/aviso-privacidad", nombre: "Aviso de privacidad" },
	{ ruta: "/derechos-arco", nombre: "Derechos ARCO" },
]

const OTRA = "__otra__"

/** Nombre legible de una ruta conocida (para el texto que se inserta en el editor). */
export function nombrePantalla(ruta: string): string | undefined {
	return PANTALLAS_REDVIDA.find((p) => p.ruta === ruta)?.nombre
}

/**
 * Elige una pantalla de RedVida del catálogo o, en "Otra dirección", escribe una ruta del mismo
 * sitio (`/registro#requisitos`). Se valida con `esRutaInterna`, la misma regla del servidor:
 * empieza con `/`, nunca con `//`, y solo lleva caracteres de ruta y un `#ancla` opcional.
 */
export function SelectorRuta({
	id,
	valor,
	onChange,
	error,
}: {
	id: string
	valor: string
	onChange: (ruta: string) => void
	/** Error externo (p. ej. "Elija una pantalla"); si no, se muestra el de formato. */
	error?: string
}) {
	const conocida = PANTALLAS_REDVIDA.some((p) => p.ruta === valor)
	// "Otra" se recuerda aunque el campo esté vacío, para no saltar de vuelta al catálogo.
	const [otra, setOtra] = useState(valor.length > 0 && !conocida)
	const eleccion = otra ? OTRA : conocida ? valor : ""
	const invalida = otra && valor.length > 0 && !esRutaInterna(valor)
	const mensaje = error ?? (invalida ? "Debe empezar con / (por ejemplo, /registro)." : undefined)

	return (
		<div className="space-y-2">
			<Label htmlFor={`${id}-pantalla`} className="sr-only">
				Pantalla de RedVida
			</Label>
			<Select
				value={eleccion}
				onValueChange={(v) => {
					if (v === OTRA) {
						setOtra(true)
						onChange(conocida ? "" : valor)
						return
					}
					setOtra(false)
					onChange(v)
				}}
			>
				<SelectTrigger id={`${id}-pantalla`} className="bg-card h-9 w-full">
					<SelectValue placeholder="Elija la pantalla" />
				</SelectTrigger>
				<SelectContent>
					{PANTALLAS_REDVIDA.map((p) => (
						<SelectItem key={p.ruta} value={p.ruta}>
							{p.nombre} — {p.ruta}
						</SelectItem>
					))}
					<SelectItem value={OTRA}>Otra dirección de RedVida…</SelectItem>
				</SelectContent>
			</Select>
			{otra && (
				<>
					<Label htmlFor={`${id}-ruta`} className="sr-only">
						Dirección dentro de RedVida
					</Label>
					<Input
						id={`${id}-ruta`}
						className="bg-card h-9 w-full font-mono"
						placeholder="/registro"
						maxLength={300}
						value={valor}
						aria-invalid={Boolean(mensaje) || undefined}
						onChange={(e) => onChange(e.target.value.trim())}
					/>
				</>
			)}
			<p className={cn("min-h-5 text-xs", mensaje ? "text-destructive" : "text-muted-foreground")}>
				{mensaje ?? "Se abre en la misma pestaña, dentro de RedVida."}
			</p>
		</div>
	)
}
