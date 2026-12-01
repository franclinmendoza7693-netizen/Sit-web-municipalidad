// =====================================================================
//  VALIDACION: revisa lo que llega ANTES de que lo use una ruta
//  Responsable: Integrante 1 (Master)
//
//  validarPeticion -> 1) el cuerpo solo trae valores simples (texto,
//                        numero o si/no), nunca objetos ni listas
//                     2) los identificadores son numeros enteros
//                     3) cada campo cumple su regla (DNI, largos, etc.)
//  verificarExiste -> editar, eliminar o usar algo que no existe responde 404
// =====================================================================
const db = require("../config/db");

const vacio = (v) => v === undefined || v === null || String(v).trim() === "";
const esEntero = (v) => /^\d+$/.test(String(v));
const esId = (v) => esEntero(v) && Number(v) > 0;

// ---------------------------------------------------------------------
// Tipos de campo: cada uno devuelve "" si el valor es correcto
// o el motivo del error
// ---------------------------------------------------------------------
// Un numero o un si/no donde va texto se rechaza: MySQL los compararia distinto
// (por ejemplo, codigo_expediente = 0 coincide con cualquier codigo)
const esTexto = (v) => typeof v === "string";
const texto = (max) => (v) => (!esTexto(v) ? "debe ser texto" : v.length > max ? "admite hasta " + max + " caracteres" : "");
const entero = (min, max) => (v) => (esEntero(v) && Number(v) >= min && Number(v) <= max ? "" : "debe ser un número entero entre " + min + " y " + max);
const monto = (v) => (/^\d{1,8}(\.\d{1,2})?$/.test(String(v)) ? "" : "debe ser un monto válido");
const opcion = (...lista) => (v) => (lista.includes(String(v)) ? "" : "debe ser uno de: " + lista.join(", "));
const siNo = (v) => ([true, false, 0, 1, "0", "1"].includes(v) ? "" : "debe ser sí o no");
const dni = (v) => (esTexto(v) && /^\d{8}$/.test(v) ? "" : "debe tener 8 números");
const correo = (v) => (esTexto(v) && /^\S+@\S+\.\S+$/.test(v.trim()) && v.length <= 150 ? "" : "no es un correo válido");
const fecha = (v) => {
    const f = new Date(v + "T00:00:00Z");
    return esTexto(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(f) && f.toISOString().startsWith(v) ? "" : "no es una fecha válida (AAAA-MM-DD)";
};
const identificador = (v) => (esId(v) ? "" : "no es un identificador válido");

// obligatorio y opcional (porDefecto: valor que se usa si llega en blanco)
const ob = (tipo) => ({ tipo: tipo, obligatorio: true });
const op = (tipo, porDefecto) => ({ tipo: tipo, obligatorio: false, porDefecto: porDefecto });

// ---------------------------------------------------------------------
// Reglas por modulo
// ---------------------------------------------------------------------
const ESTADOS_TRAMITE = ["REGISTRADO", "EN_REVISION", "OBSERVADO", "APROBADO", "RECHAZADO", "FINALIZADO"];
const PRIORIDADES = ["ALTA", "MEDIA", "BAJA"];
const CANALES_TRAMITE = ["PRESENCIAL", "VIRTUAL"];

const area = { nombre: ob(texto(100)), sigla: ob(texto(10)), descripcion: op(texto(255)) };
const tipo = { area_id: ob(identificador), nombre: ob(texto(150)), plazo_dias: ob(entero(1, 3650)), costo: op(monto, 0), requisitos: op(texto(5000)) };
const ciudadano = {
    dni: ob(dni), nombres: ob(texto(100)), apellidos: ob(texto(100)), correo: op(correo),
    telefono: op(texto(15)), direccion: op(texto(150)), es_vulnerable: ob(siNo)
};
const empleado = { area_id: ob(identificador), dni: ob(dni), nombres: ob(texto(100)), apellidos: ob(texto(100)), cargo: ob(texto(100)), correo: op(correo) };
const usuario = { usuario: ob(texto(50)), correo: ob(correo), rol: ob(opcion("ADMINISTRADOR", "TRABAJADOR")) };
const tramite = {
    ciudadano_id: ob(identificador), tipo_tramite_id: ob(identificador), asunto: ob(texto(200)), descripcion: op(texto(5000)),
    folios: ob(entero(1, 100000)), canal: ob(opcion(...CANALES_TRAMITE)), documentos_completos: op(siNo)
};
const convocatoria = {
    area_id: ob(identificador), codigo: ob(texto(20)), titulo: ob(texto(150)), perfil_requerido: ob(texto(5000)),
    experiencia_minima: ob(entero(0, 60)), vacantes: ob(entero(1, 1000)), fecha_inicio: ob(fecha), fecha_fin: ob(fecha),
    estado: ob(opcion("ABIERTA", "CERRADA"))
};
const postulante = {
    dni: ob(dni), nombres: ob(texto(100)), apellidos: ob(texto(100)), correo: op(correo), telefono: op(texto(15)),
    grado_academico: ob(opcion("SECUNDARIA", "TECNICO", "BACHILLER", "TITULADO", "MAESTRIA")),
    anios_experiencia: ob(entero(0, 60)), curriculum_texto: ob(texto(20000))
};

const REGLAS = {
    "POST /area/create": area,
    "PUT /area/update": { id: ob(identificador), ...area },
    "POST /tipo/create": tipo,
    "PUT /tipo/update": { id: ob(identificador), ...tipo },
    "POST /ciudadano/create": ciudadano,
    "PUT /ciudadano/update": { id: ob(identificador), ...ciudadano },
    "POST /empleado/create": empleado,
    "PUT /empleado/update": { id: ob(identificador), ...empleado },
    "POST /usuario/create": usuario,
    "PUT /usuario/update": { id: ob(identificador), ...usuario, activo: ob(siNo) },
    "POST /feedback/create": {
        tipo_usuario: ob(opcion("CIUDADANO", "PERSONAL")), nombre: ob(texto(100)), calificacion: ob(entero(1, 5)),
        codigo_expediente: op(texto(20)), comentario: op(texto(5000))
    },
    "POST /tramite/create": tramite,
    "PUT /tramite/update": { id: ob(identificador), ...tramite },
    "PUT /tramite/estado": { id: ob(identificador), estado: ob(opcion(...ESTADOS_TRAMITE)), observacion: op(texto(255)) },
    "PUT /tramite/prioridad": { id: ob(identificador), prioridad: ob(opcion(...PRIORIDADES)) },
    "POST /ml/predecir": {
        tipo_tramite_id: ob(identificador), canal: ob(opcion(...CANALES_TRAMITE)),
        situacion_plazo: ob(opcion("A_TIEMPO", "POR_VENCER", "VENCIDO")), es_vulnerable: op(siNo), documentos_completos: op(siNo)
    },
    "POST /notificacion/create": {
        tramite_id: ob(identificador), titulo: ob(texto(100)), mensaje: ob(texto(255)), canal: ob(opcion("SISTEMA", "CORREO", "SMS"))
    },
    "PUT /consulta/leido": { codigo: ob(texto(20)), dni: ob(dni) },
    "POST /convocatoria/create": convocatoria,
    "PUT /convocatoria/update": { id: ob(identificador), ...convocatoria },
    "POST /postulante/create": { convocatoria_id: ob(identificador), ...postulante },
    "PUT /postulante/update": { id: ob(identificador), ...postulante }
};

// Rutas que llevan un identificador al final de la direccion
const ID_EN_RUTA = [
    /^\/(?:area|tipo|ciudadano|empleado|usuario|feedback|tramite|notificacion|convocatoria|postulante)\/(?:delete|leido|seguimiento)\/([^/]+)$/,
    /^\/(?:postulantes|curriculos\/evaluar)\/([^/]+)$/
];

// "/Area/Create/" -> "/area/create"   (Express no distingue mayusculas)
const normalizar = (ruta) => ruta.toLowerCase().replace(/\/+$/, "");

function validarPeticion(req, res, next) {
    // Sin cuerpo (o sin formato JSON) se trabaja con un objeto vacio
    if (req.body === undefined) req.body = {};
    if (req.body === null || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).send("La petición no tiene un formato válido.");
    }

    for (const [campo, valor] of Object.entries(req.body)) {
        if (valor !== null && typeof valor === "object") {
            return res.status(400).send("El campo " + campo + " no tiene un formato válido.");
        }
        if (campo === "id" || campo.endsWith("_id")) {
            if (vacio(valor)) {
                req.body[campo] = null; // un identificador en blanco es "ninguno"
            } else if (!esId(valor)) {
                return res.status(400).send("El campo " + campo + " no es un identificador válido.");
            }
        }
    }

    const ruta = normalizar(req.path);
    for (const patron of ID_EN_RUTA) {
        const hallado = ruta.match(patron);
        if (hallado && !esId(hallado[1])) {
            return res.status(400).send("El identificador no es válido.");
        }
    }

    const reglas = REGLAS[req.method + " " + ruta];
    if (reglas) {
        for (const [campo, regla] of Object.entries(reglas)) {
            const valor = req.body[campo];
            if (vacio(valor)) {
                if (regla.obligatorio) return res.status(400).send("Falta el campo " + campo + ".");
                if (regla.porDefecto !== undefined) req.body[campo] = regla.porDefecto;
                continue;
            }
            const motivo = regla.tipo(valor);
            if (motivo) return res.status(400).send("El campo " + campo + " " + motivo + ".");
            // "0" y false llegan a la ruta como el numero 0 (el texto "0" contaria como "si")
            if (regla.tipo === siNo) req.body[campo] = Number(valor);
        }
        if (reglas.fecha_fin && req.body.fecha_fin < req.body.fecha_inicio) {
            return res.status(400).send("La fecha de cierre no puede ser anterior a la de inicio.");
        }
    }
    next();
}

