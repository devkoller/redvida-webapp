// Arnés de revisión del constructor de páginas SIN base de datos ni VPN (solo desarrollo).
//
// Portado de `sigma-administrativo/scripts/mock-cms.mjs`. Simula en http://localhost:4398:
//   - la sesión del panel (/v1/auth/login|refresh|perfil|logout): cualquier usuario y contraseña
//     entran con los permisos cms:read, cms:write y cms:publish;
//   - la API del constructor (/v1/sitio/...) en memoria, con el sobre de respuesta de RedVida
//     ({ label, message, status, data, cause }), y
//   - la API pública (/v1/sitio/publico/...) derivada de lo "publicado" en memoria.
// Valida los bloques con @redvida/bloques (dist), igual que la API real. Los datos de ejemplo
// (`mock-sitio.datos.json`) salen de convertir el guion de la landing y las preguntas frecuentes
// con el convertidor de la migración (`convertirBloquesCms`).
//
// Uso (Code tab: launch.json "redvida-mock-api" + "redvida-webapp-mock"), o a mano:
//   node scripts/mock-sitio.mjs
//   VITE_API_URL=http://localhost:4398/v1 pnpm dev --port 5184
//
// NUNCA apuntes un build de producción a esto: la sesión es falsa a propósito.
import http from 'node:http'
import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { extraerReferencias, PLANTILLAS, slugificar, validarBloques, validarEstructuraPlantilla } from '../../paquetes/bloques/dist/index.js'

const PUERTO = Number(process.env.PUERTO ?? 4398)
const B = '/v1/sitio'
const DATOS = JSON.parse(readFileSync(new URL('./mock-sitio.datos.json', import.meta.url), 'utf8'))
const ahora = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

