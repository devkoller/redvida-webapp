/** Título de la pestaña y meta description (lectores de pantalla, buscadores y al compartir). */
export function ponerMeta(titulo: string, descripcion?: string | null) {
	document.title = titulo
	if (descripcion === undefined) return
	let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
	if (!meta) {
		meta = document.createElement("meta")
		meta.name = "description"
		document.head.appendChild(meta)
	}
	meta.content = descripcion ?? ""
}

export function fechaLegible(iso: string | null | undefined): string | null {
	if (!iso) return null
	// Viene sin zona (hora local del servidor): `new Date` la toma como local.
	const fecha = new Date(iso)
	return Number.isNaN(fecha.getTime())
		? null
		: fecha.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })
}
