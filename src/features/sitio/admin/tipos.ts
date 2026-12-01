import type {
	ArchivoPublico,
	Bloque,
	ErrorValidacion,
	ExtensionArchivo,
	PaginaPublica,
} from "@redvida/bloques"

/**
 * Tipos de las respuestas de redvida-server › sitio (espejo de
 * `src/modules/sitio/sitio.types.ts` del backend). Portado de Micrositios de SIGMA.
 */

/** Permisos del RBAC de RedVida (ver `sitio.permissions.ts` del backend). */
export const PERMISO_VER = "cms:read"
export const PERMISO_EDITAR = "cms:write"
export const PERMISO_PUBLICAR = "cms:publish"
/** Configuración del sitio (nombre, contacto, pie, logo). En SIGMA era `.admin`. */
export const PERMISO_ADMIN = "cms:publish"

/** Prefijo de la API (relativo a `API_URL`, que ya trae `/v1`). */
export const BASE = "/sitio"
/** Prefijo de las pantallas del módulo en el panel. */
export const RUTA = "/admin/sitio"

export type RolSitio = "editor" | "publicador" | "administrador"
/** RedVida no tiene miembros: el backend deriva el rol de los permisos `cms:*`. */
export type MiRol = RolSitio | "admin"
export type EstadoSitio = "borrador" | "activo" | "inactivo"
export type EstadoPagina = "borrador" | "publicada" | "con_cambios" | "despublicada"

export interface Sitio {
	id: number
	clave: string
	nombre: string
	nombreCorto: string | null
	descripcion: string | null
	dominio: string | null
	tema: string
	logoArchivoId: number | null
	contactoCorreo: string | null
	contactoTelefono: string | null
	contactoDireccion: string | null
	pieTexto: string | null
	estado: EstadoSitio
	creadoPor: string
	createdAt: string | null
	updatedAt: string | null
	miRol: MiRol
	paginas: number
	paginasPublicadas: number
	archivos: number
}

export interface Miembro {
	id: number
	sitioId: number
	userId: number
	username: string
	nombre: string
	rol: RolSitio
	otorgadoPor: string
	createdAt: string | null
}

export interface Pagina {
	id: number
	sitioId: number
	padreId: number | null
	slug: string
	ruta: string
	tituloMenu: string
	orden: number
	enMenu: boolean
	esInicio: boolean
	/** RedVida: plantilla de página (`narrativa` = escena 3D, estructura fija); null = normal. */
	plantilla?: string | null
	estado: EstadoPagina
	versionBorradorId: number | null
	versionPublicadaId: number | null
	borradorNumero: number | null
	publicadaNumero: number | null
	publicadaEn: string | null
	publicadaPor: string | null
	creadaPor: string
	updatedAt: string | null
}

export interface VersionResumen {
	id: number
	paginaId: number
	numero: number
	titulo: string
	origen: "edicion" | "restauracion" | "importacion"
	restauradaDeId: number | null
	nota: string | null
	autor: string
	createdAt: string | null
	esBorrador: boolean
	esPublicada: boolean
}

export interface Version extends VersionResumen {
	descripcion: string | null
	/** RedVida (026): autor que se muestra, fecha de la nota (AAAA-MM-DD) y portada. */
	firma?: string | null
	fechaNota?: string | null
	imagenId?: number | null
	esquemaVersion: number
	bloques: Bloque[]
	erroresEsquema: ErrorValidacion[]
}

export interface DetallePagina {
	pagina: Pagina
	miRol: MiRol
	borrador: Version | null
	publicada: VersionResumen | null
	ancestros: Pagina[]
	avisos?: Array<{ tipo: string; mensaje: string }>
}

export interface Archivo {
	id: number
	sitioId: number
	sha256: string
	nombreOriginal: string
	nombreDescarga: string
	titulo: string
	descripcion: string | null
	mime: string
	extension: ExtensionArchivo
	bytes: number
	anio: number | null
	etiquetas: string[]
	altTexto: string | null
	ancho: number | null
	alto: number | null
	/** Solo PDF: en el sitio se ve en el visor, sin descargar ni imprimir. */
	soloLectura: boolean
	driveIdOrigen: string | null
	subidoPor: string
	createdAt: string | null
	updatedAt: string | null
	publico: boolean
	usos: number
}

export interface UsoArchivo {
	paginaId: number
	ruta: string
	tituloMenu: string
	enBorrador: boolean
	enPublicada: boolean
}

export interface ListaArchivos {
	total: number
	pagina: number
	porPagina: number
	elementos: Archivo[]
	anios: number[]
	etiquetas: string[]
}

export type ResultadoCarga =
	| { ok: true; nombre: string; duplicado: boolean; archivo: Archivo }
	| { ok: false; nombre: string; error: string }

export interface FirmaArchivos {
	sitioId: number
	exp: number
	firma: string
}

export interface VistaPrevia {
	pagina: PaginaPublica
	firma: FirmaArchivos
	erroresEsquema: ErrorValidacion[]
}

export interface Publicacion {
	id: number
	accion: "publicar" | "despublicar"
	motivo: string
	usuario: string
	fecha: string | null
	versionId: number | null
	versionNumero: number | null
}

/** Un Archivo de la biblioteca → el contrato que espera el renderer. */
export function aArchivoPublico(a: Archivo): ArchivoPublico {
	return {
		id: a.id,
		sha256: a.sha256,
		extension: a.extension,
		mime: a.mime,
		bytes: a.bytes,
		nombreDescarga: a.nombreDescarga,
		titulo: a.titulo,
		descripcion: a.descripcion,
		anio: a.anio,
		altTexto: a.altTexto,
		ancho: a.ancho,
		alto: a.alto,
		...(a.soloLectura ? { soloLectura: true } : {}),
	}
}

/** RedVida · administrador de noticias (GET /sitios/:id/noticias). */
export interface NoticiaResumen {
	id: number
	ruta: string
	titulo: string
	resumen: string | null
	firma: string | null
	fechaNota: string | null
	imagenId: number | null
	estado: EstadoPagina
	activa: boolean
	conCambios: boolean
	vacia: boolean
	vistas: number
	vistas30: number
	publicadaEn: string | null
	updatedAt: string | null
}

export interface ListaNoticias {
	total: number
	pagina: number
	porPagina: number
	/** La página «Noticias» (padre de todas); null si aún no existe. */
	seccion: { id: number; ruta: string; estado: EstadoPagina } | null
	elementos: NoticiaResumen[]
}