// ── Binarios de relleno ──
function crc32(buf) { let c = ~0; for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1 } return ~c >>> 0 }
function png(w, h, [r, g, b]) {
  const filas = []
  for (let y = 0; y < h; y++) { const f = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { f[1 + x * 3] = r; f[2 + x * 3] = Math.round(g * (0.8 + 0.2 * y / h)); f[3 + x * 3] = b } filas.push(f) }
  const ch = (t, d) => { const tt = Buffer.from(t), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(Buffer.concat([tt, d]))); return Buffer.concat([l, tt, d, c]) }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ch('IHDR', ih), ch('IDAT', deflateSync(Buffer.concat(filas))), ch('IEND', Buffer.alloc(0))])
}
const pdf = (t) => Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 44>>stream\nBT /F1 18 Tf 72 720 Td (${t.replace(/[^\x20-\x7e]/g, '')}) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`, 'latin1')
const leerPublico = (nombre) => { try { return readFileSync(new URL(`../public/${nombre}`, import.meta.url)) } catch { return null } }

const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }

// ── Datos ──
const sitio = { id: 1, clave: 'redvida', nombre: 'RedVida', nombreCorto: 'RedVida', descripcion: 'Registro Público de Donadores Voluntarios de Células Madre Hematopoyéticas de Jalisco.', dominio: null, tema: 'redvida', logoArchivoId: null, contactoCorreo: 'contacto@redvidamx.mx', contactoTelefono: null, contactoDireccion: 'Guadalajara, Jalisco, México', pieTexto: null, estado: 'activo', creadoPor: 'migración 024', createdAt: '2026-11-21T09:00:00', updatedAt: '2026-11-21T09:00:00', miRol: 'administrador' }
const archivos = []
const binarios = new Map()
function archivo(titulo, nombre, ext, anio, datos, extra = {}) {
  const id = archivos.length + 1
  const buf = datos ?? pdf(titulo)
  const sha = createHash('sha256').update(buf).update(String(id)).digest('hex')
  binarios.set(id, { buf, mime: MIME[ext], nombre })
  archivos.push({ id, sitioId: 1, sha256: sha, nombreOriginal: nombre, nombreDescarga: nombre, titulo, descripcion: null, mime: MIME[ext], extension: ext, bytes: buf.length, anio, etiquetas: [], altTexto: null, ancho: null, alto: null, soloLectura: false, driveIdOrigen: null, subidoPor: 'admin', createdAt: `2026-11-21T10:${String(id).padStart(2, '0')}:00`, updatedAt: null, publico: false, usos: 0, ...extra })
  return id
}
const fotoHero = leerPublico('hero.png')
archivo('Portada de RedVida', 'hero.png', 'png', null, fotoHero ?? png(1200, 600, [123, 13, 30]), { altTexto: 'Persona sonriendo junto a un hisopo de muestra', ancho: 1200, alto: 800 })
const celulas = leerPublico('celulas.png')
archivo('Células madre hematopoyéticas', 'celulas.png', 'png', null, celulas ?? png(600, 400, [200, 60, 70]), { altTexto: 'Ilustración de células madre', ancho: 600, alto: 400 })
archivo('Aviso de privacidad integral 2026', 'aviso-privacidad-2026.pdf', 'pdf', 2026, null, { ancho: 612, alto: 792 })
archivo('Guía para la toma de muestra', 'guia-toma-de-muestra.pdf', 'pdf', 2026, null, { ancho: 612, alto: 792 })
archivo('Formato de solicitud ARCO', 'formato-arco.docx', 'docx', 2026, Buffer.from('PK\x03\x04[Content_Types].xml word/document.xml', 'latin1'))

let nid = 0
const id = () => `mk${++nid}`
const doc = (...c) => ({ type: 'doc', content: c })
const p = (t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })

const paginas = []
const versiones = []
const publicaciones = []
const vistas = new Map() // 'paginaId|AAAA-MM-DD' → número
const articulos = [] // publicaciones del equipo
function verVersionInicial(pid) { return versiones.find((v) => v.id === paginas[pid - 1].versionBorradorId) }
function pagina(tituloMenu, slug, padreId, bloques, estado = 'borrador', extra = {}) {
  const pid = paginas.length + 1
  const padre = paginas.find((x) => x.id === padreId)
  const ruta = padre ? `${padre.ruta}/${slug}` : slug
  const val = validarBloques(bloques)
  if (!val.ok) throw new Error(`Datos de ejemplo inválidos en ${slug}: ${JSON.stringify(val.errores.slice(0, 3))}`)
  const v = { id: versiones.length + 1, paginaId: pid, numero: 1, titulo: extra.titulo ?? tituloMenu, descripcion: extra.descripcion ?? null, firma: extra.firma ?? null, fechaNota: extra.fechaNota ?? null, imagenId: extra.imagenId ?? null, bloques: val.bloques, esquemaVersion: 1, origen: 'importacion', restauradaDeId: null, nota: 'Migrado del CMS anterior', autor: 'admin', createdAt: '2026-11-21T11:00:00' }
  versiones.push(v)
  const pub = estado === 'publicada'
  paginas.push({ id: pid, sitioId: 1, padreId: padreId ?? null, slug, ruta, tituloMenu, orden: pid * 10, enMenu: extra.enMenu ?? true, esInicio: pid === 1, plantilla: extra.plantilla ?? null, estado, versionBorradorId: v.id, versionPublicadaId: pub ? v.id : null, publicadaEn: pub ? '2026-11-21T12:00:00' : null, publicadaPor: pub ? 'admin' : null, creadaPor: 'admin', updatedAt: '2026-11-21T11:00:00' })
  if (pub) publicaciones.push({ id: publicaciones.length + 1, paginaId: pid, accion: 'publicar', motivo: 'Migración del CMS anterior al constructor de páginas', usuario: 'admin', fecha: '2026-11-21T12:00:00', versionId: v.id, versionNumero: 1 })
  return pid
}
pagina('Inicio', 'inicio', null, DATOS.inicio, 'publicada', { titulo: 'RedVida — Sé la coincidencia que alguien está esperando', descripcion: 'Regístrate como donador voluntario de células madre hematopoyéticas en Jalisco.' })
pagina('Preguntas', 'preguntas', null, DATOS.preguntas, 'publicada', { titulo: 'Preguntas frecuentes', descripcion: 'Dudas comunes sobre la donación de células madre.' })
const masInfo = pagina('Más información', 'mas-informacion', null, DATOS.narrativa, 'publicada', { titulo: 'Más información', descripcion: 'Qué es RedVida, cómo funciona el registro y cómo es donar.', plantilla: 'narrativa' })
// La dirección vieja de la landing narrativa redirige a la página nueva.
const redirecciones = new Map([['propuesta-1', masInfo]])
const quienes = pagina('Quiénes somos', 'quienes-somos', null, DATOS.quienesSomos, 'publicada', { titulo: 'Quiénes somos', descripcion: 'Qué es RedVida, por qué existe y las personas que lo hacen posible.' })
// Página propia de una persona, armada con el componente «Perfil de una persona» (foto: archivo 2).
{
  const perfil = PLANTILLAS.find((x) => x.id === 'perfil-persona').crear()
  perfil[0].columnas[0].bloques[0].imagen = { archivoId: 2 }
  const pid = pagina('Perfil de ejemplo', 'perfil-de-ejemplo', quienes, perfil, 'publicada', { titulo: 'Perfil de ejemplo', enMenu: false })
  // La segunda persona del equipo lleva a su página; las demás siguen abriendo la ventana.
  const v = verVersionInicial(quienes)
  v.bloques.find((b) => b.tipo === 'personas').elementos[1].enlace = { tipo: 'pagina', paginaId: pid }
}
const campanas = pagina('Campañas', 'campanas', null, [
  { id: id(), tipo: 'titulo', texto: 'Campañas de registro', subtitulo: 'Lleva RedVida a tu escuela, empresa o comunidad.' },
  { id: id(), tipo: 'texto', contenido: doc(p('Organizamos jornadas de registro con toma de muestra en sitio. Escríbenos y armamos la fecha contigo.')) },
], 'publicada')
pagina('Universidades 2026', 'universidades-2026', campanas, [
  { id: id(), tipo: 'cronologia', titulo: 'Calendario', elementos: [{ id: id(), fecha: 'Febrero', titulo: 'CUCS · UdeG' }, { id: id(), fecha: 'Marzo', titulo: 'ITESO' }] },
  { id: id(), tipo: 'documentos', titulo: 'Materiales', grupos: [{ id: id(), archivos: [{ archivoId: 4 }] }] },
], 'publicada')
pagina('Transparencia', 'transparencia', null, [
  { id: id(), tipo: 'pdf', titulo: 'Aviso de privacidad integral', archivo: { archivoId: 3 } },
], 'borrador')

// ── Noticias de ejemplo ──
{
  const listado = pagina('Noticias', 'noticias', null, [], 'publicada', { titulo: 'Noticias', descripcion: 'Noticias, boletines y actividades de RedVida.' })
  const vListado = versiones.find((v) => v.paginaId === listado)
  vListado.bloques = validarBloques([
    { id: id(), tipo: 'texto', contenido: doc(p('Noticias, boletines y actividades de RedVida.')) },
    { id: id(), tipo: 'noticias', origen: { paginaId: listado }, cantidad: 24 },
  ]).bloques
  const tonos = [[123, 13, 30], [18, 60, 74], [91, 42, 134]]
  const datos = [
    ['Jornada de registro en el Centro Universitario de Ciencias de la Salud', 'jornada-de-registro-cucs', '2026-11-18', 'Equipo RedVida', 'Más de 200 estudiantes se sumaron al registro en una sola mañana. (Ejemplo.)'],
    ['RedVida presenta su boletín trimestral', 'boletin-trimestral', '2026-11-05', 'Coordinación de comunicación', 'Cifras del registro, actividades y próximas jornadas. (Ejemplo.)'],
    ['Capacitación al personal de laboratorio en tipificación HLA', 'capacitacion-laboratorio-hla', '2026-10-22', 'Laboratorio de histocompatibilidad', 'El laboratorio actualizó sus procedimientos de alta resolución. (Ejemplo.)'],
  ]
  datos.forEach(([titulo, slug, fecha, firma, resumen], i) => {
    const portada = archivo(`Portada · ${titulo}`, `portada-${i + 1}.png`, 'png', null, png(1200, 630, tonos[i]), { altTexto: `Ilustración de ${titulo}`, ancho: 1200, alto: 630 })
    const enTexto = archivo('Imagen en el texto', `texto-${i + 1}.png`, 'png', null, png(800, 600, tonos[(i + 1) % 3]), { altTexto: 'Ilustración de ejemplo', ancho: 800, alto: 600 })
    const gal = [1, 2, 3].map((k) => archivo(`Galería ${k}`, `galeria-${i + 1}-${k}.png`, 'png', null, png(900, 600, tonos[(i + k) % 3]), { altTexto: `Galería ${k}`, ancho: 900, alto: 600 }))
    const pdfId = archivo(`Documento · ${titulo}`, `documento-${i + 1}.pdf`, 'pdf', 2026)
    pagina(titulo, slug, listado, [
      { id: id(), tipo: 'texto', contenido: doc(p('Texto de ejemplo de la noticia: aquí va lo que pasó, quiénes participaron y qué sigue.'), { type: 'image', attrs: { archivoId: enTexto, ancho: 'medio', alineacion: 'derecha', pie: 'Imagen dentro del texto' } }, p('Un segundo párrafo rodea la imagen a un lado.')) },
      { id: id(), tipo: 'galeria', titulo: 'Galería', modo: 'cuadricula', columnas: 3, elementos: gal.map((g, k) => ({ id: id(), imagen: { archivoId: g }, pie: `Imagen ${k + 1}` })) },
      { id: id(), tipo: 'documentos', titulo: 'Documentos', grupos: [{ id: id(), archivos: [{ archivoId: pdfId }] }] },
    ], 'publicada', { titulo, descripcion: resumen, firma, fechaNota: fecha, imagenId: portada, enMenu: false, plantilla: 'noticia' })
  })
}

// Publicaciones de ejemplo, ligadas al «Perfil de ejemplo».
{
  const perfil = paginas.find((x) => x.ruta === 'quienes-somos/perfil-de-ejemplo')
  const datos = [
    ['Registro de donadores no emparentados en el occidente de México (ejemplo)', 'Persona 2, Colaborador A', 'Revista de ejemplo de Hematología', 2026, 'articulo'],
    ['Tipificación HLA de alta resolución por NGS (ejemplo)', 'Persona 2, Persona 3', 'Revista de ejemplo de Inmunogenética', 2025, 'articulo'],
    ['Donación de células madre: lo que hay que saber (ejemplo)', 'Persona 2', 'Sitio de divulgación de ejemplo', 2025, 'divulgacion'],
    ['Campañas universitarias de registro (ponencia de ejemplo)', 'Colaborador C', 'Congreso de ejemplo', 2024, 'ponencia'],
  ]
  datos.forEach(([titulo, autores, medio, anio, tipo], i) => articulos.push({ id: i + 1, titulo, autores, medio, anio, tipo, url: `https://example.org/publicacion-${i + 1}`, doi: null, resumen: 'Resumen de ejemplo de la publicación.', visible: true, miembros: i < 3 ? [perfil.id] : [] }))
  const vPerfil = versiones.find((v) => v.id === perfil.versionPublicadaId)
  vPerfil.bloques = validarBloques([...vPerfil.bloques, { id: id(), tipo: 'publicaciones', titulo: 'Publicaciones', autor: { paginaId: perfil.id }, agrupar: 'ninguno' }]).bloques
  const pubPagina = pagina('Publicaciones', 'publicaciones', null, [], 'publicada', { titulo: 'Publicaciones', descripcion: 'Artículos, capítulos y ponencias del equipo.' })
  versiones.find((v) => v.paginaId === pubPagina).bloques = validarBloques([{ id: id(), tipo: 'publicaciones', mostrarResumen: true }]).bloques
}

