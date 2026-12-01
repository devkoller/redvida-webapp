import { useState } from "react"
import {
	Button,
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	Input,
	Skeleton,
	Textarea,
	toast,
} from "@/features/sitio/admin/compat/ui"
import { useSigmaNavigate, useSigmaParams } from "@/features/sitio/admin/compat/sdk"
import { Loader2, Pencil } from "lucide-react"
import {
	DataItem,
	DataList,
	Field,
	FormGrid,
	BackLink,
	PageHeader,
	PageShell,
	ErrorState,
} from "@/features/sitio/admin/compat/layout"
import { fecha, mensajeError, urlArchivo } from "@/features/sitio/admin/formato"
import { EstadoSitioBadge } from "@/features/sitio/admin/Insignias"
import { usePuede } from "@/features/sitio/admin/permisos"
import { SitioEncabezado, useSitio } from "@/features/sitio/admin/SitioEncabezado"
import { BibliotecaDialog } from "@/features/sitio/admin/BibliotecaDialog"
import { BASE, RUTA, type Sitio } from "@/features/sitio/admin/tipos"
import { useFirma } from "@/features/sitio/admin/usarFirma"
import { usePost } from "@/features/sitio/admin/compat/hooks"

/**
 * Pestaña "Configuración", en SOLO LECTURA (§5.7). Editar es una ruta propia. El estado y el
 * dominio del sitio no se administran aquí (RedVida tiene un solo sitio, siempre en línea), y
 * tampoco hay "resincronizar archivos públicos": el sitio público lee la biblioteca directo.
 */
export function SitioConfiguracion() {
	const sitioId = Number(useSigmaParams().sitioId)
	const navigate = useSigmaNavigate()
	const { response, error, refetch } = useSitio(sitioId)
	const sitio = response?.data
	const puede = usePuede(sitio?.miRol)
	const firma = useFirma(sitioId)

	return (
		<PageShell>
			<SitioEncabezado
				sitio={sitio}
				sitioId={sitioId}
				pestana="configuracion"
				actions={
					puede.administrar && (
						<Button variant="outline" onClick={() => navigate(`${RUTA}/configuracion/editar`)}>
							<Pencil className="size-4" /> Editar
						</Button>
					)
				}
			/>
			{error ? (
				<Card>
					<CardContent>
						<ErrorState error={error} onRetry={refetch} />
					</CardContent>
				</Card>
			) : !sitio ? (
				<Skeleton className="h-80 w-full" />
			) : (
				<div className="grid gap-4 lg:grid-cols-3">
					<Card className="lg:col-span-2">
						<CardHeader>
							<CardTitle className="text-base">Datos del sitio</CardTitle>
						</CardHeader>
						<CardContent>
							<DataList>
								<DataItem label="Nombre" span={6} value={sitio.nombre} />
								<DataItem label="Nombre corto" span={3} value={sitio.nombreCorto} />
								<DataItem label="Clave" span={3} mono value={sitio.clave} />
								<DataItem label="Descripción para buscadores" span={12} value={sitio.descripcion} />
								<DataItem label="Correo de contacto" span={6} value={sitio.contactoCorreo} />
								<DataItem label="Teléfono de contacto" span={6} value={sitio.contactoTelefono} />
								<DataItem label="Dirección" span={12} value={sitio.contactoDireccion} />
								<DataItem
									label="Texto del pie de página"
									span={12}
									value={
										sitio.pieTexto && <span className="whitespace-pre-wrap">{sitio.pieTexto}</span>
									}
								/>
								<DataItem
									label="Logo"
									span={12}
									value={
										sitio.logoArchivoId && firma ? (
											<img
												src={urlArchivo(firma, sitio.logoArchivoId)}
												alt="Logo del sitio"
												className="bg-muted h-16 w-auto rounded-md border object-contain"
											/>
										) : null
									}
								/>
							</DataList>
						</CardContent>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle className="text-base">Publicación</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<DataList>
								<DataItem
									label="Estado"
									span={12}
									value={<EstadoSitioBadge estado={sitio.estado} />}
								/>
								<DataItem label="Dominio" span={12} value={sitio.dominio} />
								<DataItem
									label="Creado"
									span={12}
									value={`${fecha(sitio.createdAt, false)} · ${sitio.creadoPor}`}
								/>
							</DataList>
						</CardContent>
					</Card>
				</div>
			)}
		</PageShell>
	)
}

/** Plantilla C (§5.4): edición de los datos del sitio, en ruta propia. */
export function SitioConfiguracionEditar() {
	const sitioId = Number(useSigmaParams().sitioId)
	const { response, error, refetch } = useSitio(sitioId)
	const sitio = response?.data
	if (error) {
		return (
			<PageShell width="narrow">
				<PageHeader
					breadcrumb={<BackLink to={`${RUTA}/configuracion`}>Configuración</BackLink>}
					title="Editar sitio"
				/>
				<ErrorState error={error} onRetry={refetch} />
			</PageShell>
		)
	}
	if (!sitio) {
		return (
			<PageShell width="narrow">
				<PageHeader
					breadcrumb={<BackLink to={`${RUTA}/configuracion`}>Configuración</BackLink>}
					title="Editar sitio"
				/>
				<Skeleton className="h-96 w-full" />
			</PageShell>
		)
	}
	return <FormularioSitio sitio={sitio} />
}

