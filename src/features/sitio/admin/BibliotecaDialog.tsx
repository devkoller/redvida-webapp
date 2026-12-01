import { useEffect, useMemo, useState } from "react"
import {
	Button,
	Checkbox,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Skeleton,
} from "@/features/sitio/admin/compat/ui"
import { formatearBytes, etiquetaTipoArchivo } from "@redvida/bloques"
import { FolderOpen, Search } from "lucide-react"
import { useFetch } from "@/features/sitio/admin/compat/hooks"
import { MiniaturaArchivo } from "./IconoArchivo"
import { SubirArchivos } from "./SubirArchivos"
import { BASE, type Archivo, type FirmaArchivos, type ListaArchivos } from "./tipos"

/**
 * Selector de la biblioteca del sitio (§8.1: buscador/selector de registro → Dialog
 * `sm:max-w-2xl` con resultados de ALTO FIJO; lo único que scrollea son los resultados).
 * Permite subir ahí mismo lo que falte y lo deja marcado.
 */
export function BibliotecaDialog({
	sitioId,
	firma,
	open,
	onOpenChange,
	multiple = false,
	soloImagenes = false,
	soloPdf = false,
	titulo,
	onElegir,
}: {
	sitioId: number
	firma: FirmaArchivos | null
	open: boolean
	onOpenChange: (abierto: boolean) => void
	multiple?: boolean
	soloImagenes?: boolean
	/** Solo PDF (visor de PDF): la lista y lo que se sube ahí mismo. */
	soloPdf?: boolean
	titulo?: string
	onElegir: (archivos: Archivo[]) => void
}) {
	const [q, setQ] = useState("")
	const tipoFijo = soloImagenes ? "imagen" : soloPdf ? "pdf" : null
	const [tipo, setTipo] = useState<"todos" | "pdf" | "imagen" | "office">(tipoFijo ?? "todos")
	const [elegidos, setElegidos] = useState<Map<number, Archivo>>(new Map())

	useEffect(() => {
		if (open) {
			setElegidos(new Map())
			setQ("")
			setTipo(tipoFijo ?? "todos")
		}
	}, [open, tipoFijo])

	const { response, loading, refetch } = useFetch<{ data: ListaArchivos }>({
		url: `${BASE}/sitios/${sitioId}/archivos`,
		qs: { q: q || undefined, tipo: tipo === "todos" ? undefined : tipo, porPagina: 200 },
		enabled: open,
	})
	const archivos = useMemo(() => response?.data?.elementos ?? [], [response])

	function alternar(a: Archivo) {
		setElegidos((previo) => {
			const nuevo = new Map(multiple ? previo : [])
			if (previo.has(a.id)) nuevo.delete(a.id)
			else nuevo.set(a.id, a)
			return nuevo
		})
	}

	function confirmar() {
		onElegir([...elegidos.values()])
		onOpenChange(false)
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>
						{titulo ??
							(soloImagenes
								? "Elegir imagen"
								: soloPdf
									? "Elegir PDF"
									: multiple
										? "Elegir documentos"
										: "Elegir archivo")}
					</DialogTitle>
					<DialogDescription>
						Busque en la biblioteca del sitio o suba uno nuevo.{" "}
						{multiple ? "Puede marcar varios." : ""}
					</DialogDescription>
				</DialogHeader>

				<div className="flex flex-wrap items-end gap-3">
					<div className="min-w-0 flex-1 space-y-1">
						<Label htmlFor="biblioteca-buscar" className="text-muted-foreground text-xs">
							Buscar
						</Label>
						<div className="relative">
							<Search className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto size-4" />
							<Input
								id="biblioteca-buscar"
								type="search"
								className="bg-card h-9 w-full ps-9"
								placeholder="Título o nombre del archivo"
								value={q}
								onChange={(e) => setQ(e.target.value)}
							/>
						</div>
					</div>
					{!tipoFijo && (
						<div className="w-40 space-y-1">
							<Label className="text-muted-foreground text-xs">Tipo</Label>
							<Select value={tipo} onValueChange={(v) => setTipo(v as typeof tipo)}>
								<SelectTrigger className="bg-card h-9 w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="todos">Todos</SelectItem>
									<SelectItem value="pdf">PDF</SelectItem>
									<SelectItem value="office">Word, Excel, PowerPoint</SelectItem>
									<SelectItem value="imagen">Imágenes</SelectItem>
								</SelectContent>
							</Select>
						</div>
					)}
				</div>

				{/* Alto FIJO: vacío, cargando o con 200 resultados, el modal mide lo mismo (§6.2); en
            pantallas bajas se acota para que el pie con «Elegir» no se salga. */}
				<div className="h-[clamp(8rem,calc(100dvh-20rem),20rem)] overflow-y-auto rounded-md border">
					{loading && archivos.length === 0 ? (
						<ul className="divide-y">
							{Array.from({ length: 5 }, (_, i) => (
								<li key={i} className="flex items-center gap-3 px-3 py-2">
									<Skeleton className="size-10" />
									<Skeleton className="h-4 flex-1" />
								</li>
							))}
						</ul>
					) : archivos.length === 0 ? (
						<div className="flex h-full flex-col items-center justify-center gap-2 text-center">
							<FolderOpen className="text-muted-foreground size-10" strokeWidth={1.5} />
							<p className="text-sm font-medium">
								{q ? "Ningún archivo coincide" : "La biblioteca está vacía"}
							</p>
							<p className="text-muted-foreground text-xs">
								Suba el archivo con el botón de abajo.
							</p>
						</div>
					) : (
						<ul
							className="divide-y"
							role={multiple ? "group" : "radiogroup"}
							aria-label="Archivos de la biblioteca"
						>
							{archivos.map((a) => {
								const marcado = elegidos.has(a.id)
								return (
									<li key={a.id}>
										<label className="hover:bg-muted/50 flex cursor-pointer items-center gap-3 px-3 py-2">
											<Checkbox
												checked={marcado}
												onCheckedChange={() => alternar(a)}
												aria-label={`Elegir ${a.titulo}`}
											/>
											<MiniaturaArchivo archivo={a} firma={firma} />
											<span className="min-w-0 flex-1">
												<span className="block truncate text-sm" title={a.titulo}>
													{a.titulo}
												</span>
												<span className="text-muted-foreground block truncate text-xs">
													{[etiquetaTipoArchivo(a.extension), formatearBytes(a.bytes), a.anio]
														.filter(Boolean)
														.join(" · ")}
												</span>
											</span>
										</label>
									</li>
								)
							})}
						</ul>
					)}
				</div>

				<DialogFooter className="sm:justify-between">
					<SubirArchivos
						sitioId={sitioId}
						compacto
						onSubidos={(nuevos) => {
							void refetch()
							setElegidos((previo) => {
								const filtrados = soloImagenes
									? nuevos.filter((n) => n.mime.startsWith("image/"))
									: soloPdf
										? nuevos.filter((n) => n.extension === "pdf")
										: nuevos
								const base = multiple ? new Map(previo) : new Map<number, Archivo>()
								for (const n of multiple ? filtrados : filtrados.slice(0, 1)) base.set(n.id, n)
								return base
							})
						}}
					/>
					<div className="flex items-center gap-2">
						{/* La cuenta va aparte y con ancho reservado: el botón no cambia de ancho (§6.3). */}
						{multiple && (
							<span
								className="text-muted-foreground w-24 text-right text-xs tabular-nums"
								aria-live="polite"
							>
								{elegidos.size > 0
									? `${elegidos.size} elegido${elegidos.size === 1 ? "" : "s"}`
									: ""}
							</span>
						)}
						<Button variant="outline" onClick={() => onOpenChange(false)}>
							Cancelar
						</Button>
						<Button onClick={confirmar} disabled={elegidos.size === 0}>
							Elegir
						</Button>
					</div>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