// Vistas de ejemplo para las noticias.
paginas.filter((x) => x.plantilla === 'noticia').forEach((x, i) => vistas.set(`${x.id}|2026-11-20`, [128, 47, 9][i] ?? 3))

// ── Derivados ──
const verVersion = (vid) => versiones.find((v) => v.id === vid)
const enLinea = (pg) => pg.estado === 'publicada' || pg.estado === 'con_cambios'
function recalcularArchivos() {
  for (const a of archivos) {
    const usos = paginas.filter((pg) => [pg.versionBorradorId, pg.versionPublicadaId].some((vid) => vid && extraerReferencias(verVersion(vid).bloques).archivoIds.includes(a.id)))
    a.usos = usos.length
    a.publico = a.id === sitio.logoArchivoId || visibles().some((pg) => { const v = verVersion(pg.versionPublicadaId); return v.imagenId === a.id || extraerReferencias(v.bloques).archivoIds.includes(a.id) })
  }
}
const conNumeros = (pg) => ({ ...pg, borradorNumero: verVersion(pg.versionBorradorId)?.numero ?? null, publicadaNumero: pg.versionPublicadaId ? verVersion(pg.versionPublicadaId).numero : null })
const resumenVersion = (v, pg) => ({ id: v.id, paginaId: v.paginaId, numero: v.numero, titulo: v.titulo, origen: v.origen, restauradaDeId: v.restauradaDeId, nota: v.nota, autor: v.autor, createdAt: v.createdAt, esBorrador: pg.versionBorradorId === v.id, esPublicada: enLinea(pg) && pg.versionPublicadaId === v.id })
function ancestros(pg) { const r = []; let a = pg.padreId; while (a) { const x = paginas.find((y) => y.id === a); r.unshift(x); a = x.padreId } return r }
function detalle(pg) {
  const b = verVersion(pg.versionBorradorId)
  return { pagina: conNumeros(pg), miRol: 'administrador', borrador: { ...resumenVersion(b, pg), descripcion: b.descripcion, firma: b.firma ?? null, fechaNota: b.fechaNota ?? null, imagenId: b.imagenId ?? null, esquemaVersion: 1, bloques: b.bloques, erroresEsquema: [] }, publicada: pg.versionPublicadaId && pg.versionPublicadaId !== pg.versionBorradorId ? resumenVersion(verVersion(pg.versionPublicadaId), pg) : null, ancestros: ancestros(pg).map(conNumeros) }
}
const firma = () => ({ sitioId: 1, exp: Date.now() + 1800000, firma: 'demo' })
const archivoPublico = (a) => ({ id: a.id, sha256: a.sha256, extension: a.extension, mime: a.mime, bytes: a.bytes, nombreDescarga: a.nombreDescarga, titulo: a.titulo, descripcion: a.descripcion, anio: a.anio, altTexto: a.altTexto, ancho: a.ancho, alto: a.alto, ...(a.extension === 'pdf' && a.soloLectura ? { soloLectura: true } : {}) })
const rutaPublica = (pg) => (pg.esInicio ? '' : pg.ruta)
function origenesNoticias(bloques) {
  const ids = new Set()
  const recorrer = (lista) => lista.forEach((b) => { if (b.tipo === 'noticias') ids.add(b.origen.paginaId); if (b.tipo === 'seccion') b.columnas.forEach((c) => recorrer(c.bloques)) })
  recorrer(bloques)
  return [...ids]
}
function armarPagina(pg, v, ancestrosDe = ancestros(pg)) {
  const refs = extraerReferencias(v.bloques)
  const idsArchivos = [...refs.archivoIds, ...(v.imagenId ? [v.imagenId] : [])]
  const noticias = {}
  for (const origen of origenesNoticias(v.bloques)) {
    const fecha = (n) => verVersion(n.versionPublicadaId).fechaNota ?? (n.publicadaEn ?? '').slice(0, 10)
    noticias[origen] = visibles().filter((n) => n.padreId === origen && n.plantilla === 'noticia').sort((a, b) => fecha(b).localeCompare(fecha(a))).map((n) => {
      const nv = verVersion(n.versionPublicadaId)
      if (nv.imagenId) idsArchivos.push(nv.imagenId)
      return { id: n.id, ruta: n.ruta, titulo: nv.titulo, resumen: nv.descripcion, firma: nv.firma, fecha: fecha(n) || null, imagenId: nv.imagenId }
    })
  }
  const pubs = {}, conteo = {}
  const vis = visibles()
  const miembrosDe = (a) => a.miembros.map((id) => vis.find((x) => x.id === id)).filter(Boolean).map((x) => ({ id: x.id, ruta: rutaPublica(x), titulo: x.tituloMenu }))
  const visiblesArt = articulos.filter((a) => a.visible).sort((x, y) => (y.anio ?? 0) - (x.anio ?? 0) || y.id - x.id).map((a) => ({ ...a, miembros: miembrosDe(a) }))
  const recorrerPubs = (lista) => lista.forEach((b) => {
    if (b.tipo === 'publicaciones') pubs[b.autor ? `autor-${b.autor.paginaId}` : 'todas'] = b.autor ? visiblesArt.filter((a) => a.miembros.some((m) => m.id === b.autor.paginaId)) : visiblesArt
    if (b.tipo === 'personas') b.elementos.forEach((e) => { if (e.enlace?.tipo === 'pagina') { const n = visiblesArt.filter((a) => a.miembros.some((m) => m.id === e.enlace.paginaId)).length; if (n) conteo[e.enlace.paginaId] = n } })
    if (b.tipo === 'seccion') b.columnas.forEach((c) => recorrerPubs(c.bloques))
  })
  recorrerPubs(v.bloques)
  const extraPubs = { ...(Object.keys(pubs).length ? { publicaciones: pubs } : {}), ...(Object.keys(conteo).length ? { conteoPublicaciones: conteo } : {}) }
  return { ...extraPubs, id: pg.id, ruta: rutaPublica(pg), titulo: v.titulo, descripcion: v.descripcion, plantilla: pg.plantilla ?? null, firma: v.firma ?? null, fechaNota: v.fechaNota ?? null, imagenId: v.imagenId ?? null, publicadaEn: pg.publicadaEn, ancestros: ancestrosDe.map((a) => ({ id: a.id, ruta: rutaPublica(a), titulo: a.tituloMenu })), bloques: v.bloques, archivos: Object.fromEntries(idsArchivos.map((i) => archivos.find((a) => a.id === i)).filter(Boolean).map((a) => [a.id, archivoPublico(a)])), paginas: Object.fromEntries(refs.paginaIds.map((i) => paginas.find((x) => x.id === i)).filter(Boolean).map((x) => [x.id, { id: x.id, ruta: rutaPublica(x), titulo: x.tituloMenu }])), ...(Object.keys(noticias).length ? { noticias } : {}) }
}
function vistaPrevia(pg, vid) {
  return { pagina: armarPagina(pg, verVersion(vid ?? pg.versionBorradorId)), firma: firma(), erroresEsquema: [] }
}
const resumenSitio = () => ({ ...sitio, paginas: paginas.length, paginasPublicadas: paginas.filter(enLinea).length, archivos: archivos.length })

