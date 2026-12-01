import { useState } from "react"
import {
	Button,
	Combobox,
	Input,
	Label,
	RadioGroup,
	RadioGroupItem,
} from "@/features/sitio/admin/compat/ui"
import { esUrlExterna, type Enlace } from "@redvida/bloques"
import { FileText, Paperclip } from "lucide-react"
import { BibliotecaDialog } from "../BibliotecaDialog"
import { useEditorContexto } from "./contexto"
import { SelectorRuta } from "./SelectorRuta"

type TipoEnlace = Enlace["tipo"]

const OPCIONES: Array<{ valor: TipoEnlace; texto: string }> = [
	{ valor: "pagina", texto: "Página del sitio" },
	{ valor: "ruta", texto: "Pantalla de RedVida" },
	{ valor: "archivo", texto: "Archivo" },
	{ valor: "externo", texto: "Dirección web" },
]

/**
 * A dónde lleva una tarjeta, un botón o una imagen. Las páginas y archivos del sitio se eligen
 * de su catálogo (§7.1: un catálogo nunca es texto libre) y se guardan por ID, así que
 * sobreviven a renombres. Solo lo externo se teclea, y solo se acepta http(s).
 *
 * RedVida agrega "Pantalla de RedVida" (`{ tipo: 'ruta', ruta: '/registro' }`): las pantallas
 * de la aplicación que no son páginas del constructor (registro, aviso de privacidad…).
 */
export function EnlaceEditor({
	id,
	valor,
	onChange,
}: {
	id: string
	valor: Partial<Enlace> | undefined
	onChange: (enlace: Enlace | Partial<Enlace>) => void
}) {
	const ctx = useEditorContexto()
	const [biblioteca, setBiblioteca] = useState(false)
	const tipo: TipoEnlace = valor?.tipo ?? "pagina"

	const archivoId = valor && "archivoId" in valor ? valor.archivoId : undefined
	const archivo = archivoId ? ctx.archivos[archivoId] : undefined
	const url = valor && "url" in valor ? (valor.url ?? "") : ""
	const ruta = valor && "ruta" in valor ? (valor.ruta ?? "") : ""
	const urlInvalida = tipo === "externo" && url.length > 0 && !esUrlExterna(url)

	return (
		<div className="space-y-3">
			<RadioGroup
				value={tipo}
				onValueChange={(v) => {
					const t = v as TipoEnlace
					onChange(
						t === "externo"
							? { tipo: "externo", url: "" }
							: t === "ruta"
								? { tipo: "ruta", ruta: "" }
								: t === "pagina"
									? { tipo: "pagina" }
									: { tipo: "archivo" },
					)
				}}
				className="flex flex-wrap gap-4"
				aria-label="Tipo de enlace"
			>
				{OPCIONES.map((o) => (
					<div key={o.valor} className="flex items-center gap-2">
						<RadioGroupItem value={o.valor} id={`${id}-${o.valor}`} />
						<Label htmlFor={`${id}-${o.valor}`} className="text-sm font-normal">
							{o.texto}
						</Label>
					</div>
				))}
			</RadioGroup>

			{tipo === "pagina" && (
				<Combobox
					options={ctx.paginasSitio.map((p) => ({
						value: String(p.id),
						label: `${p.tituloMenu} — /${p.ruta}`,
					}))}
					value={valor && "paginaId" in valor && valor.paginaId ? String(valor.paginaId) : ""}
					onValueChange={(v: string) => onChange({ tipo: "pagina", paginaId: Number(v) })}
					placeholder="Elija la página"
					searchPlaceholder="Buscar página…"
					emptyText="Ninguna página coincide"
				/>
			)}

			{tipo === "ruta" && (
				<SelectorRuta
					id={`${id}-ruta`}
					valor={ruta}
					onChange={(r) => onChange({ tipo: "ruta", ruta: r })}
				/>
			)}

			{tipo === "archivo" && (
				<div className="flex items-center gap-3">
					<Button type="button" variant="outline" onClick={() => setBiblioteca(true)}>
						<Paperclip className="size-4" /> {archivo ? "Cambiar archivo" : "Elegir archivo"}
					</Button>
					{archivo ? (
						<span className="flex min-w-0 items-center gap-2 text-sm">
							<FileText className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
							<span className="truncate" title={archivo.titulo}>
								{archivo.titulo}
							</span>
						</span>
					) : (
						<span className="text-muted-foreground text-xs">Ningún archivo elegido</span>
					)}
					<BibliotecaDialog
						sitioId={ctx.sitioId}
						firma={ctx.firma}
						open={biblioteca}
						onOpenChange={setBiblioteca}
						onElegir={([a]) => {
							if (!a) return
							ctx.registrarArchivos([a])
							onChange({ tipo: "archivo", archivoId: a.id })
						}}
					/>
				</div>
			)}

			{tipo === "externo" && (
				<div className="space-y-1">
					<Label htmlFor={`${id}-url`} className="sr-only">
						Dirección web
					</Label>
					<Input
						id={`${id}-url`}
						type="url"
						inputMode="url"
						className="bg-card h-9 w-full"
						placeholder="https://"
						maxLength={2000}
						value={url}
						aria-invalid={urlInvalida || undefined}
						onChange={(e) => onChange({ tipo: "externo", url: e.target.value })}
					/>
					<p
						className={
							urlInvalida
								? "text-destructive min-h-5 text-xs"
								: "text-muted-foreground min-h-5 text-xs"
						}
					>
						{urlInvalida ? "Debe empezar con https:// o http://" : "Se abre en otra pestaña."}
					</p>
				</div>
			)}
		</div>
	)
}
