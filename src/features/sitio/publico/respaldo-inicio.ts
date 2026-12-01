import type { PaginaPublica } from "@redvida/bloques"

/**
 * Portada de respaldo, embebida en el bundle.
 *
 * **Fallback obligatorio (RV-7.5).** Si la API del sitio falla —está caída, la red se cortó,
 * todavía no hay una página de inicio publicada— `/` renderiza esto en vez de una página en
 * blanco: quien llega desde una campaña debe poder registrarse aunque el panel esté fuera de
 * servicio. Es lo indispensable para entender de qué se trata y llegar al registro.
 *
 * Se generó convirtiendo el respaldo del CMS anterior (`features/landing/data/tipos.ts`, ya retirado) con
 * `convertirBloquesCms` de redvida-server; se edita a mano si cambia el mensaje base. Sin
 * imágenes a propósito: no hay biblioteca que las sirva si la API está caída.
 */
export const PORTADA_RESPALDO: PaginaPublica = {
	id: 0,
	ruta: "",
	titulo: "RedVida",
	descripcion: null,
	publicadaEn: null,
	ancestros: [],
	bloques: [
		{
			id: "d23ed2ad20da4591",
			tipo: "hero",
			titulo: "Sé la coincidencia que alguien está esperando",
			subtitulo:
				"Un hisopo bucal y tres minutos pueden ser la única oportunidad de vida para una persona con leucemia. Gratuito · Voluntario · Puedes retirarte cuando quieras",
			alineacion: "izquierda",
			acciones: [
				{
					id: "613d1c3a93454024",
					texto: "Registrarme como donador",
					enlace: {
						tipo: "ruta",
						ruta: "/registro",
					},
				},
			],
		},
		{
			id: "827722be1d484683",
			tipo: "destacado",
			variante: "marca",
			icono: "corazon",
			titulo: "Tres minutos hoy. Una vida entera para alguien más.",
			texto: "Solo necesitas tu CURP y un correo electrónico.",
			boton: {
				texto: "Registrarme como donador",
				enlace: {
					tipo: "ruta",
					ruta: "/registro",
				},
			},
		},
	],
	archivos: {},
	paginas: {},
}
