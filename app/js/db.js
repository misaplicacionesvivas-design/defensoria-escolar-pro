// ============================================================
// DEFENSORÍA ESCOLAR PRO - Base de Datos (localStorage)
// Gestión de Expedientes, Bitácora y Configuración
// ============================================================

const DB = (() => {

  /* ---------------------------------------------------------
     CLAVES EN localStorage
     --------------------------------------------------------- */
  const CLAVES = {
    CONFIG:       'dep_config_institucional',
    EXPEDIENTES:  'dep_expedientes',
    ACTAS:        'dep_actas',
    CONTADOR:     'dep_contador',
  };

  /* ---------------------------------------------------------
     UTILIDADES
     --------------------------------------------------------- */
  function leerJSON(clave, defecto = null) {
    try {
      const val = localStorage.getItem(clave);
      return val ? JSON.parse(val) : defecto;
    } catch { return defecto; }
  }

  function guardarJSON(clave, valor) {
    localStorage.setItem(clave, JSON.stringify(valor));
  }

  function uid() {
    let c = parseInt(localStorage.getItem(CLAVES.CONTADOR) || '0', 10) + 1;
    localStorage.setItem(CLAVES.CONTADOR, String(c));
    return 'dep_' + Date.now() + '_' + c;
  }

  /* ---------------------------------------------------------
     ESPEJO PERSISTENTE EN IndexedDB (respaldo local adicional)
     --------------------------------------------------------- */
  const SyncIDB = (() => {
    const DB_NAME = 'DefensoriaEscolarProDB';
    const STORE_NAME = 'almacen';
    let dbPromise = null;

    function abrir() {
      if (!('indexedDB' in window)) return Promise.resolve(null);
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      return dbPromise;
    }

    function guardar(clave, valor) {
      abrir().then((db) => {
        if (!db) return;
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(valor, clave);
        } catch {
          // Silencioso si el navegador restringe IndexedDB
        }
      });
    }

    return { guardar };
  })();

  function guardarPersistente(clave, valor) {
    guardarJSON(clave, valor);
    SyncIDB.guardar(clave, valor);
  }

  /* ---------------------------------------------------------
     NORMALIZACIÓN Y ORDENAMIENTO POR CÉDULA
     --------------------------------------------------------- */
  function normalizarCedula(raw, esTemporal = false) {
    const limpio = String(raw || '').trim().toUpperCase().replace(/\./g, '').replace(/\s+/g, '');
    if (!limpio) return '';
    if (limpio.startsWith('TEMP-')) return limpio;
    if (esTemporal) {
      const base = /^[VEJPG]-?\d+$/i.test(limpio)
        ? (limpio.includes('-') ? limpio : limpio[0] + '-' + limpio.slice(1))
        : (/^\d+$/.test(limpio) ? 'V-' + limpio : limpio);
      return 'TEMP-' + base;
    }
    if (/^\d+$/.test(limpio)) return 'V-' + limpio;
    if (/^[VEJPG]\d+$/.test(limpio)) return limpio[0] + '-' + limpio.slice(1);
    return limpio;
  }

  function extraerNumeroCedula(cedula) {
    const digitos = String(cedula || '').replace(/\D+/g, '');
    return digitos ? parseInt(digitos, 10) : Number.MAX_SAFE_INTEGER;
  }

  function compararPorCedula(a, b) {
    const na = extraerNumeroCedula(a);
    const nb = extraerNumeroCedula(b);
    if (na !== nb) return na - nb;
    return String(a || '').localeCompare(String(b || ''), 'es');
  }

  /* =========================================================
     CONFIGURACIÓN INSTITUCIONAL
     ========================================================= */
  const Config = {
    obtener() {
      return leerJSON(CLAVES.CONFIG, {
        escudo:       '',       // base64
        nombre:       '',
        estado:       '',
        municipio:    '',
        codigoDEA:    '',
        rif:          '',
        defensorNombre: '',
        defensorCedula: '',
      });
    },
    guardar(datos) {
      guardarPersistente(CLAVES.CONFIG, datos);
    },
    estaConfigurado() {
      const c = this.obtener();
      return !!(c.nombre && c.defensorNombre);
    }
  };

  /* =========================================================
     EXPEDIENTES
     ========================================================= */
  const Expedientes = {
    listar() {
      return leerJSON(CLAVES.EXPEDIENTES, []);
    },

    obtener(id) {
      return this.listar().find(e => e.id === id) || null;
    },

    buscarPorCedula(cedula) {
      const norm = normalizarCedula(cedula);
      if (!norm) return null;
      return this.listar().find(e => normalizarCedula(e.cedulaEstudiante, e.esCodigoTemporal) === norm) || null;
    },

    crear(datos) {
      const lista = this.listar();
      const cedulaNorm = normalizarCedula(datos.cedulaEstudiante, !!datos.esCodigoTemporal);
      const nuevo = {
        id:               uid(),
        // Datos del estudiante
        nombreEstudiante: datos.nombreEstudiante || '',
        edadEstudiante:   datos.edadEstudiante || '',
        cedulaEstudiante: cedulaNorm,
        esCodigoTemporal: !!datos.esCodigoTemporal || cedulaNorm.startsWith('TEMP-'),
        gradoSeccion:     datos.gradoSeccion || '',
        // Datos del representante
        nombreRepresentante: datos.nombreRepresentante || '',
        cedulaRepresentante: normalizarCedula(datos.cedulaRepresentante),
        telefonoRepresentante: datos.telefonoRepresentante || '',
        // Caso
        motivo:           datos.motivo || '',
        descripcion:      datos.descripcion || '',
        estado:           datos.estado || 'Abierto',   // Abierto | En Seguimiento | Remitido | Cerrado
        fechaApertura:    Date.now(),
        // Bitácora cronológica
        bitacora:         [],
        // Actas vinculadas
        actas:            [],
      };
      lista.unshift(nuevo);
      guardarPersistente(CLAVES.EXPEDIENTES, lista);
      return nuevo;
    },

    asegurarPorCedula(datos) {
      const cedulaNorm = normalizarCedula(datos.cedulaEstudiante, !!datos.esCodigoTemporal);
      if (!cedulaNorm) return null;
      const existente = this.buscarPorCedula(cedulaNorm);
      if (existente) {
        const cambios = {};
        if (!existente.nombreEstudiante && datos.nombreEstudiante) cambios.nombreEstudiante = datos.nombreEstudiante;
        if (!existente.edadEstudiante && datos.edadEstudiante) cambios.edadEstudiante = datos.edadEstudiante;
        if (!existente.gradoSeccion && datos.gradoSeccion) cambios.gradoSeccion = datos.gradoSeccion;
        if (!existente.nombreRepresentante && datos.nombreRepresentante) cambios.nombreRepresentante = datos.nombreRepresentante;
        if (!existente.cedulaRepresentante && datos.cedulaRepresentante) cambios.cedulaRepresentante = normalizarCedula(datos.cedulaRepresentante);
        if (!existente.telefonoRepresentante && datos.telefonoRepresentante) cambios.telefonoRepresentante = datos.telefonoRepresentante;
        if (Object.keys(cambios).length > 0) {
          this.actualizar(existente.id, cambios);
        }
        return this.obtener(existente.id);
      }
      return this.crear({
        ...datos,
        cedulaEstudiante: cedulaNorm,
        esCodigoTemporal: !!datos.esCodigoTemporal || cedulaNorm.startsWith('TEMP-'),
        motivo: datos.motivo || 'Registro automático desde generador de actas',
      });
    },

    actualizar(id, cambios) {
      const lista = this.listar();
      const idx = lista.findIndex(e => e.id === id);
      if (idx === -1) return false;
      const actualizados = { ...cambios };
      if (actualizados.cedulaEstudiante !== undefined) {
        actualizados.cedulaEstudiante = normalizarCedula(actualizados.cedulaEstudiante, !!actualizados.esCodigoTemporal);
        actualizados.esCodigoTemporal = !!actualizados.esCodigoTemporal || actualizados.cedulaEstudiante.startsWith('TEMP-');
      }
      lista[idx] = { ...lista[idx], ...actualizados };
      guardarPersistente(CLAVES.EXPEDIENTES, lista);
      return true;
    },

    eliminar(id) {
      const lista = this.listar().filter(e => e.id !== id);
      guardarPersistente(CLAVES.EXPEDIENTES, lista);
    },

    agregarBitacora(expedienteId, entrada) {
      const lista = this.listar();
      const idx = lista.findIndex(e => e.id === expedienteId);
      if (idx === -1) return false;
      const nuevaEntrada = {
        id:     uid(),
        fecha:  Date.now(),
        tipo:   entrada.tipo || 'nota',  // nota | entrevista | acuerdo | remision
        texto:  entrada.texto || '',
        autor:  entrada.autor || '',
      };
      lista[idx].bitacora = lista[idx].bitacora || [];
      lista[idx].bitacora.unshift(nuevaEntrada);
      guardarPersistente(CLAVES.EXPEDIENTES, lista);
      return nuevaEntrada;
    },

    vincularActa(expedienteId, actaId) {
      const lista = this.listar();
      const idx = lista.findIndex(e => e.id === expedienteId);
      if (idx === -1) return;
      lista[idx].actas = lista[idx].actas || [];
      if (!lista[idx].actas.includes(actaId)) {
        lista[idx].actas.push(actaId);
      }
      guardarPersistente(CLAVES.EXPEDIENTES, lista);
    },

    obtenerEstadisticas() {
      const lista = this.listar();
      return {
        total:        lista.length,
        abiertos:     lista.filter(e => e.estado === 'Abierto').length,
        seguimiento:  lista.filter(e => e.estado === 'En Seguimiento').length,
        remitidos:    lista.filter(e => e.estado === 'Remitido').length,
        cerrados:     lista.filter(e => e.estado === 'Cerrado').length,
      };
    },

    buscar(termino) {
      const t = termino.toLowerCase().trim();
      if (!t) return this.listar();
      return this.listar().filter(e =>
        e.nombreEstudiante.toLowerCase().includes(t) ||
        e.gradoSeccion.toLowerCase().includes(t) ||
        e.motivo.toLowerCase().includes(t) ||
        (e.cedulaEstudiante || '').includes(t)
      );
    }
  };

  /* =========================================================
     ACTAS GUARDADAS
     ========================================================= */
  const Actas = {
    listar() {
      return leerJSON(CLAVES.ACTAS, []);
    },

    guardar(acta) {
      const lista = this.listar();
      const cedulaNorm = normalizarCedula(acta.cedulaEstudiante, !!acta.esCodigoTemporal);
      const nueva = {
        id:                    uid(),
        numeroActa:            acta.numeroActa || '',
        tipo:                  acta.tipo || '',
        titulo:                acta.titulo || '',
        contenido:             acta.contenido || '',  // HTML editable guardado
        fecha:                 acta.fecha || Date.now(),
        expedienteId:          acta.expedienteId || null,
        cedulaEstudiante:      cedulaNorm,
        esCodigoTemporal:      !!acta.esCodigoTemporal || cedulaNorm.startsWith('TEMP-'),
        nombreEstudiante:      acta.nombreEstudiante || '',
        edadEstudiante:        acta.edadEstudiante || '',
        gradoSeccion:          acta.gradoSeccion || '',
        nombreRepresentante:   acta.nombreRepresentante || '',
        cedulaRepresentante:   normalizarCedula(acta.cedulaRepresentante),
        telefonoRepresentante: acta.telefonoRepresentante || '',
        motivo:                acta.motivo || '',
        descripcion:           acta.descripcion || '',
      };
      lista.unshift(nueva);
      guardarPersistente(CLAVES.ACTAS, lista);
      return nueva;
    },

    obtener(id) {
      return this.listar().find(a => a.id === id) || null;
    },

    actualizar(id, cambiosOContenido) {
      const lista = this.listar();
      const idx = lista.findIndex(a => a.id === id);
      if (idx === -1) return null;
      if (typeof cambiosOContenido === 'string') {
        lista[idx].contenido = cambiosOContenido;
      } else if (cambiosOContenido && typeof cambiosOContenido === 'object') {
        const cambios = { ...cambiosOContenido };
        if (cambios.cedulaEstudiante !== undefined) {
          cambios.cedulaEstudiante = normalizarCedula(cambios.cedulaEstudiante, !!cambios.esCodigoTemporal);
          cambios.esCodigoTemporal = !!cambios.esCodigoTemporal || cambios.cedulaEstudiante.startsWith('TEMP-');
        }
        lista[idx] = { ...lista[idx], ...cambios };
      }
      lista[idx].fechaEdicion = Date.now();
      guardarPersistente(CLAVES.ACTAS, lista);
      return lista[idx];
    },

    eliminar(id) {
      const lista = this.listar().filter(a => a.id !== id);
      guardarPersistente(CLAVES.ACTAS, lista);
    }
  };

  /* =========================================================
     ARCHIVO DE EXPEDIENTES POR CÉDULA (CARPETAS VIRTUALES)
     ========================================================= */
  const Archivo = {
    listarCarpetas(busqueda = '') {
      const expedientes = Expedientes.listar();
      const actas = Actas.listar();
      const mapa = new Map();

      function asegurarCarpeta(claveCedula, datosBase) {
        if (!mapa.has(claveCedula)) {
          mapa.set(claveCedula, {
            cedula: claveCedula,
            esCodigoTemporal: claveCedula.startsWith('TEMP-') || !!datosBase.esCodigoTemporal,
            nombreEstudiante: datosBase.nombreEstudiante || 'Estudiante sin nombre',
            edadEstudiante: datosBase.edadEstudiante || '',
            gradoSeccion: datosBase.gradoSeccion || 'Sin grado/sección',
            nombreRepresentante: datosBase.nombreRepresentante || '',
            cedulaRepresentante: datosBase.cedulaRepresentante || '',
            telefonoRepresentante: datosBase.telefonoRepresentante || '',
            estado: datosBase.estado || 'Abierto',
            expedienteId: datosBase.expedienteId || null,
            expedientes: [],
            actas: [],
            ultimaFecha: datosBase.fecha || 0,
          });
        }
        return mapa.get(claveCedula);
      }

      // 1. Registrar carpetas desde expedientes
      expedientes.forEach((exp) => {
        const ced = normalizarCedula(exp.cedulaEstudiante, exp.esCodigoTemporal) || `SIN-CEDULA-${exp.id}`;
        const carpeta = asegurarCarpeta(ced, {
          ...exp,
          expedienteId: exp.id,
          fecha: exp.fechaApertura || 0,
        });
        carpeta.expedientes.push(exp);
        if (!carpeta.expedienteId) carpeta.expedienteId = exp.id;
        if (exp.estado) carpeta.estado = exp.estado;
        if (exp.nombreEstudiante) carpeta.nombreEstudiante = exp.nombreEstudiante;
        if (exp.edadEstudiante) carpeta.edadEstudiante = exp.edadEstudiante;
        if (exp.gradoSeccion) carpeta.gradoSeccion = exp.gradoSeccion;
        if (exp.nombreRepresentante) carpeta.nombreRepresentante = exp.nombreRepresentante;
        if (exp.cedulaRepresentante) carpeta.cedulaRepresentante = exp.cedulaRepresentante;
        if (exp.telefonoRepresentante) carpeta.telefonoRepresentante = exp.telefonoRepresentante;
        if ((exp.fechaApertura || 0) > carpeta.ultimaFecha) carpeta.ultimaFecha = exp.fechaApertura;
      });

      // 2. Agrupar actas dentro de su carpeta por cédula
      actas.forEach((acta) => {
        const expRel = acta.expedienteId ? expedientes.find(e => e.id === acta.expedienteId) : null;
        const rawCed = acta.cedulaEstudiante || expRel?.cedulaEstudiante || '';
        const ced = normalizarCedula(rawCed, acta.esCodigoTemporal || expRel?.esCodigoTemporal)
          || (expRel ? `SIN-CEDULA-${expRel.id}` : `SIN-CEDULA-ACTA`);

        const carpeta = asegurarCarpeta(ced, {
          cedulaEstudiante: ced,
          esCodigoTemporal: acta.esCodigoTemporal || expRel?.esCodigoTemporal,
          nombreEstudiante: acta.nombreEstudiante || expRel?.nombreEstudiante || 'Estudiante sin nombre',
          edadEstudiante: acta.edadEstudiante || expRel?.edadEstudiante || '',
          gradoSeccion: acta.gradoSeccion || expRel?.gradoSeccion || 'Sin grado/sección',
          nombreRepresentante: acta.nombreRepresentante || expRel?.nombreRepresentante || '',
          cedulaRepresentante: acta.cedulaRepresentante || expRel?.cedulaRepresentante || '',
          telefonoRepresentante: acta.telefonoRepresentante || expRel?.telefonoRepresentante || '',
          estado: expRel?.estado || 'Abierto',
          expedienteId: expRel?.id || acta.expedienteId || null,
          fecha: acta.fecha || 0,
        });

        carpeta.actas.push(acta);
        if ((acta.fecha || 0) > carpeta.ultimaFecha) carpeta.ultimaFecha = acta.fecha;
        if ((!carpeta.nombreEstudiante || carpeta.nombreEstudiante === 'Estudiante sin nombre') && acta.nombreEstudiante) {
          carpeta.nombreEstudiante = acta.nombreEstudiante;
        }
        if ((!carpeta.gradoSeccion || carpeta.gradoSeccion === 'Sin grado/sección') && acta.gradoSeccion) {
          carpeta.gradoSeccion = acta.gradoSeccion;
        }
      });

      // 3. Ordenar actas cronológicamente por fecha de actuación y carpetas numéricamente por cédula
      let resultado = Array.from(mapa.values()).map((c) => {
        c.actas.sort((a, b) => (a.fecha || 0) - (b.fecha || 0));
        c.totalActas = c.actas.length;
        return c;
      });

      resultado.sort((a, b) => compararPorCedula(a.cedula, b.cedula));

      const q = String(busqueda || '').trim().toLowerCase();
      if (q) {
        const qSinGuion = q.replace(/[-.\s]/g, '');
        resultado = resultado.filter((c) => {
          const cedLimpia = c.cedula.toLowerCase().replace(/[-.\s]/g, '');
          return (
            c.cedula.toLowerCase().includes(q) ||
            cedLimpia.includes(qSinGuion) ||
            (c.nombreEstudiante || '').toLowerCase().includes(q) ||
            (c.gradoSeccion || '').toLowerCase().includes(q)
          );
        });
      }

      return resultado;
    },

    obtenerCarpeta(cedula) {
      const norm = normalizarCedula(cedula);
      return this.listarCarpetas('').find(c => c.cedula === norm || c.cedula === cedula) || null;
    }
  };

  /* =========================================================
     RESPALDO (EXPORTAR / IMPORTAR JSON)
     ========================================================= */
  const Respaldo = {
    exportar() {
      return {
        app: 'Defensoría Escolar Pro',
        version: '1.4.0',
        fechaExportacion: new Date().toISOString(),
        config: Config.obtener(),
        expedientes: Expedientes.listar(),
        actas: Actas.listar(),
      };
    },

    importar(datos, modo = 'combinar') {
      if (!datos || typeof datos !== 'object' || (!Array.isArray(datos.expedientes) && !Array.isArray(datos.actas))) {
        throw new Error('El archivo seleccionado no tiene un formato válido de respaldo.');
      }

      const expEntrantes = Array.isArray(datos.expedientes) ? datos.expedientes : [];
      const actasEntrantes = Array.isArray(datos.actas) ? datos.actas : [];

      let expFinales = [];
      let actasFinales = [];

      if (modo === 'reemplazar') {
        expFinales = expEntrantes;
        actasFinales = actasEntrantes;
        if (datos.config && typeof datos.config === 'object') {
          Config.guardar(datos.config);
        }
      } else {
        const expActuales = Expedientes.listar();
        const actasActuales = Actas.listar();
        const mapaExp = new Map(expActuales.map(e => [e.id, e]));
        expEntrantes.forEach(e => {
          if (e && e.id && !mapaExp.has(e.id)) mapaExp.set(e.id, e);
        });
        expFinales = Array.from(mapaExp.values());

        const mapaActas = new Map(actasActuales.map(a => [a.id, a]));
        actasEntrantes.forEach(a => {
          if (a && a.id && !mapaActas.has(a.id)) mapaActas.set(a.id, a);
        });
        actasFinales = Array.from(mapaActas.values());

        if (!Config.estaConfigurado() && datos.config && typeof datos.config === 'object') {
          Config.guardar(datos.config);
        }
      }

      guardarPersistente(CLAVES.EXPEDIENTES, expFinales);
      guardarPersistente(CLAVES.ACTAS, actasFinales);

      return {
        expedientesTotal: expFinales.length,
        actasTotal: actasFinales.length,
        expedientesImportados: expEntrantes.length,
        actasImportadas: actasEntrantes.length,
      };
    }
  };

  /* =========================================================
     UTILIDADES GENERALES
     ========================================================= */
  function formatearFecha(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleDateString('es-VE', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    });
  }

  function formatearFechaCorta(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleDateString('es-VE', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });
  }

  function calcularEdad(cedulaOEdad) {
    // Si es un número directo, devolverlo
    const num = parseInt(cedulaOEdad, 10);
    if (!isNaN(num) && num < 100) return num;
    return null;
  }

  function nombreMes(ts) {
    return new Date(ts).toLocaleDateString('es-VE', { month: 'long', year: 'numeric' });
  }

  return {
    Config,
    Expedientes,
    Actas,
    Archivo,
    Respaldo,
    normalizarCedula,
    extraerNumeroCedula,
    formatearFecha,
    formatearFechaCorta,
    calcularEdad,
    nombreMes,
    uid,
  };
})();
