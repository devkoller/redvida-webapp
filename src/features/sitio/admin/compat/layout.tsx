import { AlertCircle, Lock } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

/**
 * Capa de compatibilidad con `components/layout/*` de SIGMA Administrativo. Las plantillas de
 * página (`PageShell`, `PageHeader`…) y `DataList` son las de RedVida; aquí solo se agregan las
 * piezas que allá tenían otra firma (`ErrorState` recibe el error, `EmptyState` lleva icono,
 * `TablaSkeleton` pinta filas de tabla) y las que RedVida no tiene (`Field`, `FormGrid`).
 */
export { BackLink, PageHeader, PageSection, PageShell } from "@/components/layout/Page"
export { DataItem, DataList } from "@/components/layout/DataList"

/** Rejilla de 12 columnas compartida por el formulario y la vista de lectura (DESIGN.md §7). */
const SPAN: Record<2 | 3 | 4 | 6 | 8 | 9 | 12, string> = {
	2: "sm:col-span-2",
	3: "sm:col-span-3",
	4: "sm:col-span-4",
	6: "sm:col-span-6",
	8: "sm:col-span-8",
	9: "sm:col-span-9",
	12: "sm:col-span-12",
}

/** Rejilla estándar de formulario. En móvil 1 columna; desde `sm`, 12. */
export function FormGrid({ children }: { children: ReactNode }) {
	return <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-12">{children}</div>
}

/**
 * Campo estándar: etiqueta arriba, control al 100% y **renglón de mensaje reservado** — sin
 * ese `min-h-5` el formulario brinca cada vez que aparece o desaparece un error (DESIGN.md §6).
 */
export function Field({
	label,
	required,
	error,
	hint,
	span = 6,
	htmlFor,
	children,
}: {
	label: string
	required?: boolean
	error?: string
	hint?: string
	span?: keyof typeof SPAN
	htmlFor?: string
	children: ReactNode
}) {
	return (
		<div className={cn("min-w-0 space-y-2", SPAN[span])}>
			<Label htmlFor={htmlFor} className="text-sm font-medium">
				{label}
				{required && (
					<span className="text-destructive ms-0.5" aria-hidden="true">
						*
					</span>
				)}
			</Label>
			{children}
			<p
				className={cn("min-h-5 text-xs", error ? "text-destructive" : "text-muted-foreground")}
				{...(error ? { "data-field-error": "" } : {})}
			>
				{error ?? hint ?? ""}
			</p>
		</div>
	)
}

/** Esqueleto con la forma final de la tabla. Nunca dejar la pantalla en blanco al cargar. */
export function TablaSkeleton({ rows = 6, cols }: { rows?: number; cols: number }) {
	return (
		<>
			{Array.from({ length: rows }, (_, fila) => (
				<TableRow key={fila} className="h-12" aria-hidden="true">
					{Array.from({ length: cols }, (_, columna) => (
						<TableCell key={columna}>
							<Skeleton className="h-4 w-full" />
						</TableCell>
					))}
				</TableRow>
			))}
		</>
	)
}

/** Vacío: qué es esto y cómo empezar. No un renglón que diga "sin datos". */
export function EmptyState({
	icon,
	title,
	description,
	action,
}: {
	icon?: ReactNode
	title: string
	description?: string
	action?: ReactNode
}) {
	return (
		<div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
			{icon && (
				<div className="text-muted-foreground" aria-hidden="true">
					{icon}
				</div>
			)}
			<div className="space-y-1">
				<p className="text-sm font-medium">{title}</p>
				{description && <p className="text-muted-foreground text-xs">{description}</p>}
			</div>
			{action}
		</div>
	)
}

/**
 * Error: qué falló y qué puede hacer la persona, nunca el mensaje crudo del servidor
 * (DESIGN.md §11). El 403 se distingue porque su salida no es "reintentar", es pedir el permiso.
 */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
	const status = leerStatus(error)
	const esPermiso = status === 403
	const noExiste = status === 404
	const Icono = esPermiso ? Lock : AlertCircle
	return (
		<div role="alert" className="flex flex-col items-center justify-center gap-3 py-12 text-center">
			<Icono
				className={cn("size-10", esPermiso ? "text-muted-foreground" : "text-destructive")}
				strokeWidth={1.5}
				aria-hidden="true"
			/>
			<div className="space-y-1">
				<p className="text-sm font-medium">
					{esPermiso
						? "No tiene permiso para consultar esta información"
						: noExiste
							? "No encontramos lo que busca"
							: "No pudimos cargar la información."}
				</p>
				<p className="text-muted-foreground text-xs">
					{esPermiso
						? "Solicite el ajuste a la persona responsable del registro."
						: noExiste
							? "Pudo haberse eliminado. Regrese al listado e inténtelo de nuevo."
							: "Revise su conexión e inténtelo de nuevo."}
				</p>
			</div>
			{!esPermiso && !noExiste && onRetry && (
				<Button size="sm" variant="outline" onClick={() => onRetry()}>
					Reintentar
				</Button>
			)}
		</div>
	)
}

function leerStatus(error: unknown): number | null {
	if (error && typeof error === "object" && "status" in error) {
		const status = Number((error as { status: unknown }).status)
		if (Number.isFinite(status)) return status
	}
	return null
}
