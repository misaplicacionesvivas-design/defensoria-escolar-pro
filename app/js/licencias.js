// ============================================================
// DEFENSORÍA ESCOLAR PRO - Módulo de Licencias y Activación
// Codificación UTF-8
// ============================================================

const Licencias = (() => {

  // Códigos válidos de activación
  const CODIGOS = {
    'PRUEBA7':     { tipo: 'prueba', dias: 7 },
    'DEFENSOR2026':{ tipo: 'anual',  dias: 365 },
    'RENUEVA2027': { tipo: 'anual',  dias: 365 },
  };

  // Claves en localStorage
  const LS = {
    TIPO:          'dep_lic_tipo',
    FECHA_INICIO:  'dep_lic_inicio',
    FECHA_FIN:     'dep_lic_fin',
    ULTIMA_APERTURA: 'dep_ultima_apertura',
    ACTIVADO:      'dep_activado',
  };

  /* ---------------------------------------------------------
     ACTIVAR LICENCIA
     --------------------------------------------------------- */
  function activar(codigo) {
    const upper = codigo.trim().toUpperCase();
    const info = CODIGOS[upper];
    if (!info) return { ok: false, mensaje: 'Código de activación inválido. Verifica e inténtalo de nuevo.' };

    const ahora = Date.now();
    const fin = ahora + info.dias * 24 * 60 * 60 * 1000;

    // Si venía en prueba, conservar datos institucionales (ya están en localStorage)
    // Solo actualizar la licencia
    localStorage.setItem(LS.TIPO,         info.tipo);
    localStorage.setItem(LS.FECHA_INICIO, String(ahora));
    localStorage.setItem(LS.FECHA_FIN,    String(fin));
    localStorage.setItem(LS.ULTIMA_APERTURA, String(ahora));
    localStorage.setItem(LS.ACTIVADO,     '1');

    return { ok: true, tipo: info.tipo, dias: info.dias };
  }

  /* ---------------------------------------------------------
     VERIFICAR ESTADO AL ABRIR
     Retorna: 'ok' | 'vencida' | 'reloj_atrasado' | 'sin_activar'
     --------------------------------------------------------- */
  function verificar() {
    if (!localStorage.getItem(LS.ACTIVADO)) return 'sin_activar';

    const ahora = Date.now();
    const ultimaApertura = parseInt(localStorage.getItem(LS.ULTIMA_APERTURA) || '0', 10);
    const fechaFin = parseInt(localStorage.getItem(LS.FECHA_FIN) || '0', 10);

    // Protección anti-retroceso del reloj (tolerancia de 60 segundos)
    if (ultimaApertura > 0 && ahora < ultimaApertura - 60000) {
      return 'reloj_atrasado';
    }

    // Actualizar última apertura
    localStorage.setItem(LS.ULTIMA_APERTURA, String(ahora));

    // Verificar vencimiento
    if (ahora > fechaFin) return 'vencida';

    return 'ok';
  }

  /* ---------------------------------------------------------
     INFORMACIÓN ACTUAL DE LICENCIA
     --------------------------------------------------------- */
  function obtenerInfo() {
    return {
      tipo:        localStorage.getItem(LS.TIPO) || null,
      inicio:      parseInt(localStorage.getItem(LS.FECHA_INICIO) || '0', 10),
      fin:         parseInt(localStorage.getItem(LS.FECHA_FIN) || '0', 10),
      activado:    !!localStorage.getItem(LS.ACTIVADO),
    };
  }

  /* ---------------------------------------------------------
     DÍAS RESTANTES
     --------------------------------------------------------- */
  function diasRestantes() {
    const info = obtenerInfo();
    if (!info.activado) return 0;
    const diff = info.fin - Date.now();
    return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
  }

  /* ---------------------------------------------------------
     FORMATEAR FECHA
     --------------------------------------------------------- */
  function formatearFecha(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('es-VE', {
      day: '2-digit', month: 'long', year: 'numeric'
    });
  }

  return { activar, verificar, obtenerInfo, diasRestantes, formatearFecha };
})();