// ---------------------------------------------------------------------
// Antes de editar o eliminar se confirma que el registro exista, y antes
// de guardar, que existan los registros a los que se hace referencia
// ---------------------------------------------------------------------
const TABLAS = {
    area: "area", tipo: "tipo_tramite", ciudadano: "ciudadano", empleado: "empleado", usuario: "usuario",
    feedback: "feedback", tramite: "tramite", notificacion: "notificacion", convocatoria: "convocatoria", postulante: "postulante"
};

const REFERENCIAS = {
    area_id: "area", tipo_tramite_id: "tipo_tramite", ciudadano_id: "ciudadano", empleado_id: "empleado",
    convocatoria_id: "convocatoria", tramite_id: "tramite"
};

// Solo nombres propios de la lista: "constructor" no es una tabla
const enLista = (lista, nombre) => Object.prototype.hasOwnProperty.call(lista, nombre);

function verificarExiste(req, res, next) {
    const ruta = normalizar(req.path);
    let recurso;
    let id;

    const enCuerpo = req.method === "PUT" && ruta.match(/^\/(\w+)\/(?:update|estado|prioridad)$/);
    const enRuta = (req.method === "DELETE" && ruta.match(/^\/(\w+)\/delete\/(\d+)$/)) ||
        (req.method === "PUT" && ruta.match(/^\/(\w+)\/leido\/(\d+)$/));
    if (enCuerpo) {
        recurso = enCuerpo[1];
        id = req.body.id;
    } else if (enRuta) {
        recurso = enRuta[1];
        id = enRuta[2];
    }

    // El nombre de la tabla sale de las listas fijas de arriba, nunca del cliente
    const revisar = [];
    if (enLista(TABLAS, recurso)) {
        revisar.push({ tabla: TABLAS[recurso], id: id, mensaje: "El registro no existe. Actualice la página." });
    }
    // Solo con sesion iniciada: no se revela que existe a quien no ha entrado
    if (req.usuario && (req.method === "POST" || req.method === "PUT")) {
        for (const [campo, valor] of Object.entries(req.body)) {
            if (enLista(REFERENCIAS, campo) && valor !== null) {
                revisar.push({ tabla: REFERENCIAS[campo], id: valor, mensaje: "El registro indicado en " + campo + " no existe." });
            }
        }
    }

    const siguiente = (i) => {
        if (i === revisar.length) return next();
        db.query("SELECT id FROM " + revisar[i].tabla + " WHERE id=?", [revisar[i].id], (err, filas) => {
            if (err) {
                console.log(err);
                return res.status(500).send("No se pudo comprobar el registro.");
            }
            if (filas.length === 0) {
                return res.status(404).send(revisar[i].mensaje);
            }
            siguiente(i + 1);
        });
    };
    siguiente(0);
}

module.exports = { validarPeticion, verificarExiste };