// ── Lo publicado (lo que expondrían las vistas rv_sitio_v_*) ──
function visibles() {
  const ok = (pg) => enLinea(pg) && pg.versionPublicadaId && (pg.padreId === null || ok(paginas.find((x) => x.id === pg.padreId)))
  return paginas.filter(ok)
}
function menu() {
  const vis = visibles()
  const armar = (padreId) => vis.filter((p) => p.padreId === padreId && p.enMenu).sort((a, b) => a.orden - b.orden).map((p) => ({ id: p.id, titulo: p.tituloMenu, ruta: rutaPublica(p), hijos: armar(p.id) }))
  return armar(null)
}
function sitioPublico() {
  const logo = archivos.find((a) => a.id === sitio.logoArchivoId)
  return { id: 1, clave: sitio.clave, nombre: sitio.nombre, nombreCorto: sitio.nombreCorto, descripcion: sitio.descripcion, dominio: sitio.dominio, tema: sitio.tema, contacto: { correo: sitio.contactoCorreo, telefono: sitio.contactoTelefono, direccion: sitio.contactoDireccion }, pieTexto: sitio.pieTexto, logo: logo ? archivoPublico(logo) : null }
}

// ── Multipart mínimo (para la carga de la biblioteca) ──
function partes(buf, tipo) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(tipo ?? '')
  if (!m) return []
  const limite = Buffer.from(`--${m[1] ?? m[2]}`)
  const salida = []
  let i = buf.indexOf(limite)
  while (i !== -1) {
    const inicio = i + limite.length + 2
    const fin = buf.indexOf(limite, inicio)
    if (fin === -1) break
    const parte = buf.subarray(inicio, fin - 2)
    const sep = parte.indexOf('\r\n\r\n')
    const cab = parte.subarray(0, sep).toString('utf8')
    const nombre = /name="([^"]+)"/.exec(cab)?.[1]
    const archivoNombre = /filename="([^"]*)"/.exec(cab)?.[1]
    salida.push({ nombre, archivoNombre, datos: parte.subarray(sep + 4) })
    i = fin
  }
  return salida
}
function formato(b) {
  const s = b.subarray(0, 8).toString('latin1')
  if (s.startsWith('%PDF-')) return 'pdf'
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg'
  if (b[0] === 0x89 && s.slice(1, 4) === 'PNG') return 'png'
  if (s.startsWith('RIFF') && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (s.startsWith('PK')) { const t = b.toString('latin1'); if (t.includes('word/')) return 'docx'; if (t.includes('xl/')) return 'xlsx'; if (t.includes('ppt/')) return 'pptx' }
  return null
}

// ── Servidor ──
const sobre = (status, data, message = '', cause = null) => ({ label: status < 400 ? 'OK' : 'Error', message, status, data, cause, name: '' })
const json = (res, status, data, message, cause) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(sobre(status, data, message, cause))) }
const crudo = (req) => new Promise((r) => { const c = []; req.on('data', (x) => c.push(x)); req.on('end', () => r(Buffer.concat(c))) })
const leer = async (req) => { const t = (await crudo(req)).toString(); try { return t ? JSON.parse(t) : {} } catch { return {} } }
const DONADOR_DEMO = {
  donador: {
    id: 123, codigo_registro: 'RV-2026-000123', nombre: 'Ana María', apellido_pat: 'Núñez', apellido_mat: 'Peña',
    curp: 'NUPA900101MJCXXX09', fecha_nacimiento: '1990-01-01', sexo_id: 2, estado_id: 14, estatus: 'elegible',
    email_verificado: true, activo: true, ciclo_dato: 'activo', createdAt: '2026-11-20T17:00:00Z', loci_tipificados: 0,
    email: 'ana@example.org', telefono: null, celular: null, direccion: null, codigo_postal: null, motivo_baja: null,
    grupo_sanguineo: null, rh: null, peso_kg: null, cmv_serologia: null,
  },
  elegibilidades: [],
  consentimientos: [{ id: '42', version_documento: 'v1', hash_documento: '63ebd2badccb84a63e10a2a35d0927fa383af8776bd86db7fe683525dbbab801', pdf_hash: null, fecha_aceptacion: '2026-11-20T17:32:10Z' }],
  hla: { perfiles: [], completo_10_10: false, loci_faltantes: ['A', 'B', 'C', 'DRB1', 'DQB1'] },
  muestras: [],
}
const USUARIO = { id: 1, usuario: 'admin', nombre: 'Equipo RedVida (demo)', email: 'admin@redvidamx.mx', roles: ['editor_contenido'], permisos: ['cms:read', 'cms:write', 'cms:publish', 'donador:read'], debe_cambiar_password: false }
const enviarBinario = (req, res, url, a) => {
  const b = binarios.get(a.id)
  if (!b) return json(res, 404, null, 'El archivo no existe.')
  if (a.soloLectura && url.searchParams.get('modo') === 'descargar') return json(res, 403, null, 'Este documento es solo de consulta.')
  res.writeHead(200, { 'content-type': b.mime, 'content-length': b.buf.length, 'content-disposition': `${url.searchParams.get('modo') === 'descargar' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(b.nombre)}` })
  res.end(req.method === 'HEAD' ? undefined : b.buf)
}

