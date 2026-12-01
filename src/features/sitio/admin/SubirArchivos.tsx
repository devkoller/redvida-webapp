import { useRef, useState } from "react"
import { Button, Input, Label, toast } from "@/features/sitio/admin/compat/ui"
import { CircleAlert, CircleCheck, Copy, Loader2, Upload } from "lucide-react"
import { usePost } from "@/features/sitio/admin/compat/hooks"
import { mensajeError } from "./formato"
import { BASE, type Archivo, type ResultadoCarga } from "./tipos"

const ACEPTA = ".pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png,.webp"

/**
 * Carga de uno o varios archivos a la biblioteca del sitio. Cada archivo se resuelve por
 * separado (uno rechazado no tumba a los demás) y el resultado se lista abajo, con alto fijo
 * para que el contenedor no brinque (§6.2).
 *
 * El tipo lo decide el SERVIDOR por contenido; `accept` solo filtra el diálogo del navegador.
 */
export function SubirArchivos({
	sitioId,
	onSubidos,
	compacto = false,
}: {
	sitioId: number
	onSubidos: (archivos: Archivo[]) => void
	compacto?: boolean
}) {
	const entrada = useRef<HTMLInputElement>(null)
	const { execute, loading } = usePost()
	const [resultados, setResultados] = useState<ResultadoCarga[]>([])

	async function subir(lista: FileList | null) {
		if (!lista || lista.length === 0) return
		const datos = new FormData()
		for (const f of Array.from(lista)) datos.append("archivos", f)
		try {
			const res = await execute({
				url: `${BASE}/sitios/${sitioId}/archivos`,
				body: datos,
				hasFiles: true,
			})
			if (!res.ok && !Array.isArray(res.data)) {
				toast.error(mensajeError(res, "No se pudieron subir los archivos."))
				return
			}
			const lote = (res.data ?? []) as ResultadoCarga[]
			setResultados(lote)
			const buenos = lote.filter((r): r is Extract<ResultadoCarga, { ok: true }> => r.ok)
			const malos = lote.length - buenos.length
			if (buenos.length > 0) onSubidos(buenos.map((r) => r.archivo))
			if (malos === 0)
				toast.success(
					buenos.length === 1
						? "Archivo agregado a la biblioteca."
						: `${buenos.length} archivos agregados.`,
				)
			else toast.error(`${malos} archivo(s) no se pudieron subir. Revise el detalle.`)
		} catch {
			toast.error("No se pudieron subir los archivos. Revise su conexión.")
		} finally {
			if (entrada.current) entrada.current.value = ""
		}
	}

	return (
		<div className="space-y-3">
			<div className="flex flex-wrap items-center gap-3">
				<Label htmlFor={`subir-${sitioId}`} className="sr-only">
					Archivos a subir
				</Label>
				<Input
					ref={entrada}
					id={`subir-${sitioId}`}
					type="file"
					multiple
					accept={ACEPTA}
					className="hidden"
					onChange={(e) => subir(e.target.files)}
				/>
				<Button
					type="button"
					variant="outline"
					disabled={loading}
					onClick={() => entrada.current?.click()}
				>
					{loading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
					Subir archivos
				</Button>
				{!compacto && (
					<p className="text-muted-foreground text-xs">
						PDF, Word, Excel, PowerPoint, JPG, PNG o WebP. Si el archivo ya está en la biblioteca,
						se reutiliza.
					</p>
				)}
			</div>
			{/* Compacto (dentro de un modal): solo toasts, para que el modal no cambie de alto (§6.2). */}
			{!compacto && resultados.length > 0 && (
				<ul className="max-h-40 divide-y overflow-y-auto rounded-md border text-sm">
					{resultados.map((r, i) => (
						<li key={`${r.nombre}-${i}`} className="flex items-start gap-2 px-3 py-2">
							{!r.ok ? (
								<CircleAlert
									className="text-destructive mt-0.5 size-4 shrink-0"
									aria-hidden="true"
								/>
							) : r.duplicado ? (
								<Copy className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
							) : (
								<CircleCheck className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
							)}
							<div className="min-w-0">
								<p className="truncate" title={r.nombre}>
									{r.nombre}
								</p>
								<p className="text-muted-foreground text-xs">
									{!r.ok
										? r.error
										: r.duplicado
											? `Ya estaba en la biblioteca como "${r.archivo.titulo}".`
											: "Agregado."}
								</p>
							</div>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
