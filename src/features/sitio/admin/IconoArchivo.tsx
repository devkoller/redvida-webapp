import { esImagen } from "@redvida/bloques"
import { FileSpreadsheet, FileText, FileType2, Presentation } from "lucide-react"
import { urlArchivo } from "./formato"
import type { Archivo, FirmaArchivos } from "./tipos"

/** Miniatura de imagen o ícono por tipo, en una caja de tamaño FIJO (§6.4). */
export function MiniaturaArchivo({
	archivo,
	firma,
	grande = false,
}: {
	archivo: Archivo
	firma: FirmaArchivos | null
	grande?: boolean
}) {
	const caja = grande ? "size-16" : "size-10"
	if (esImagen(archivo.extension) && firma) {
		return (
			<img
				src={urlArchivo(firma, archivo.id)}
				alt=""
				loading="lazy"
				className={`${caja} bg-muted shrink-0 rounded-md border object-cover`}
			/>
		)
	}
	const Icono =
		archivo.extension === "xlsx"
			? FileSpreadsheet
			: archivo.extension === "pptx"
				? Presentation
				: archivo.extension === "docx"
					? FileType2
					: FileText
	return (
		<span
			className={`${caja} bg-muted text-muted-foreground flex shrink-0 flex-col items-center justify-center rounded-md border`}
			aria-hidden="true"
		>
			<Icono className="size-4" />
			<span className="text-xs leading-none font-medium uppercase">{archivo.extension}</span>
		</span>
	)
}
