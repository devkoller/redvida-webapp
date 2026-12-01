import { useQuery } from "@tanstack/react-query"
import axios from "axios"
import { Download, FileText, Printer } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { API_URL, ENDPOINTS } from "@/api/config"
import { ErrorState } from "@/components/layout/States"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { fechaLarga } from "../data/formato"

interface Props {
	codigoRegistro: string
	consentimiento: { id: string; version_documento: string; fecha_aceptacion: string }
}

/** Con `responseType: "blob"` el error también llega como blob: se lee su JSON. */
async function mensajeDeError(error: unknown): Promise<string | undefined> {
	if (!axios.isAxiosError(error)) return undefined
	const cuerpo = error.response?.data
	if (cuerpo instanceof Blob) {
		try {
			return JSON.parse(await cuerpo.text())?.message || undefined
		} catch {
			return undefined
		}
	}
	return undefined
}

/**
 * Consentimiento firmado en un visor, sin salir del panel. El PDF lo genera el
 * backend (texto aceptado, firma y evidencia) y se pide con la sesión del
 * panel: por eso no es un enlace, que no podría mandar la autorización.
 */
export function VisorConsentimiento({ codigoRegistro, consentimiento }: Props) {
	const [abierto, setAbierto] = useState(false)
	const marco = useRef<HTMLIFrameElement>(null)

	const { data, isPending, isError, error, refetch } = useQuery({
		queryKey: ["admin-consentimiento-pdf", codigoRegistro, consentimiento.id],
		queryFn: async () => {
			try {
				const { data } = await axios.get<Blob>(
					`${API_URL}${ENDPOINTS.consentimientoPdf(codigoRegistro, consentimiento.id)}`,
					{ responseType: "blob" },
				)
				return data
			} catch (causa) {
				throw new Error((await mensajeDeError(causa)) ?? "No fue posible generar el consentimiento.")
			}
		},
		enabled: abierto,
		// Lleva datos personales: no se conserva en caché al cerrar el visor.
		gcTime: 0,
		staleTime: 0,
		retry: false,
	})

	const [url, setUrl] = useState<string | null>(null)
	useEffect(() => {
		if (!data) return
		const nueva = URL.createObjectURL(new Blob([data], { type: "application/pdf" }))
		setUrl(nueva)
		return () => {
			URL.revokeObjectURL(nueva)
			setUrl(null)
		}
	}, [data])

	const nombreArchivo = `consentimiento-${codigoRegistro}-${consentimiento.version_documento}.pdf`

	const imprimir = () => {
		try {
			marco.current?.contentWindow?.focus()
			marco.current?.contentWindow?.print()
		} catch {
			// Algunos visores de PDF no exponen `print()`; queda la descarga.
		}
	}

	return (
		<>
			<Button variant="outline" className="shrink-0" onClick={() => setAbierto(true)}>
				<FileText className="size-4" />
				Ver consentimiento
			</Button>

			<Dialog open={abierto} onOpenChange={setAbierto}>
				<DialogContent className="flex h-[92dvh] max-w-[calc(100%-1rem)] flex-col gap-3 p-4 sm:max-w-5xl sm:p-6">
					<DialogHeader className="pr-8">
						<DialogTitle>Consentimiento informado · Versión {consentimiento.version_documento}</DialogTitle>
						<DialogDescription>
							Firmado el {fechaLarga(consentimiento.fecha_aceptacion)}. Incluye el texto aceptado, la firma
							y la evidencia de la aceptación.
						</DialogDescription>
					</DialogHeader>

					<div className="bg-muted/40 min-h-0 flex-1 overflow-hidden rounded-md border">
						{isError ? (
							<div className="flex h-full items-center justify-center p-6">
								<ErrorState
									title="No se pudo mostrar el consentimiento"
									description={error instanceof Error ? error.message : undefined}
									onRetry={() => refetch()}
								/>
							</div>
						) : isPending || !url ? (
							<div className="space-y-3 p-6" aria-busy="true" aria-label="Generando el documento">
								<Skeleton className="h-16 w-full" />
								<Skeleton className="h-4 w-3/4" />
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-5/6" />
								<Skeleton className="h-4 w-2/3" />
							</div>
						) : (
							<iframe
								ref={marco}
								src={url}
								title={`Consentimiento informado de ${codigoRegistro}`}
								className="h-full w-full"
							/>
						)}
					</div>

					<DialogFooter className="gap-2 sm:justify-between">
						<p className="text-muted-foreground hidden self-center text-xs sm:block">
							Si el visor no carga en su dispositivo, descargue el archivo.
						</p>
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<Button variant="outline" onClick={imprimir} disabled={!url}>
								<Printer className="size-4" />
								Imprimir
							</Button>
							{url ? (
								<Button asChild>
									<a href={url} download={nombreArchivo}>
										<Download className="size-4" />
										Descargar PDF
									</a>
								</Button>
							) : (
								<Button disabled>
									<Download className="size-4" />
									Descargar PDF
								</Button>
							)}
						</div>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	)
}