function FormularioSitio({ sitio }: { sitio: Sitio }) {
	const navigate = useSigmaNavigate()
	const firma = useFirma(sitio.id)
	const { execute, loading } = usePost()
	const [v, setV] = useState({
		nombre: sitio.nombre,
		nombreCorto: sitio.nombreCorto ?? "",
		descripcion: sitio.descripcion ?? "",
		contactoCorreo: sitio.contactoCorreo ?? "",
		contactoTelefono: sitio.contactoTelefono ?? "",
		contactoDireccion: sitio.contactoDireccion ?? "",
		pieTexto: sitio.pieTexto ?? "",
		logoArchivoId: sitio.logoArchivoId,
	})
	const [errores, setErrores] = useState<Record<string, string>>({})
	const [logoAbierto, setLogoAbierto] = useState(false)
	const volver = () => navigate(`${RUTA}/configuracion`)
	const campo = (k: keyof typeof v) => (e: { target: { value: string } }) =>
		setV((x) => ({ ...x, [k]: e.target.value }))

	async function guardar(e: React.FormEvent) {
		e.preventDefault()
		const res = await execute({
			url: `${BASE}/sitios/${sitio.id}`,
			method: "put",
			body: { ...v, tema: "redvida" },
		})
		if (res.ok) {
			toast.success("Configuración guardada.")
			volver()
			return
		}
		setErrores((res.detalle as Record<string, string> | undefined) ?? {})
		toast.error(mensajeError(res))
	}

	return (
		<PageShell width="narrow">
			<PageHeader
				breadcrumb={<BackLink to={`${RUTA}/configuracion`}>Configuración</BackLink>}
				title={`Editar ${sitio.nombre}`}
				description="Los cambios se ven en el sitio al guardar: estos datos no pasan por borrador."
			/>
			<form onSubmit={guardar} className="space-y-6">
				<Card>
					<CardHeader>
						<CardTitle className="text-base">Identidad</CardTitle>
					</CardHeader>
					<CardContent>
						<FormGrid>
							<Field label="Nombre" span={6} required error={errores.nombre} htmlFor="cfg-nombre">
								<Input
									id="cfg-nombre"
									className="bg-card h-9 w-full"
									maxLength={200}
									value={v.nombre}
									onChange={campo("nombre")}
								/>
							</Field>
							<Field label="Nombre corto" span={3} error={errores.nombreCorto} htmlFor="cfg-corto">
								<Input
									id="cfg-corto"
									className="bg-card h-9 w-full"
									maxLength={50}
									value={v.nombreCorto}
									onChange={campo("nombreCorto")}
								/>
							</Field>
							<Field
								label="Descripción para buscadores"
								span={12}
								error={errores.descripcion}
								hint="Una o dos frases. Aparece en Google bajo el nombre."
								htmlFor="cfg-desc"
							>
								<Textarea
									id="cfg-desc"
									rows={2}
									className="bg-card w-full"
									maxLength={500}
									value={v.descripcion}
									onChange={campo("descripcion")}
								/>
							</Field>
							<Field label="Logo" span={12} error={errores.logoArchivoId}>
								<div className="flex items-center gap-3">
									{v.logoArchivoId && firma ? (
										<img
											src={urlArchivo(firma, v.logoArchivoId)}
											alt=""
											className="bg-muted size-16 rounded-md border object-contain"
										/>
									) : (
										<span className="bg-muted size-16 rounded-md border" aria-hidden="true" />
									)}
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => setLogoAbierto(true)}
									>
										{v.logoArchivoId ? "Cambiar logo" : "Elegir logo"}
									</Button>
									{v.logoArchivoId && (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => setV((x) => ({ ...x, logoArchivoId: null }))}
										>
											Quitar
										</Button>
									)}
								</div>
							</Field>
						</FormGrid>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle className="text-base">Contacto y pie de página</CardTitle>
					</CardHeader>
					<CardContent>
						<FormGrid>
							<Field label="Correo" span={6} error={errores.contactoCorreo} htmlFor="cfg-correo">
								<Input
									id="cfg-correo"
									type="email"
									className="bg-card h-9 w-full"
									maxLength={200}
									value={v.contactoCorreo}
									onChange={campo("contactoCorreo")}
								/>
							</Field>
							<Field
								label="Teléfono"
								span={6}
								error={errores.contactoTelefono}
								hint='Puede incluir "Ext."'
								htmlFor="cfg-tel"
							>
								<Input
									id="cfg-tel"
									type="tel"
									inputMode="tel"
									className="bg-card h-9 w-full"
									maxLength={100}
									value={v.contactoTelefono}
									onChange={campo("contactoTelefono")}
								/>
							</Field>
							<Field
								label="Dirección"
								span={12}
								error={errores.contactoDireccion}
								htmlFor="cfg-dir"
							>
								<Input
									id="cfg-dir"
									className="bg-card h-9 w-full"
									maxLength={300}
									value={v.contactoDireccion}
									onChange={campo("contactoDireccion")}
								/>
							</Field>
							<Field
								label="Texto del pie de página"
								span={12}
								error={errores.pieTexto}
								htmlFor="cfg-pie"
							>
								<Textarea
									id="cfg-pie"
									rows={3}
									className="bg-card w-full"
									maxLength={1000}
									value={v.pieTexto}
									onChange={campo("pieTexto")}
								/>
							</Field>
						</FormGrid>
					</CardContent>
				</Card>
				<div className="flex justify-end gap-2">
					<Button type="button" variant="outline" onClick={volver}>
						Cancelar
					</Button>
					<Button type="submit" disabled={loading}>
						{loading && <Loader2 className="size-4 animate-spin" />}
						Guardar
					</Button>
				</div>
			</form>
			<BibliotecaDialog
				sitioId={sitio.id}
				firma={firma}
				open={logoAbierto}
				onOpenChange={setLogoAbierto}
				soloImagenes
				titulo="Logo del sitio"
				onElegir={([a]) => a && setV((x) => ({ ...x, logoArchivoId: a.id }))}
			/>
		</PageShell>
	)
}