http.createServer(async (req, res) => {
  const origen = req.headers.origin
  if (origen && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origen)) res.setHeader('Access-Control-Allow-Origin', origen)
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  if (req.method === 'OPTIONS') return res.end()
  const url = new URL(req.url, 'http://x')
  const r = url.pathname
  const m = req.method
  await new Promise((ok) => setTimeout(ok, 120)) // latencia, para ver los estados de carga
  recalcularArchivos()

  // Sesión simulada.
  if (r === '/v1/auth/login' || r === '/v1/auth/refresh') return json(res, 200, { access_token: 'demo', refresh_token: 'demo', expira_en: new Date(Date.now() + 3600e3).toISOString(), usuario: USUARIO })
  if (r === '/v1/auth/perfil') return json(res, 200, USUARIO)
  if (r === '/v1/auth/logout') return json(res, 200, { ok: true })
  if (r === '/v1/health') return json(res, 200, { status: 'ok', db: 'mock' })

  // Un donador ficticio, para probar el visor del consentimiento firmado. El
  // PDF es una muestra generada con el generador real del server.
  if (m === 'GET' && r === `/v1/admin/donadores/${DONADOR_DEMO.donador.codigo_registro}`) return json(res, 200, DONADOR_DEMO)
  const pdfConsentimiento = /^\/v1\/admin\/donadores\/([^/]+)\/consentimientos\/([^/]+)\/pdf$/.exec(r)
  if (m === 'GET' && pdfConsentimiento) {
    if (pdfConsentimiento[1] !== DONADOR_DEMO.donador.codigo_registro || pdfConsentimiento[2] !== '42') return json(res, 404, null, 'No se encontró ese consentimiento')
    await new Promise((ok) => setTimeout(ok, 600))
    res.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'inline; filename="consentimiento-RV-2026-000123-v1.pdf"' })
    return res.end(readFileSync(new URL('./mock-consentimiento.pdf', import.meta.url)))
  }

  // ── Público ──
  let k
  if (r.startsWith(`${B}/publico/`)) {
    if (!['GET', 'HEAD'].includes(m)) return json(res, 405, null, 'El sitio público es de solo consulta.')
    const sub = r.slice(`${B}/publico`.length)
    if (sub === '/sitio') return json(res, 200, { sitio: sitioPublico(), menu: menu() })
    if (sub === '/pagina') {
      const ruta = (url.searchParams.get('ruta') ?? '').replace(/^\/+|\/+$/g, '').toLowerCase()
      const vis = visibles()
      if (ruta === '') { const ini = vis.find((x) => x.esInicio); return ini ? json(res, 200, armarPagina(ini, verVersion(ini.versionPublicadaId))) : json(res, 404, null, 'La página no existe.') }
      const pg = vis.find((x) => x.ruta === ruta)
      if (pg?.esInicio) return json(res, 200, { redirect: '' })
      if (pg) return json(res, 200, armarPagina(pg, verVersion(pg.versionPublicadaId)))
      const destino = paginas.find((x) => x.id === redirecciones.get(ruta))
      if (destino && vis.includes(destino)) return json(res, 200, { redirect: rutaPublica(destino) })
      return json(res, 404, null, 'La página no existe.')
    }
    if (sub === '/buscar') {
      const q = (url.searchParams.get('q') ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      const vis = visibles()
      return json(res, 200, {
        paginas: q.length < 2 ? [] : vis.filter((x) => norm(`${x.tituloMenu} ${JSON.stringify(verVersion(x.versionPublicadaId).bloques)}`).includes(q)).map((x) => ({ id: x.id, ruta: rutaPublica(x), titulo: verVersion(x.versionPublicadaId).titulo })),
        archivos: q.length < 2 ? [] : archivos.filter((a) => a.publico && norm(a.titulo).includes(q)).map((a) => ({ ...archivoPublico(a), paginaRuta: null })),
      })
    }
    if ((k = sub.match(/^\/archivos\/([0-9a-f]{64})\/[^/]+$/))) {
      const a = archivos.find((x) => x.sha256 === k[1] && x.publico)
      return a ? enviarBinario(req, res, url, a) : json(res, 404, null, 'El archivo no existe.')
    }
    if (sub === '/sitemap.xml') { res.writeHead(200, { 'content-type': 'application/xml' }); return res.end(`<?xml version="1.0"?><urlset>${visibles().map((x) => `<url><loc>/${rutaPublica(x)}</loc></url>`).join('')}</urlset>`) }
    return json(res, 404, null, 'No encontrado.')
  }

  // ── Panel ──
  if (r === `${B}/sitios/actual` || (r === `${B}/sitios/1` && m === 'GET')) return json(res, 200, resumenSitio())
  if (r === `${B}/sitios/1` && m === 'PUT') { Object.assign(sitio, await leer(req), { updatedAt: ahora() }); return json(res, 200, resumenSitio()) }
  if (r === `${B}/sitios/1/firma-archivos`) return json(res, 200, firma())
  if (r === `${B}/sitios/1/paginas` && m === 'GET') return json(res, 200, paginas.map(conNumeros))
  if (r === `${B}/sitios/1/paginas` && m === 'POST') {
    const b = await leer(req)
    const slug = b.slug || slugificar(b.titulo)
    const padre = paginas.find((x) => x.id === b.padreId)
    if (paginas.some((x) => x.ruta === (padre ? `${padre.ruta}/${slug}` : slug))) return json(res, 409, null, `Ya existe una página con la dirección /${slug}.`)
    const pid = pagina(b.titulo, slug, b.padreId ?? null, [], 'borrador', { enMenu: b.enMenu ?? true, plantilla: b.plantilla ?? null, fechaNota: b.plantilla === 'noticia' ? ahora().slice(0, 10) : null })
    return json(res, 201, conNumeros(paginas[pid - 1]))
  }
  // ── Publicaciones (administrador) ──
  const aAdmin = (a) => ({ ...a, miembros: a.miembros.map((id) => { const x = paginas.find((y) => y.id === id); return x ? { paginaId: x.id, titulo: x.tituloMenu, ruta: x.ruta, publicada: enLinea(x) } : null }).filter(Boolean) })
  if (r === `${B}/sitios/1/publicaciones/doi` && m === 'GET') {
    return json(res, 200, { doi: url.searchParams.get('doi'), titulo: 'Título obtenido de Crossref (simulado)', autores: 'Autor A, Autor B', medio: 'Revista simulada', anio: 2025, url: 'https://example.org/simulado', tipo: 'articulo' })
  }
  if (r === `${B}/sitios/1/publicaciones` && m === 'GET') {
    const q = (url.searchParams.get('q') ?? '').toLowerCase(), mi = Number(url.searchParams.get('miembro')), vis = url.searchParams.get('visible')
    let lista = articulos.slice().sort((x, y) => (y.anio ?? 0) - (x.anio ?? 0) || y.id - x.id)
    if (q) lista = lista.filter((a) => `${a.titulo} ${a.autores ?? ''} ${a.medio ?? ''}`.toLowerCase().includes(q))
    if (mi) lista = lista.filter((a) => a.miembros.includes(mi))
    if (vis) lista = lista.filter((a) => a.visible === (vis === 'si'))
    return json(res, 200, { total: lista.length, pagina: 1, porPagina: 25, elementos: lista.map(aAdmin) })
  }
  if (r === `${B}/sitios/1/publicaciones` && m === 'POST') {
    const b = await leer(req)
    if (!b.titulo || !/^https?:\/\//.test(b.url ?? '')) return json(res, 400, null, 'Revisa los datos marcados.', { url: 'El enlace debe empezar con https:// o http://.' })
    const a = { id: articulos.length + 1, ...b, miembros: b.miembros ?? [] }
    articulos.push(a)
    return json(res, 201, aAdmin(a))
  }
  if ((k = r.match(/^\/v1\/sitio\/sitios\/1\/publicaciones\/(\d+)(\/visible)?$/))) {
    const a = articulos.find((x) => x.id === Number(k[1]))
    if (!a) return json(res, 404, null, 'La publicación no existe.')
    if (k[2] && m === 'PUT') { a.visible = (await leer(req)).visible; return json(res, 200, aAdmin(a)) }
    if (m === 'PUT') { Object.assign(a, await leer(req)); return json(res, 200, aAdmin(a)) }
    if (m === 'DELETE') { articulos.splice(articulos.indexOf(a), 1); return json(res, 200, { ok: true }) }
    return json(res, 200, aAdmin(a))
  }
  // ── Noticias (administrador) ──
  if (r === `${B}/vistas` && m === 'POST') {
    const b = await leer(req)
    const pg = visibles().find((x) => x.id === Number(b.paginaId))
    if (pg) { const hoy = ahora().slice(0, 10); const k = `${pg.id}|${hoy}`; vistas.set(k, (vistas.get(k) ?? 0) + 1) }
    return json(res, 202, null)
  }
  if (r === `${B}/sitios/1/noticias` && m === 'GET') {
    const q = (url.searchParams.get('q') ?? '').toLowerCase(), estado = url.searchParams.get('estado')
    const total = (id) => [...vistas].filter(([k]) => k.startsWith(`${id}|`)).reduce((n, [, v]) => n + v, 0)
    let lista = paginas.filter((x) => x.plantilla === 'noticia').map((x) => {
      const v = verVersion(x.versionBorradorId)
      return { id: x.id, ruta: x.ruta, titulo: v.titulo, resumen: v.descripcion, firma: v.firma ?? null, fechaNota: v.fechaNota ?? null, imagenId: v.imagenId ?? null, estado: x.estado, activa: enLinea(x), conCambios: x.estado === 'con_cambios', vacia: v.bloques.length === 0, vistas: total(x.id), vistas30: total(x.id), publicadaEn: x.publicadaEn, updatedAt: x.updatedAt }
    })
    if (q) lista = lista.filter((n) => `${n.titulo} ${n.firma ?? ''} ${n.resumen ?? ''}`.toLowerCase().includes(q))
    if (estado === 'activas') lista = lista.filter((n) => n.activa)
    if (estado === 'inactivas') lista = lista.filter((n) => !n.activa)
    if (estado === 'cambios') lista = lista.filter((n) => n.conCambios)
    lista.sort((a, b) => (b.fechaNota ?? '').localeCompare(a.fechaNota ?? '') || b.id - a.id)
    const sec = paginas.find((x) => x.ruta === 'noticias')
    return json(res, 200, { total: lista.length, pagina: 1, porPagina: 25, seccion: sec ? { id: sec.id, ruta: sec.ruta, estado: sec.estado } : null, elementos: lista })
  }
  if (r === `${B}/sitios/1/noticias` && m === 'POST') {
    const b = await leer(req)
    if (!b.titulo || b.titulo.trim().length < 3) return json(res, 400, null, 'Revisa los datos marcados.', { titulo: 'Escriba el título de la noticia.' })
    const sec = paginas.find((x) => x.ruta === 'noticias')
    let slug = slugificar(b.titulo), n = 2
    while (paginas.some((x) => x.ruta === `noticias/${slug}`)) slug = `${slugificar(b.titulo)}-${n++}`
    const pid = pagina(b.titulo, slug, sec.id, [], 'borrador', { enMenu: false, plantilla: 'noticia', fechaNota: ahora().slice(0, 10) })
    return json(res, 201, conNumeros(paginas[pid - 1]))
  }
  if ((k = r.match(/^\/v1\/sitio\/noticias\/(\d+)\/(activar|desactivar)$/)) && m === 'POST') {
    const pg = paginas.find((x) => x.id === Number(k[1]))
    if (!pg || pg.plantilla !== 'noticia') return json(res, 404, null, 'Esa página no es una noticia.')
    if (k[2] === 'activar') {
      if (verVersion(pg.versionBorradorId).bloques.length === 0) return json(res, 409, null, 'La noticia está vacía: escriba su contenido antes de activarla.')
      pg.versionPublicadaId = pg.versionBorradorId; pg.estado = 'publicada'; pg.publicadaEn = ahora(); pg.publicadaPor = 'admin'
    } else { pg.estado = 'despublicada'; pg.versionPublicadaId = null }
    return json(res, 200, { estado: pg.estado })
  }
  if (r === `${B}/sitios/1/archivos` && m === 'GET') {
    let lista = [...archivos].reverse()
    const q = url.searchParams.get('q'), tipo = url.searchParams.get('tipo'), anio = url.searchParams.get('anio'), uso = url.searchParams.get('uso')
    if (q) lista = lista.filter((a) => (a.titulo + a.nombreDescarga).toLowerCase().includes(q.toLowerCase()))
    if (tipo === 'pdf') lista = lista.filter((a) => a.extension === 'pdf')
    if (tipo === 'imagen') lista = lista.filter((a) => a.mime.startsWith('image/'))
    if (tipo === 'office') lista = lista.filter((a) => ['docx', 'xlsx', 'pptx'].includes(a.extension))
    if (anio) lista = lista.filter((a) => String(a.anio) === anio)
    if (uso === 'sin_uso') lista = lista.filter((a) => a.usos === 0)
    if (uso === 'publicos') lista = lista.filter((a) => a.publico)
    return json(res, 200, { total: lista.length, pagina: 1, porPagina: 50, elementos: lista, anios: [...new Set(archivos.map((a) => a.anio).filter(Boolean))].sort((x, y) => y - x), etiquetas: [] })
  }
  if (r === `${B}/sitios/1/archivos` && m === 'POST') {
    const ps = partes(await crudo(req), req.headers['content-type'])
    const resultados = ps.filter((x) => x.nombre === 'archivos' && x.archivoNombre).map((x) => {
      const ext = formato(x.datos)
      if (!ext) return { ok: false, nombre: x.archivoNombre, error: `"${x.archivoNombre}" no es un tipo de archivo permitido.` }
      const aid = archivo(x.archivoNombre.replace(/\.[^.]+$/, ''), x.archivoNombre, ext, null, x.datos)
      return { ok: true, nombre: x.archivoNombre, duplicado: false, archivo: archivos[aid - 1] }
    })
    if (resultados.length === 0) return json(res, 400, null, 'No se recibió ningún archivo.')
    const alguno = resultados.some((x) => x.ok)
    return json(res, alguno ? 201 : 422, resultados, alguno ? '' : 'No se pudo guardar ningún archivo.')
  }
  if ((k = r.match(/^\/v1\/sitio\/archivos\/(\d+)\/contenido$/))) {
    const a = archivos.find((x) => x.id === Number(k[1]))
    return a ? enviarBinario(req, res, url, { ...a, soloLectura: false }) : json(res, 404, null, 'El archivo no existe.')
  }
  if ((k = r.match(/^\/v1\/sitio\/archivos\/(\d+)$/))) {
    const a = archivos.find((x) => x.id === Number(k[1]))
    if (!a) return json(res, 404, null, 'El archivo no existe.')
    if (m === 'PUT') { const b = await leer(req); Object.assign(a, b, { updatedAt: ahora() }); return json(res, 200, a) }
    if (m === 'DELETE') return a.usos > 0 ? json(res, 409, null, 'Lo usa una página: quítalo de ahí antes de borrarlo.') : (archivos.splice(archivos.indexOf(a), 1), json(res, 200, { ok: true }))
    const usosDetalle = paginas.filter((pg) => [pg.versionBorradorId, pg.versionPublicadaId].some((vid) => vid && extraerReferencias(verVersion(vid).bloques).archivoIds.includes(a.id))).map((pg) => ({ paginaId: pg.id, ruta: pg.ruta, tituloMenu: pg.tituloMenu, enBorrador: extraerReferencias(verVersion(pg.versionBorradorId).bloques).archivoIds.includes(a.id), enPublicada: enLinea(pg) && !!pg.versionPublicadaId && extraerReferencias(verVersion(pg.versionPublicadaId).bloques).archivoIds.includes(a.id) }))
    return json(res, 200, { ...a, usosDetalle })
  }
  if ((k = r.match(/^\/v1\/sitio\/paginas\/(\d+)(\/.*)?$/))) {
    const pg = paginas.find((x) => x.id === Number(k[1]))
    if (!pg) return json(res, 404, null, 'La página no existe.')
    const sub = k[2] ?? ''
    if (sub === '' && m === 'GET') return json(res, 200, detalle(pg))
    if (sub === '' && m === 'DELETE') { if (pg.esInicio) return json(res, 409, null, 'No se puede borrar la página de inicio.'); paginas.splice(paginas.indexOf(pg), 1); return json(res, 200, { ok: true }) }
    if (sub === '/vista-previa') return json(res, 200, vistaPrevia(pg, url.searchParams.get('version') ? Number(url.searchParams.get('version')) : undefined))
    if (sub === '/versiones' && m === 'GET') return json(res, 200, versiones.filter((v) => v.paginaId === pg.id).sort((a, b) => b.numero - a.numero).map((v) => resumenVersion(v, pg)))
    if (sub === '/versiones' && m === 'POST') {
      const b = await leer(req)
      if (b.basadaEnVersionId !== pg.versionBorradorId) return json(res, 409, null, 'Alguien más guardó cambios mientras editabas.')
      const val = validarBloques(b.bloques)
      if (!val.ok) return json(res, 400, null, 'El contenido tiene errores. Revisa los bloques marcados.', { bloques: val.errores })
      if (pg.plantilla) {
        const estructura = validarEstructuraPlantilla(pg.plantilla, val.bloques)
        if (estructura.length) return json(res, 400, null, estructura[0], { estructura })
      }
      const v = { id: versiones.length + 1, paginaId: pg.id, numero: Math.max(...versiones.filter((x) => x.paginaId === pg.id).map((x) => x.numero)) + 1, titulo: b.titulo, descripcion: b.descripcion || null, bloques: val.bloques, firma: b.firma ?? null, fechaNota: b.fechaNota || null, imagenId: b.imagenId ?? null, esquemaVersion: 1, origen: 'edicion', restauradaDeId: null, nota: b.nota || null, autor: 'admin', createdAt: ahora() }
      versiones.push(v)
      pg.versionBorradorId = v.id
      if (pg.estado === 'publicada') pg.estado = 'con_cambios'
      return json(res, 201, detalle(pg))
    }
    if (sub === '/publicar') {
      const b = await leer(req)
      if (b.versionId !== pg.versionBorradorId) return json(res, 409, null, 'El borrador cambió desde que lo revisaste.')
      if (!b.motivo || b.motivo.trim().length < 5) return json(res, 400, null, 'Revisa los datos marcados.', { motivo: 'Escribe el motivo (mínimo 5 caracteres).' })
      pg.versionPublicadaId = pg.versionBorradorId; pg.estado = 'publicada'; pg.publicadaEn = ahora(); pg.publicadaPor = 'admin'
      publicaciones.push({ id: publicaciones.length + 1, paginaId: pg.id, accion: 'publicar', motivo: b.motivo, usuario: 'admin', fecha: ahora(), versionId: pg.versionPublicadaId, versionNumero: verVersion(pg.versionPublicadaId).numero })
      return json(res, 200, { ...detalle(pg), avisos: [] })
    }
    if (sub === '/despublicar') { const b = await leer(req); pg.estado = 'despublicada'; pg.versionPublicadaId = null; publicaciones.push({ id: publicaciones.length + 1, paginaId: pg.id, accion: 'despublicar', motivo: b.motivo, usuario: 'admin', fecha: ahora(), versionId: null, versionNumero: null }); return json(res, 200, { ...detalle(pg), avisos: [] }) }
    if (sub === '/descartar-cambios') { pg.versionBorradorId = pg.versionPublicadaId; pg.estado = 'publicada'; return json(res, 200, detalle(pg)) }
    if (sub === '/publicaciones') return json(res, 200, publicaciones.filter((x) => x.paginaId === pg.id).reverse())
    if (sub === '/estructura') {
      const b = await leer(req)
      if (b.esInicio) for (const x of paginas) x.esInicio = x.id === pg.id
      Object.assign(pg, { ...b, esInicio: b.esInicio ? true : pg.esInicio })
      if (b.slug) { const padre = paginas.find((x) => x.id === pg.padreId); pg.ruta = padre ? `${padre.ruta}/${b.slug}` : b.slug }
      return json(res, 200, conNumeros(pg))
    }
    if (sub === '/mover') {
      const b = await leer(req)
      pg.padreId = b.padreId
      const hermanos = paginas.filter((x) => x.padreId === b.padreId && x.id !== pg.id).sort((x, y) => x.orden - y.orden)
      hermanos.splice(Math.min(b.indice, hermanos.length), 0, pg)
      hermanos.forEach((x, i) => { x.orden = (i + 1) * 10 })
      const padre = paginas.find((x) => x.id === pg.padreId)
      pg.ruta = padre ? `${padre.ruta}/${pg.slug}` : pg.slug
      return json(res, 200, paginas.map(conNumeros))
    }
    if ((k = sub.match(/^\/versiones\/(\d+)\/restaurar$/))) {
      const vieja = verVersion(Number(k[1]))
      const v = { ...vieja, id: versiones.length + 1, numero: Math.max(...versiones.filter((x) => x.paginaId === pg.id).map((x) => x.numero)) + 1, origen: 'restauracion', restauradaDeId: vieja.id, nota: `Restaurada de la versión ${vieja.numero}`, createdAt: ahora() }
      versiones.push(v); pg.versionBorradorId = v.id; if (pg.estado === 'publicada') pg.estado = 'con_cambios'
      return json(res, 201, detalle(pg))
    }
    if ((k = sub.match(/^\/versiones\/(\d+)$/))) {
      const v = verVersion(Number(k[1]))
      return v ? json(res, 200, { ...resumenVersion(v, pg), descripcion: v.descripcion, esquemaVersion: 1, bloques: v.bloques }) : json(res, 404, null, 'La versión no existe.')
    }
  }
  json(res, 404, null, `Sin simular: ${m} ${r}`)
}).listen(PUERTO, () => console.log(`mock del sitio en :${PUERTO}`))
