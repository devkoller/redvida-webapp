import { CircleAlert, CircleCheck, Clapperboard, Newspaper } from "lucide-react"
import { PLANTILLAS_PAGINA, esPlantillaPagina } from "@redvida/bloques"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

/**
 * Aviso de una página con plantilla (RedVida). La «Escena 3D» (`/mas-informacion`) pinta sus
 * bloques sobre la animación: el bloque 1 es la portada, el 2 el manifiesto… Aquí se dice qué
 * escena es cada bloque y si su tipo está donde debe; el servidor no deja guardar si no.
 */
export function AvisoPlantilla({
	plantilla,
	bloques,
}: {
	plantilla: string | null | undefined
	bloques?: ReadonlyArray<{ tipo: string }>
}) {
	if (!esPlantillaPagina(plantilla)) return null
	if (plantilla === "noticia") {
		const n = PLANTILLAS_PAGINA.noticia
		return (
			<Alert>
				<Newspaper className="size-4" />
				<AlertTitle>Plantilla «{n.nombre}»</AlertTitle>
				<AlertDescription>
					<p>{n.descripcion}</p>
				</AlertDescription>
			</Alert>
		)
	}
	const p = PLANTILLAS_PAGINA[plantilla]
	return (
		<Alert>
			<Clapperboard className="size-4" />
			<AlertTitle>Plantilla «{p.nombre}»</AlertTitle>
			<AlertDescription className="space-y-3">
				<p>
					{p.descripcion} La vista previa muestra los bloques sin la animación; para verlos sobre la
					escena, publique y abra la página.
				</p>
				{bloques && (
					<ol className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
						{p.escenas.map((e, i) => {
							const tipo = bloques[i]?.tipo
							const bien = tipo === e.tipo
							return (
								<li key={e.clave} className="flex items-start gap-2" title={e.ayuda}>
									{bien ? (
										<CircleCheck
											className="text-success mt-0.5 size-3.5 shrink-0"
											aria-label="Correcto"
										/>
									) : (
										<CircleAlert
											className="text-destructive mt-0.5 size-3.5 shrink-0"
											aria-label="Revisar"
										/>
									)}
									<span className={cn(!bien && "text-destructive")}>
										<span className="font-medium">
											{i + 1}. {e.etiqueta}
										</span>{" "}
										<span className="text-muted-foreground">
											({e.tipo}
											{!bien && `: hay ${tipo ?? "nada"}`})
										</span>
									</span>
								</li>
							)
						})}
						{bloques.length > p.escenas.length && (
							<li className="text-destructive sm:col-span-2">
								Sobran {bloques.length - p.escenas.length} bloque(s): quítelos antes de guardar.
							</li>
						)}
					</ol>
				)}
			</AlertDescription>
		</Alert>
	)
}
