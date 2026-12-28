const Chatbot = (() => {
  const STORAGE_KEY_API = 'dep_gemini_api_key';
  const GEMINI_MODELO = 'gemini-3.5-flash-lite';
  const NETLIFY_PROXY_URL = '/.netlify/functions/gemini';

  const INSTRUCCION_SISTEMA_GEMINI =
    'Eres un acompañante práctico y cercano para Defensores Escolares en Venezuela (docentes acreditados que no son abogados). ' +
    'Conversas de manera 100% natural, cálida, clara y humana, como un colega experimentado hablando por chat, para que el docente sepa exactamente qué hacer paso a paso.\n\n' +
    'Reglas de conversación:\n' +
    '1. NUNCA uses plantillas rígidas ni repitas saludos o advertencias legales mecánicas en cada turno. Responde directo a lo que el colega acaba de contar, con párrafos cortos y claros.\n' +
    '2. Mantén el hilo real de la conversación: recuerda lo que ya te contó el docente antes. Orienta brevemente sobre lo inmediato y haz UNA sola pregunta práctica para avanzar (edad aproximada del estudiante, si ya hablaron con el representante o si hay riesgo físico). Nunca repitas preguntas ya respondidas.\n' +
    '3. Habla en lenguaje sencillo y cotidiano. Cuando cites un artículo de la LOPNNA, LOE o CRBV, explica primero qué significa en la práctica y luego pon el artículo entre paréntesis (ej. "escucha su versión con calma en privado (Art. 80 LOPNNA)").\n' +
    '4. Cuida los límites de rol: la Defensoría Educativa orienta, media y promueve derechos; no sanciona, no investiga delitos ni sustituye al CPNNA, al Ministerio Público ni a tribunales.\n' +
    '5. Indica qué documento o derivación usar en palabras claras (citación al representante, acta de orientación, acuerdo conciliatorio o remisión al CPNNA/CMDNNA).\n' +
    '6. Nunca pidas ni repitas nombres reales, cédulas ni datos identificables de niños, niñas o adolescentes.\n' +
    '7. En infracciones o hechos graves, aclara por edad: menores de 14 años solo reciben medidas de protección ante el CPNNA (Art. 532 LOPNNA); desde los 14 años puede intervenir la Fiscalía especializada en adolescentes (Art. 531 LOPNNA).';

  const BASE_LEGAL = [
    { id: 'art-80', articulo: 'Art. 80 LOPNNA', titulo: 'Derecho a opinar y ser oído', resumen: 'Todo NNA tiene derecho a expresar su opinión libremente y a ser escuchado antes de tomar decisiones que le afecten.' },
    { id: 'art-91', articulo: 'Art. 91 LOPNNA', titulo: 'Deber de denunciar amenazas y violaciones', resumen: 'Directivos y docentes deben denunciar ante el CPNNA o Fiscalía cualquier amenaza o violación de derechos (en máximo 48 horas si el agresor es representante).' },
    { id: 'art-56-57', articulo: 'Arts. 56 y 57 LOPNNA', titulo: 'Integridad personal y disciplina escolar', resumen: 'Prohíbe el castigo físico o humillante; la disciplina escolar debe respetar la dignidad del estudiante.' },
    { id: 'art-53-54', articulo: 'Arts. 53 y 54 LOPNNA', titulo: 'Derecho a la educación y deber de los padres', resumen: 'Garantiza la permanencia escolar y obliga a los representantes a asegurar la asistencia regular.' },
    { id: 'art-201-204', articulo: 'Arts. 201-204 LOPNNA', titulo: 'Atribuciones de las Defensorías Educativas', resumen: 'Orientan, median y concilian; no imponen sanciones ni sustituyen al CPNNA o Ministerio Público.' },
    { id: 'art-531-532', articulo: 'Arts. 531 y 532 LOPNNA', titulo: 'Menores y mayores de 14 años', resumen: 'Menores de 14 años reciben medidas de protección (CPNNA); desde los 14 años aplica responsabilidad penal adolescente.' }
  ];

  function obtenerApiKey() {
    try { return (localStorage.getItem(STORAGE_KEY_API) || '').trim(); } catch (_) { return ''; }
  }

  function guardarApiKey(clave) {
    try {
      const limpia = String(clave || '').trim();
      if (limpia) localStorage.setItem(STORAGE_KEY_API, limpia);
      else localStorage.removeItem(STORAGE_KEY_API);
      return true;
    } catch (_) { return false; }
  }

  function tieneApiKey() { return true; }

  function obtenerModoActual() {
    const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
    return { online, apiKeyConfigurada: true, modo: online ? 'online' : 'offline', modelo: GEMINI_MODELO };
  }

  function normalizarTexto(txt) {
    return String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function detectarEscenarioLocal(textoUsuario, historialChat = []) {
    const todo = normalizarTexto(historialChat.map((m) => m.texto || m.text || '').join(' ') + ' ' + textoUsuario);

    if (/acoso|bullying|buling|burl|hostig|esclar/.test(todo)) {
      return {
        tipoActa: 'Acta de Orientación y Acuerdo de Convivencia',
        urgente: false,
        articulos: ['Art. 56 LOPNNA', 'Art. 80 LOPNNA', 'Art. 202 LOPNNA'],
        respuesta:
          'En casos de **acoso escolar**, lo principal es frenar el hostigamiento sin exponer al estudiante afectado:\n\n' +
          '1. **Escucha por separado:** Conversa primero con quien sufre el acoso para darle apoyo y luego con quien lo ejerce, siempre por separado (Art. 80 LOPNNA).\n' +
          '2. **Cita a los representantes por separado:** No los confrontes juntos al inicio; acuerda medidas de seguimiento con cada familia.\n' +
          '3. **Deja constancia:** Levanta un **Acta de Orientación y Compromiso** y haz seguimiento en el aula.\n\n' +
          '¿El acoso está siendo verbal/digital o ya hubo agresiones físicas?'
      };
    }

    if (/maltrato|golpe|abuso|violencia|moreton|pega|agresion/.test(todo)) {
      return {
        tipoActa: 'Remisión Urgente al CPNNA / Fiscalía',
        urgente: true,
        articulos: ['Art. 91 LOPNNA', 'Art. 56 LOPNNA'],
        respuesta:
          'Aquí hay indicios de **vulneración de integridad personal** y debemos actuar con cuidado:\n\n' +
          '1. **No interrogues ni confrontes:** Resguarda al estudiante y escucha su relato espontáneo sin presionarlo (Art. 80 LOPNNA).\n' +
          '2. **Notificación obligatoria:** Si viene de un familiar o adulto, remite el caso de inmediato (máximo **48 horas**) al **CPNNA** o al **Ministerio Público** (Art. 91 LOPNNA).\n\n' +
          '¿El presunto agresor es un familiar o alguien dentro del plantel?'
      };
    }

    if (/inasistencia|desercion|abandono|no viene|falta a clase/.test(todo)) {
      return {
        tipoActa: 'Citación de Representante y Acta de Compromiso Escolar',
        urgente: false,
        articulos: ['Art. 53 LOPNNA', 'Art. 54 LOPNNA', 'Art. 202 LOPNNA'],
        respuesta:
          'Ante **inasistencias reiteradas**, nuestro foco es rescatar la escolaridad:\n\n' +
          '1. **Citación formal:** Contacta al representante por teléfono o citación escrita para conocer la causa real.\n' +
          '2. **Acuerdo de asistencia:** Firma un **Acta de Compromiso** para reincorporar al estudiante (Art. 54 LOPNNA).\n' +
          '3. **Si no comparece:** Tras dos citaciones sin respuesta, notifica al **CPNNA**.\n\n' +
          '¿Ya lograste comunicarte con algún familiar del estudiante?'
      };
    }

    if (/14|catorce|arma|droga|hurto|robo|infraccion|delito|lesion/.test(todo)) {
      return {
        tipoActa: 'Informe de Remisión (CPNNA / Fiscalía Especializada)',
        urgente: true,
        articulos: ['Art. 531 LOPNNA', 'Art. 532 LOPNNA', 'Art. 91 LOPNNA'],
        respuesta:
          'En **hechos graves o posibles infracciones**, la edad define el procedimiento:\n\n' +
          '• **Menor de 14 años:** No tiene responsabilidad penal; se resguarda, se llama al representante y se remite al **CPNNA** para medidas de protección (Art. 532 LOPNNA).\n' +
          '• **De 14 años en adelante:** Se llama al representante y se notifica de inmediato a la **Fiscalía Especializada en Adolescentes** y al CPNNA, sin requisar ni interrogar por cuenta propia (Art. 531 LOPNNA).\n\n' +
          '¿Qué edad aproximada tiene el estudiante involucrado?'
      };
    }

    return {
      tipoActa: 'Acta de Orientación Escolar',
      urgente: false,
      articulos: ['Art. 80 LOPNNA', 'Art. 201-204 LOPNNA'],
      respuesta:
        'Entendido, colega. Para orientarte paso a paso según la LOPNNA:\n\n' +
        '1. **Primer paso:** Escucha con calma al estudiante en privado para conocer su versión (Art. 80 LOPNNA).\n' +
        '2. **Rol de Defensoría:** Orientamos, mediamos y levantamos acta de acuerdos sin aplicar sanciones punitivas.\n\n' +
        'Cuéntame un poco más (sin nombres reales): **¿qué edad tiene el estudiante y qué ocurrió exactamente?**'
    };
  }

  function generarRespuestaOffline(textoUsuario, historialChat = []) {
    const escenario = detectarEscenarioLocal(textoUsuario, historialChat);
    return {
      texto: escenario.respuesta,
      articulos: escenario.articulos,
      tipoActa: escenario.tipoActa,
      sugerenciaActa: escenario.tipoActa,
      urgente: escenario.urgente,
      modo: 'offline'
    };
  }

  function construirHistorialGemini(historialChat = []) {
    const recientes = Array.isArray(historialChat) ? historialChat.slice(-8) : [];
    const contenidos = [];
    for (const item of recientes) {
      const texto = String(item.texto || item.text || '').trim();
      if (!texto) continue;
      const rol = item.emisor === 'usuario' || item.role === 'user' ? 'user' : 'model';
      if (contenidos.length > 0 && contenidos[contenidos.length - 1].role === rol) {
        contenidos[contenidos.length - 1].parts[0].text += '\n' + texto;
      } else {
        contenidos.push({ role: rol, parts: [{ text: texto }] });
      }
    }
    if (contenidos.length > 0 && contenidos[0].role === 'model') contenidos.shift();
    if (contenidos.length > 0 && contenidos[contenidos.length - 1].role === 'user') contenidos.pop();
    return contenidos;
  }

  async function consultarGeminiOnline(textoUsuario, historialChat = []) {
    const textoSeguro = String(textoUsuario || '').trim();
    const turnosRecientes = construirHistorialGemini(historialChat);
const analisisLocal = detectarEscenarioLocal(textoSeguro, historialChat);

    const payload = {
      systemInstruction: { parts: [{ text: INSTRUCCION_SISTEMA_GEMINI }] },
      contents: [...turnosRecientes, { role: 'user', parts: [{ text: textoSeguro }] }],
      generationConfig: { temperature: 0.75, maxOutputTokens: 1500 }
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const resp = await fetch(NETLIFY_PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      const data = await resp.json();
      if (!resp.ok) {
        const detalle = data && data.error ? data.error.message || JSON.stringify(data.error) : `HTTP ${resp.status}`;
        throw new Error(detalle);
      }

      const textoRespuesta =
        data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
          ? data.candidates[0].content.parts.map((p) => p.text || '').join('').trim()
          : '';

      if (!textoRespuesta) throw new Error('Respuesta vacía del modelo');

      const articulosDetectados = Array.from(
        new Set([
          ...analisisLocal.articulos,
          ...(textoRespuesta.match(/Arts?\.\s*\d+(?:\s*(?:y|-|al)\s*\d+)?\s*(?:LOPNNA|LOE|CRBV)?/gi) || [])
        ])
      ).slice(0, 4);

      return {
        texto: textoRespuesta,
        articulos: articulosDetectados,
        tipoActa: analisisLocal.tipoActa,
        sugerenciaActa: analisisLocal.tipoActa,
        urgente: analisisLocal.urgente,
        modo: 'online',
        modelo: GEMINI_MODELO
      };
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  async function generarRespuestaHibrida(textoUsuario, historialChat = []) {
    const estado = obtenerModoActual();
    if (estado.online) {
      try {
        return await consultarGeminiOnline(textoUsuario, historialChat);
      } catch (err) {
        const local = generarRespuestaOffline(textoUsuario, historialChat);
        const msgErr = String(err && err.message ? err.message : 'sin conexión');
        local.avisoFallback = 'Modo local activo (' + msgErr + ')';
        return local;
      }
    }
    return generarRespuestaOffline(textoUsuario, historialChat);
  }

  const MENSAJE_BIENVENIDA = {
    texto:
      '¡Hola, colega! 👋 Soy tu **Acompañante Práctico para Defensores Escolares**.\n\n' +
      'Estoy aquí para explicarte con palabras sencillas qué te toca hacer en cada situación, qué **NO** te corresponde (cuidando los límites frente al CPNNA, Ministerio Público o tribunales) y qué documento o derivación usar.\n\n' +
      'Cuéntame el caso **sin escribir nombres reales, cédulas ni datos identificables** de niños, niñas o adolescentes.',
    articulos: ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 201-204 LOPNNA'],
    tipoActa: null,
    modo: 'online'
  };

  const SUGERENCIAS_INICIALES = [
    'Estudiante de 13 años con acoso escolar (bullying)',
    'Falta de respeto reiterada al docente en aula',
    'Maltrato físico o verbal de un adulto hacia un estudiante',
    'Inasistencia reiterada y posible deserción escolar',
    'Infracción grave: diferencia entre menor de 14 y mayor de 14 años',
    'Ayúdame a redactar un acta cumpliendo el Art. 80 LOPNNA'
  ];

  return {
    generarRespuesta: generarRespuestaOffline,
    generarRespuestaOffline,
    generarRespuestaHibrida,
    obtenerApiKey,
    guardarApiKey,
    tieneApiKey,
    obtenerModoActual,
    INSTRUCCION_SISTEMA_GEMINI,
    GEMINI_MODELO,
    MENSAJE_BIENVENIDA,
    SUGERENCIAS_INICIALES,
    BASE_LEGAL
  };
})();

