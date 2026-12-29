// =========================================================================
// DEFENSORÍA ESCOLAR PRO - Sistema de Licencias QR Único por Dispositivo
// 100% Offline (qrcode.min.js + jsQR.min.js) · Clave Maestra: Lorita.5
// =========================================================================

const Licencias = (() => {
  const CLAVE_MAESTRA = 'Lorita.5';
  const LS = {
    DEVICE_ID: 'dep_device_unique_id_v1',
    TIPO: 'dep_lic_tipo_v2',
    INICIO: 'dep_lic_inicio_v2',
    FIN: 'dep_lic_fin_v2',
    ULTIMA: 'dep_lic_ultima_v2',
    DOCENTE: 'dep_lic_docente_v2',
    CEDULA: 'dep_lic_cedula_v2',
    FIRMA: 'dep_lic_firma_v2',
  };

  function obtenerDeviceId() {
    try {
      let id = localStorage.getItem(LS.DEVICE_ID);
      if (!id) {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let p1 = '';
        let p2 = '';
        for (let i = 0; i < 4; i++) p1 += chars[Math.floor(Math.random() * chars.length)];
        for (let i = 0; i < 4; i++) p2 += chars[Math.floor(Math.random() * chars.length)];
        id = `DEP-${p1}-${p2}`;
        localStorage.setItem(LS.DEVICE_ID, id);
      }
      return id;
    } catch (_) {
      return 'DEP-LOCAL-0001';
    }
  }

  function calcularFirma(deviceId, cedula, dias, emitidoTs) {
    const base = `${CLAVE_MAESTRA}|${String(deviceId).trim().toUpperCase()}|${String(cedula).replace(/\D/g, '')}|${dias}|${emitidoTs}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x1b873593;
    for (let i = 0; i < base.length; i++) {
      const c = base.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
  }

  function generarPayloadQR({ nombre, cedula, deviceId, dias }) {
    const emitido = Date.now();
    const cedLimpia = String(cedula || '').replace(/\D/g, '');
    const devLimpio = String(deviceId || '').trim().toUpperCase();
    const dNum = parseInt(dias, 10) || 365;
    const firma = calcularFirma(devLimpio, cedLimpia, dNum, emitido);
    return JSON.stringify({
      app: 'DEP',
      v: 2,
      n: String(nombre || '').trim(),
      c: cedLimpia,
      d: devLimpio,
      dias: dNum,
      ts: emitido,
      sig: firma,
    });
  }

  function activarConQR(rawTexto, cedulaIngresada = '', nombreIngresado = '') {
    let data;
    try {
      data = JSON.parse(String(rawTexto || '').trim());
    } catch (_) {
      return { ok: false, mensaje: 'El código QR no es válido para Defensoría Escolar Pro.' };
    }

    if (!data || data.app !== 'DEP' || !data.d || !data.c || !data.dias || !data.ts || !data.sig) {
      return { ok: false, mensaje: 'Formato de QR no reconocido. Solicita un QR oficial a la Administradora.' };
    }

    const miDevice = obtenerDeviceId().toUpperCase();
    if (String(data.d).toUpperCase() !== miDevice) {
      return {
        ok: false,
        mensaje: `Este código QR pertenece a otro dispositivo (${data.d}) y no puede usarse en este equipo (${miDevice}).`,
      };
    }

    const cedCheck = String(cedulaIngresada || '').replace(/\D/g, '');
    if (cedCheck && cedCheck !== String(data.c)) {
      return {
        ok: false,
        mensaje: 'La cédula ingresada no coincide con la registrada en este código QR.',
      };
    }

    const firmaEsperada = calcularFirma(data.d, data.c, data.dias, data.ts);
    if (firmaEsperada !== data.sig) {
      return { ok: false, mensaje: 'Firma de seguridad inválida o código QR alterado.' };
    }

    const ahora = Date.now();
    const fin = ahora + parseInt(data.dias, 10) * 24 * 60 * 60 * 1000;
    const tipo = parseInt(data.dias, 10) <= 15 ? 'PRUEBA' : 'ANUAL';
    const nombreFinal = String(nombreIngresado || data.n || 'Defensor(a) Escolar').trim();

    localStorage.setItem(LS.TIPO, tipo);
    localStorage.setItem(LS.INICIO, String(ahora));
    localStorage.setItem(LS.FIN, String(fin));
    localStorage.setItem(LS.ULTIMA, String(ahora));
    localStorage.setItem(LS.DOCENTE, nombreFinal);
    localStorage.setItem(LS.CEDULA, String(data.c));
    localStorage.setItem(LS.FIRMA, data.sig);

    return { ok: true, tipo, dias: parseInt(data.dias, 10), docente: nombreFinal };
  }

  function activar(codigo) {
    const limpio = String(codigo || '').trim();
    if (limpio === CLAVE_MAESTRA) {
      const ahora = Date.now();
      const fin = ahora + 3650 * 24 * 60 * 60 * 1000;
      localStorage.setItem(LS.TIPO, 'ADMIN');
      localStorage.setItem(LS.INICIO, String(ahora));
      localStorage.setItem(LS.FIN, String(fin));
      localStorage.setItem(LS.ULTIMA, String(ahora));
      localStorage.setItem(LS.DOCENTE, 'Administradora General');
      localStorage.setItem(LS.CEDULA, 'ADMIN');
      return { ok: true, tipo: 'ADMIN', dias: 3650, esAdmin: true };
    }
    return {
      ok: false,
      mensaje: 'Para activar tu licencia usa tu Código QR único (Cámara o Galería). Solo la Administradora usa clave maestra.',
    };
  }

  function verificar() {
    const ahora = Date.now();
    const tipo = localStorage.getItem(LS.TIPO);
    const fin = parseInt(localStorage.getItem(LS.FIN) || '0', 10);
    const ultima = parseInt(localStorage.getItem(LS.ULTIMA) || '0', 10);

    if (!tipo || !fin) {
      return { activa: false, valida: false, estado: 'sin_licencia', motivo: 'sin_licencia' };
    }
    if (ultima && ahora < ultima - 60000) {
      return { activa: false, valida: false, estado: 'reloj_alterado', motivo: 'reloj_alterado' };
    }
    if (ahora >= fin) {
      return { activa: false, valida: false, estado: 'expirada', motivo: 'expirada' };
    }
    localStorage.setItem(LS.ULTIMA, String(ahora));
    return { activa: true, valida: true, estado: 'activa', tipo };
  }

  function obtenerInfo() {
    return {
      tipo: localStorage.getItem(LS.TIPO) || 'NINGUNA',
      inicio: parseInt(localStorage.getItem(LS.INICIO) || '0', 10),
      fin: parseInt(localStorage.getItem(LS.FIN) || '0', 10),
      docente: localStorage.getItem(LS.DOCENTE) || '',
      cedula: localStorage.getItem(LS.CEDULA) || '',
      deviceId: obtenerDeviceId(),
    };
  }

  function diasRestantes() {
    const info = obtenerInfo();
    if (!info.fin) return 0;
    const diff = info.fin - Date.now();
    return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
  }

  function formatearFecha(ts) {
    if (!ts) return '--/--/----';
    const d = new Date(ts);
    return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  return {
    activar,
    activarConQR,
    generarPayloadQR,
    obtenerDeviceId,
    verificar,
    obtenerInfo,
    diasRestantes,
    formatearFecha,
  };
})();
window.Licencias = Licencias;
