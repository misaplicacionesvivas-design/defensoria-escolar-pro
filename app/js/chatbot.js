// ============================================================
// DEFENSORÍA ESCOLAR PRO - Acompañante Práctico Híbrido
// Motor Online : Google Gemini 2.5 Flash (diálogo cercano + base documental)
// Motor Offline: Motor Local Documental con Memoria Conversacional y Matriz de Escenarios
// ============================================================

const Chatbot = (() => {

  // ============================================================
  // ESPACIO PARA CLAVE API PREDETERMINADA DE GOOGLE AI STUDIO
  // Pega aquí tu clave si deseas dejarla configurada por defecto
  // (también puede pegarse o actualizarse desde "Ajustes del Chat" ⚙️):
  // ============================================================
  const GEMINI_API_KEY_PREDETERMINADA = '';

  const STORAGE_KEY_API = 'dep_gemini_api_key';
  const GEMINI_MODELO = 'gemini-2.5-flash';
  const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODELO}:generateContent`;

  const INSTRUCCION_SISTEMA_GEMINI =
    'Eres un acompañante práctico para Defensores Escolares en Venezuela (docentes acreditados que asumieron este rol y no son abogados). ' +
    'Conversa de manera 100% natural, cercana, cálida y humana, como un colega con mucha experiencia hablando por chat (estilo Gemini), para que el docente sienta confianza y sepa exactamente qué hacer.\n\n' +
    'Cómo debes conversar:\n' +
    '1. NO uses plantillas rígidas ni repitas el mismo formato o los mismos avisos en cada mensaje. Responde directo a lo que el colega te acaba de contar, con párrafos cortos y claros.\n' +
    '2. Mantén el hilo real de la conversación: si el caso apenas empieza, orienta brevemente sobre lo inmediato y haz UNA pregunta práctica y pertinente para ayudarlo a avanzar (por ejemplo, si alguien tiene muchas inasistencias: "¿Ya te has podido comunicar con su representante para saber qué pasa?"). Si te responde que ya lo intentó sin éxito, dale el siguiente paso lógico (por ejemplo: "¿Revisaste su expediente o ficha de inscripción a ver si hay algún contacto de emergencia o familiar?"). Nunca repitas preguntas que ya te respondió ni hagas preguntas que no vienen al caso.\n' +
    '3. Evita la jerga jurídica sin explicar. Si mencionas un artículo de la LOPNNA (o LOE/CRBV), explica primero con palabras sencillas qué significa en la práctica y luego pon el artículo entre paréntesis, por ejemplo: "tienes el deber de escuchar su versión con calma (Art. 80 LOPNNA)".\n' +
    '4. Cuida siempre el límite del rol de forma natural cuando corresponda: la Defensoría Educativa orienta, media y promueve derechos; no sanciona, no investiga delitos ni sustituye al CPNNA, al Ministerio Público ni a un tribunal.\n' +
    '5. Cuando orientes sobre cómo documentar o cerrar el paso, sugiere el documento o derivación exacta en lenguaje claro (citación al representante, acta de orientación, acuerdo conciliatorio o remisión al CPNNA/CMDNNA).\n' +
    '6. Nunca pidas ni repitas nombres reales, cédulas ni datos identificables de niños, niñas o adolescentes. Usa siempre referencias genéricas ("el estudiante", "el representante").\n' +
    '7. En posibles infracciones o hechos graves, aclara de forma práctica la diferencia por edad: menores de 14 años solo reciben medidas de protección ante el CPNNA (Art. 532 LOPNNA); desde los 14 años puede intervenir también la Fiscalía especializada en adolescentes (Art. 531 LOPNNA).';

  /* =========================================================
     BASE DE CONOCIMIENTO DE RESPALDO (LOPNNA + CRBV + LOE)
     ========================================================= */
  const BASE_LEGAL = [
    { art: 'Art. 78 CRBV', texto: 'Los niños, niñas y adolescentes son sujetos plenos de derecho y estarán protegidos por la legislación, órganos y tribunales especializados. El Estado, las familias y la sociedad asegurarán, con prioridad absoluta, protección integral.' },
    { art: 'Art. 49 CRBV', texto: 'El debido proceso se aplicará a todas las actuaciones judiciales y administrativas; toda persona tiene derecho a ser oída, notificada y ejercer su defensa.' },
    { art: 'Art. 102 CRBV', texto: 'La educación es un derecho humano y un deber social fundamental, democrática, gratuita y obligatoria.' },
    { art: 'Art. 32 LOPNNA', texto: 'Derecho a la integridad personal física, psíquica y moral. Prohibición de maltrato o trato cruel.' },
    { art: 'Art. 32-A LOPNNA', texto: 'Derecho al buen trato y educación no violenta basada en el respeto recíproco. Prohíbe castigos físicos o humillantes.' },
    { art: 'Art. 33 LOPNNA', texto: 'Protección contra cualquier forma de abuso, acoso o explotación sexual.' },
    { art: 'Art. 53 LOPNNA', texto: 'Derecho a la educación gratuita y obligatoria, sin discriminación ni exclusiones.' },
    { art: 'Art. 54 LOPNNA', texto: 'Obligación inmediata de padres, representantes o responsables de garantizar inscripción y asistencia escolar regular.' },
    { art: 'Art. 56 LOPNNA', texto: 'Derecho de niños y adolescentes a ser respetados por sus educadores.' },
    { art: 'Art. 57 LOPNNA', texto: 'Disciplina escolar acorde con derechos y garantías. Prohíbe castigos físicos, humillantes, colectivos o exclusión por embarazo.' },
    { art: 'Art. 65 LOPNNA', texto: 'Derecho al honor, reputación, propia imagen y confidencialidad de identidad.' },
    { art: 'Art. 80 LOPNNA', texto: 'Derecho a opinar y ser oído en todos los asuntos y procedimientos escolares o administrativos que les conciernan.' },
    { art: 'Art. 86 LOPNNA', texto: 'Derecho de niños y adolescentes a defender sus derechos y acudir directamente ante Defensorías o autoridades competentes.' },
    { art: 'Art. 91 LOPNNA', texto: 'Deber obligatorio de directivos y docentes de denunciar amenazas o violaciones ante CPNNA o Fiscalía (aviso a padres en 48 h si ellos son agresores).' },
    { art: 'Art. 93 LOPNNA', texto: 'Deberes de niños y adolescentes: respetar a educadores, cumplir normas de convivencia escolar y deberes académicos conforme a su edad.' },
    { art: 'Art. 158 LOPNNA', texto: 'Consejo de Protección de Niños, Niñas y Adolescentes (CPNNA), órgano administrativo municipal protector.' },
    { art: 'Art. 201-204 LOPNNA', texto: 'Defensorías Escolares de NNA: orientación, promoción de derechos, conciliación voluntaria permitida y remisión.' },
    { art: 'Art. 308-317 LOPNNA', texto: 'Procedimiento de conciliación ante Defensorías: voluntario y confidencial; PROHIBIDO en delitos, abuso sexual o violencia/maltrato grave.' },
    { art: 'Art. 531 LOPNNA', texto: 'Sistema Penal de Responsabilidad del Adolescente: aplicable únicamente a adolescentes desde 14 hasta menos de 18 años por hechos punibles.' },
    { art: 'Art. 532 LOPNNA', texto: 'Menores de 14 años están exentos de responsabilidad penal ordinaria; solo proceden medidas de protección exclusivas del CPNNA.' },
    { art: 'Art. 6 (3.5) LOE', texto: 'La escuela como espacio de convivencia pacífica, cultura de paz y mediación escolar.' },
    { art: 'DT-1 Num. 1 y 10 LOE', texto: 'Todo procedimiento disciplinario escolar garantiza debido proceso y medidas alternas pedagógicas de resolución de conflictos (MARC).' },
    { art: 'DT-1 Num. 5 LOE', texto: 'Falta grave del docente aplicar castigos corporales, humillantes, violencia o negligencia protectora.' },
  ];

  /* =========================================================
     GESTIÓN DE API KEY (Google AI Studio)
     ========================================================= */
  function obtenerApiKey() {
    try {
      const guardada = localStorage.getItem(STORAGE_KEY_API);
      if (guardada && guardada.trim()) return guardada.trim();
    } catch (_) {}
    return (GEMINI_API_KEY_PREDETERMINADA || '').trim();
  }

  function guardarApiKey(clave) {
    const limpia = String(clave || '').trim();
    try {
      if (limpia) {
        localStorage.setItem(STORAGE_KEY_API, limpia);
      } else {
        localStorage.removeItem(STORAGE_KEY_API);
      }
    } catch (_) {}
    return limpia;
  }

  function tieneApiKey() {
    return Boolean(obtenerApiKey());
  }

  function obtenerModoActual() {
    const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
    return {
      online,
      apiKeyConfigurada: tieneApiKey(),
      modoActivo: online && tieneApiKey() ? 'online' : 'offline',
    };
  }

  /* =========================================================
     DETECCIÓN DE EDAD, ESCENARIOS Y MEMORIA CONVERSACIONAL
     ========================================================= */
  function detectarEdad(texto) {
    const match = texto.match(/(\d{1,2})\s*a[ñn]os?/i);
    if (match) return parseInt(match[1], 10);
    const soloNumeroEdad = texto.match(/\btiene\s+(\d{1,2})\b/i);
    if (soloNumeroEdad) return parseInt(soloNumeroEdad[1], 10);
    if (/\b(ni[ñn]o|ni[ñn]a|preescolar|primaria)\b/i.test(texto)) return 10;
    if (/\b(adolescente|liceo|media general|bachillerato)\b/i.test(texto)) return 15;
    return null;
  }

  function sanitizarDatosIdentificables(texto) {
    return String(texto || '')
      .replace(/\b(?:C\.?I\.?|c[eé]dula)\s*[:.]?\s*[VvEe]-?\s*\d{1,3}(?:[.\s]?\d{3}){1,2}\b/gi, '[CÉDULA RESERVADA]')
      .replace(/\b[VvEe]-\s*\d{6,9}\b/g, '[CÉDULA RESERVADA]');
  }

  function notaEdadPractica(edad) {
    if (edad === null) {
      return 'Si el estudiante tiene menos de 14 años, solo interviene el CPNNA para protegerlo (Art. 532 LOPNNA); si tiene 14 años o más y hubo un delito grave, también interviene la Fiscalía especializada en adolescentes (Art. 531 LOPNNA).';
    }
    if (edad < 14) {
      return `Como tiene ${edad} años (menor de 14), no tiene responsabilidad penal y solo el CPNNA puede dictar medidas para protegerlo (Art. 532 LOPNNA).`;
    }
    return `Como tiene ${edad} años (14 o más), si el hecho es un delito grave aplica la responsabilidad penal del adolescente ante Fiscalía además del CPNNA (Art. 531 LOPNNA).`;
  }

  function obtenerFragmentosDocumentales(consulta, limite = 5) {
    if (!window.BaseLegal) return [];
    return window.BaseLegal.buscar(consulta, 'todas', limite);
  }

  function categorizarEscenario(texto) {
    return {
      abuso_sexual:
        /abuso sexual|tocamiento|acoso sexual|violaci[oó]n|manoseo|pornograf[ií]a|insinuaci[oó]n sexual|me toc[oó]|abus[oó] de/i.test(texto),
      maltrato_adulto:
        /((maltrato|golp|agresi[oó]n|grito|humilla|castigo|trato cruel|pega|empuj|maltrat[oó]|peg[oó]).*(docente|profesor|maestro|director|directivo|adulto|representante|padre|madre|padrastro|madrastra|t[ií]o|portero|personal|obrero))|((docente|profesor|maestro|director|padre|madre|representante|adulto|padrastro|madrastra|t[ií]o).*(maltrat|golpe|agred|humill|castig|amenaz|insult|pellizc|peg[oó]))|violencia (dom[eé]stica|intrafamiliar)|en (la|su) casa le peg|en el hogar|lleg[oó] con (morados|moretones|hematomas|golpes)/i.test(texto),
      falta_respeto_docente:
        /(falta de respeto|irrespet|insult|desobed|ret[oó]|groser|alz[oó] la voz|indisciplin|contest[oó] mal).*(docente|profesor|maestro|profesora|maestra|aula|clase|autoridad)|docente.*irrespetado|me falt[oó] el respeto|me insult[oó]/i.test(texto),
      acoso_escolar:
        /bullying|acoso escolar|matonismo|hostigamiento|ciberacoso|burla constante|apodos|aislamiento|intimidaci[oó]n|molestan|lo golpean sus compa[ñn]eros/i.test(texto),
      inasistencia:
        /inasistencia|ausencia|no asiste|no viene a clases|faltas? injustificada|deserci[oó]n|abandon[oó]|no regres[oó]|dej[oó] de ir|faltando mucho/i.test(texto),
      drogas:
        /droga|sustancia|marihuana|coca[ií]na|alcohol|chim[oó]|vaper|cigarro|psicotr[oó]pic/i.test(texto),
      violencia_pares:
        /pelea|golpe|arma|navaja|cuchillo|robo|hurto|lesi[oó]n|agresi[oó]n|amenaza|ri[ñn]a|se pelearon|robaron/i.test(texto),
      embarazo:
        /embarazo|embarazada|gestante|parto|maternidad/i.test(texto),
      indocumentado:
        /sin c[eé]dula|sin partida|sin documentos|indocumentado|no tiene c[eé]dula/i.test(texto),
      retencion_docs:
        /retenci[oó]n|retener|boleta|notas|t[ií]tulo|solvencia|morosidad|cobro indebido|no le quieren dar/i.test(texto),
      redaccion_acta:
        /redactar|redacci[oó]n|c[oó]mo.*acta|acta.*c[oó]mo|conectores|vicios|cita textual|pilar|qu[eé] pongo en el acta|red[aá]ctame/i.test(texto),
      edad_directa:
        /(menor|mayor).*(12|14|catorce|doce)|infracc|responsabilidad penal|edad penal/i.test(texto),
    };
  }

  function detectarEscenarioPrincipal(texto) {
    const esc = categorizarEscenario(texto);
    const ordenPrioridad = [
      'abuso_sexual',
      'maltrato_adulto',
      'acoso_escolar',
      'falta_respeto_docente',
      'inasistencia',
      'drogas',
      'violencia_pares',
      'embarazo',
      'retencion_docs',
      'indocumentado',
      'redaccion_acta',
      'edad_directa',
    ];
    for (const clave of ordenPrioridad) {
      if (esc[clave]) return clave;
    }
    return null;
  }

  function extraerContextoConversacion(historialChat = []) {
    let ultimoEscenario = null;
    let ultimaEdad = null;
    let ultimoCasoUsuario = '';
    let ultimoBotTexto = '';
    let yaPreguntoExpediente = false;
    let yaPreguntoContacto = false;

    for (let i = historialChat.length - 1; i >= 0; i--) {
      const m = historialChat[i];
      if (!m || !m.respuesta || !m.respuesta.texto) continue;

      if (m.origen !== 'usuario') {
        const botTxt = String(m.respuesta.texto);
        if (!ultimoBotTexto) ultimoBotTexto = botTxt;
        if (/expediente|ficha de inscripci[oó]n|contacto de emergencia/i.test(botTxt)) {
          yaPreguntoExpediente = true;
        }
        if (/comunicar.*representante|hablar.*representante|citado al representante/i.test(botTxt)) {
          yaPreguntoContacto = true;
        }
        if (!ultimoEscenario && m.respuesta.escenario) {
          ultimoEscenario = m.respuesta.escenario;
        }
      } else {
        const txt = String(m.respuesta.texto);
        if (ultimaEdad === null) {
          const e = detectarEdad(txt);
          if (e !== null) ultimaEdad = e;
        }
        if (!ultimoEscenario) {
          const esc = detectarEscenarioPrincipal(txt);
          if (esc && esc !== 'redaccion_acta') {
            ultimoEscenario = esc;
            ultimoCasoUsuario = txt;
          }
        }
      }
    }

    return {
      ultimoEscenario,
      ultimaEdad,
      ultimoCasoUsuario,
      ultimoBotTexto,
      yaPreguntoExpediente,
      yaPreguntoContacto,
    };
  }

  /* =========================================================
     MATRIZ OFFLINE CONVERSACIONAL POR ESCENARIOS REALES
     ========================================================= */
  function construirRespuestaEscenario(escenario, edad, textoUsuario, esContinuacion = false) {
    const prefijo = esContinuacion
      ? 'Con ese dato que me das, ajustamos el camino sin complicarnos:\n\n'
      : '';

    switch (escenario) {
      case 'abuso_sexual':
        return {
          escenario,
          texto:
            prefijo +
            `Colega, respira hondo: hiciste muy bien en consultar antes de dar cualquier paso. Aquí la prioridad total es proteger al estudiante, porque la ley exige resguardar su integridad sexual por encima de todo (Art. 33 LOPNNA).\n\n` +
            `**Lo que te toca hacer ahora mismo:**\n` +
            `• Resguarda al estudiante en un espacio tranquilo y seguro del plantel, sin dejarlo solo.\n` +
            `• Si te cuenta algo de forma espontánea, escúchalo con calma y anota sus palabras exactas entre comillas, ya que tiene derecho a expresarse sin presiones (Art. 80 LOPNNA).\n` +
            `• Avisa de inmediato a Dirección y realiza la denuncia obligatoria ante el **CPNNA y el Ministerio Público**, porque como docente tienes el deber de denunciar cualquier amenaza o abuso (Art. 91 LOPNNA). Protege por completo su identidad (Art. 65 LOPNNA).\n\n` +
            `**Cuida los límites de tu rol:** nosotros orientamos y protegemos derechos, pero NO investigamos delitos, NO interrogamos ni sustituimos al CPNNA ni al Ministerio Público. Aquí está terminantemente prohibido conciliar o buscar disculpas (Arts. 308-317 LOPNNA).\n\n` +
            `Para documentarlo, corresponde una **remisión urgente al CPNNA y al Ministerio Público** con un acta breve y objetiva.\n\n` +
            `¿El estudiante se encuentra seguro en el plantel en este momento? (No me des nombres reales ni cédulas).`,
          articulos: ['Art. 33 LOPNNA', 'Art. 65 LOPNNA', 'Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 308-317 LOPNNA'],
          tipoActa: 'remision-penal',
          sugerenciaActa: 'Remisión Urgente al CPNNA / Fiscalía',
          urgente: true,
        };

      case 'maltrato_adulto':
        return {
          escenario,
          texto:
            prefijo +
            `Colega, cuando un adulto maltrata física o verbalmente a un estudiante hay que actuar con firmeza y serenidad, porque todo niño o adolescente tiene derecho al buen trato y a estar libre de castigos físicos o humillantes (Arts. 32 y 32-A LOPNNA).\n\n` +
            `**Qué hacer en este momento:**\n` +
            `• Pon al estudiante en resguardo y verifica si necesita atención médica inmediata, ya que su salud tiene prioridad (Art. 48 LOPNNA).\n` +
            `• Escúchalo en privado y anota entre comillas lo que te exprese espontáneamente (Art. 80 LOPNNA), describiendo en el acta solo lo que ves (sin calificativos).\n` +
            `• Como docente estás obligado a denunciar este tipo de hechos ante el **CPNNA** (y al **Ministerio Público** si hay lesiones o trato cruel) para que dicten medidas de protección (Art. 91 LOPNNA).\n\n` +
            `**Recuerda hasta dónde llega tu función:** la Defensoría Educativa orienta y promueve derechos, pero NO sanciona ni investiga delitos ni sustituye al CPNNA o a un tribunal. En maltrato de adultos está prohibido conciliar o firmar acuerdos de paz (Arts. 308-317 LOPNNA).\n\n` +
            `El paso formal aquí es una **remisión urgente al CPNNA** (y Ministerio Público si aplica) junto a un **acta de orientación/constancia** objetiva.\n\n` +
            `¿El estudiante está a salvo ahorita? Cuéntame si el adulto es parte de su familia o trabajador del plantel (sin dar nombres reales).`,
          articulos: ['Art. 32-A LOPNNA', 'Art. 48 LOPNNA', 'Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 308-317 LOPNNA'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión Urgente al CPNNA',
          urgente: true,
        };

      case 'acoso_escolar':
        return {
          escenario,
          texto:
            prefijo +
            `Te acompaño con esto, colega. En los casos de acoso entre compañeros la clave es parar el hostigamiento rápido, cuidando el respeto hacia todos los estudiantes (Arts. 32-A y 57 LOPNNA).\n\n` +
            `**Por dónde empezar:**\n` +
            `• Conversa **por separado** con quien se siente afectado, con quien es señalado y con posibles testigos, anotando sus palabras sin juzgarlos, porque todos tienen derecho a ser escuchados (Art. 80 LOPNNA).\n` +
            `• Cita a los representantes de ambos para que la familia se sume a la solución (Art. 4-A LOPNNA) y busca acuerdos pedagógicos con apoyo de Orientación cuando no haya delito grave (Arts. 201-204 LOPNNA).\n` +
            `• ${notaEdadPractica(edad)}\n\n` +
            `**Ten presente tu límite:** nosotros orientamos, mediamos y promovemos derechos; NO imponemos sanciones ni expulsiones (Art. 57 LOPNNA), ni investigamos delitos ni sustituimos al CPNNA o a un tribunal. Tampoco los sientes cara a cara al inicio ni expongas datos o capturas en grupos (Art. 65 LOPNNA).\n\n` +
            `Dependiendo de la gravedad, se documenta con **citación al representante** y **acta de orientación o acuerdo conciliatorio** (o **remisión al CPNNA** si hay violencia física reiterada o amenazas).\n\n` +
            `¿Ya pudiste hablar por separado con los estudiantes, o sabes qué edad aproximada tienen?`,
          articulos: ['Art. 32-A LOPNNA', 'Art. 57 LOPNNA', 'Art. 80 LOPNNA', 'Art. 201-204 LOPNNA', edad !== null && edad >= 14 ? 'Art. 531 LOPNNA' : 'Art. 532 LOPNNA'],
          tipoActa: edad !== null && edad >= 14 ? 'remision-penal' : 'compromiso',
          sugerenciaActa: edad !== null && edad >= 14 ? 'Remisión al CPNNA / Fiscalía' : 'Acuerdo Conciliatorio y Seguimiento',
        };

      case 'falta_respeto_docente':
        return {
          escenario,
          texto:
            prefijo +
            `Te entiendo, colega; cuando hay una falta de respeto hacia un docente hay que respaldar la autoridad pedagógica, pero siempre cuidando las formas para que nadie impugne tu trabajo. La ley protege tanto el respeto que el estudiante debe a sus educadores como su derecho a un trato digno (Arts. 56, 57 y 93 LOPNNA).\n\n` +
            `**Cómo manejarlo con calma:**\n` +
            `• Pídele al docente un reporte sencillo con hechos concretos (qué pasó, dónde y cuándo), sin adjetivos como "malcriado".\n` +
            `• Escucha al estudiante con serenidad y anota su versión entre comillas antes de acordar cualquier medida (Art. 80 LOPNNA).\n` +
            `• Cita al representante para asumir compromisos juntos desde casa (Art. 54 LOPNNA) usando la mediación educativa (Arts. 201-204 LOPNNA).\n\n` +
            `**Ojo con los límites:** la Defensoría Educativa orienta y media, pero NO sanciona ni reemplaza al CPNNA o a un tribunal. Nunca avales castigos humillantes, rebaja de notas, sanciones grupales ni impedir la entrada a clases (Arts. 57 y 226 LOPNNA).\n\n` +
            `Lo ideal aquí es una **citación al representante** y un **acta de orientación o acuerdo conciliatorio** con fecha de seguimiento.\n\n` +
            `¿Ya pudiste escuchar la versión del estudiante o ya citaron al representante?`,
          articulos: ['Art. 56 LOPNNA', 'Art. 57 LOPNNA', 'Art. 80 LOPNNA', 'Art. 93 LOPNNA', 'Art. 201-204 LOPNNA'],
          tipoActa: 'compromiso',
          sugerenciaActa: 'Acta de Orientación / Acuerdo',
        };

      case 'inasistencia':
        return {
          escenario,
          texto:
            prefijo +
            `Entiendo tu preocupación, colega. Cuando un estudiante falta mucho, lo más importante es saber qué hay detrás para rescatar su escolaridad, porque la educación es un derecho obligatorio y el representante tiene el deber de garantizar su asistencia (Arts. 53 y 54 LOPNNA).\n\n` +
            `**Qué podemos hacer primero:**\n` +
            `• Revisa su registro de asistencias y ve anotando cada intento de contacto (llamadas, mensajes o citaciones).\n` +
            `• Cuando logres hablar con el estudiante, pregúntale con calidez cómo se siente y por qué ha faltado (Art. 80 LOPNNA); a veces detrás hay problemas de salud, transporte o incluso acoso.\n` +
            `• Recuerda que nosotros orientamos y acompañamos, pero NO sancionamos a las familias ni damos de baja al estudiante por inasistencias (Art. 53 LOPNNA).\n\n` +
            `Normalmente esto se encamina con una **citación al representante** y un **acta de orientación** con compromiso de asistencia; si no hay respuesta o hay abandono, se hace **remisión al CPNNA** (Art. 126 LOPNNA).\n\n` +
            `Cuéntame: ¿ya te has podido comunicar con su representante para preguntar qué está pasando?`,
          articulos: ['Art. 53 LOPNNA', 'Art. 54 LOPNNA', 'Art. 80 LOPNNA', 'Art. 126 LOPNNA'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Citación / Remisión al CPNNA',
        };

      case 'drogas':
      case 'violencia_pares':
      case 'edad_directa': {
        const esDrogas = escenario === 'drogas';
        const titulo = esDrogas
          ? 'posible consumo o porte de sustancias prohibidas'
          : escenario === 'violencia_pares'
            ? 'una pelea o hecho grave entre estudiantes'
            : 'dudas sobre cómo actuar según la edad del estudiante';
        return {
          escenario,
          texto:
            prefijo +
            `Es un caso delicado (${titulo}), pero si mantenemos la calma se maneja bien. Primero asegura que nadie corra peligro y busca atención médica si alguien está lesionado o intoxicado, porque la salud siempre va primero (Art. 48 LOPNNA).\n\n` +
            `**Pasos inmediatos:**\n` +
            `• Avisa de inmediato a Dirección y llama al representante.\n` +
            `• Escucha al estudiante con respeto, sin intimidarlo (Art. 80 LOPNNA), y anota solo lo que se observó sin divulgar nombres ni fotos (Art. 65 LOPNNA).\n` +
            `• ${notaEdadPractica(edad)}\n\n` +
            `**Límite importante:** la Defensoría orienta y canaliza, pero NO hace requisas corporales, NO investiga delitos ni sustituye al CPNNA, al Ministerio Público ni a un tribunal. Si hubo un delito grave, no se resuelve con un acuerdo informal.\n\n` +
            `Aquí toca levantar un **acta de orientación / constancia objetiva** y hacer la **remisión al CPNNA** (y al Ministerio Público si tiene 14 años o más y hay delito).\n\n` +
            `¿Todos están resguardados ahorita? Si sabes la edad aproximada del estudiante, dímela para confirmarte la ruta exacta (sin nombres reales ni cédulas).`,
          articulos: ['Art. 48 LOPNNA', 'Art. 65 LOPNNA', 'Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 531-532 LOPNNA'],
          tipoActa: edad !== null && edad >= 14 ? 'remision-penal' : 'remision-cpnna',
          sugerenciaActa: edad !== null && edad >= 14 ? 'Remisión CPNNA / Ministerio Público' : 'Remisión al CPNNA',
        };
      }

      case 'embarazo':
        return {
          escenario,
          texto:
            prefijo +
            `Aquí nuestra prioridad como Defensoría es arropar a la estudiante para que siga estudiando con tranquilidad y cuidado médico, porque la ley prohíbe excluir o presionar a una joven embarazada para que deje las clases (Arts. 53 y 57 LOPNNA).\n\n` +
            `**Cómo acompañarla:**\n` +
            `• Conversa con ella en privado para escuchar cómo se siente y qué facilidades necesita para sus consultas y evaluaciones (Arts. 50 y 80 LOPNNA).\n` +
            `• Coordina con Dirección acuerdos académicos flexibles y cita al representante para sumar apoyo familiar.\n` +
            `• Si en esa conversación surge algún indicio de abuso o de que un adulto esté involucrado, ahí sí debes denunciar de inmediato ante el **CPNNA y el Ministerio Público** (Arts. 33 y 91 LOPNNA).\n\n` +
            `Recuerda que nuestro rol orienta y protege derechos (no juzga ni sanciona) y protege su privacidad frente al resto del plantel (Art. 65 LOPNNA).\n\n` +
            `Se documenta con **citación al representante** y **acta de orientación** con acuerdos académicos (o **remisión urgente al CPNNA y Ministerio Público** si hay sospecha de abuso).\n\n` +
            `¿Ya pudiste hablar con ella en privado para saber cómo está y si su representante ya está al tanto?`,
          articulos: ['Art. 33 LOPNNA', 'Art. 50 LOPNNA', 'Art. 53 LOPNNA', 'Art. 57 LOPNNA', 'Art. 80 LOPNNA'],
          tipoActa: 'compromiso',
          sugerenciaActa: 'Acta de Orientación Escolar',
        };

      case 'indocumentado':
      case 'retencion_docs':
        return {
          escenario,
          texto:
            prefijo +
            `En esto la ley es muy clara a favor del estudiante, colega: ningún trámite administrativo ni deuda puede frenar su derecho a estudiar ni a recibir sus documentos (Arts. 22, 53 y 226 LOPNNA).\n\n` +
            `**Qué te toca hacer:**\n` +
            `• Gestiona con Dirección para que el estudiante siga asistiendo a clases, presentando evaluaciones y recibiendo sus boletines sin trabas (Art. 53 LOPNNA).\n` +
            `• Si no tiene cédula o partida, orienta al representante sobre los pasos ante el Registro Civil o SAIME mientras se mantiene su inscripción (Art. 22 LOPNNA), escuchándolos con respeto (Art. 80 LOPNNA).\n` +
            `• Si la institución insiste en negar el cupo o retener notas, remite el caso al **CPNNA** y a supervisión educativa (Art. 126 LOPNNA). Recuerda que nosotros orientamos y gestionamos derechos, pero no imponemos multas ni sustituimos al CPNNA.\n\n` +
            `Documenta el acompañamiento con un **acta de orientación** (o **remisión al CPNNA / CMDNNA** si persiste la negativa).\n\n` +
            `¿El estudiante está asistiendo a clases con normalidad ahorita o le están impidiendo entrar?`,
          articulos: ['Art. 22 LOPNNA', 'Art. 53 LOPNNA', 'Art. 80 LOPNNA', 'Art. 126 LOPNNA', 'Art. 226 LOPNNA'],
          tipoActa: 'apertura',
          sugerenciaActa: 'Acta de Orientación / Remisión',
        };

      case 'redaccion_acta':
        return {
          escenario,
          texto:
            `¡Con mucho gusto te ayudo a redactarla, colega! Un buen acta no necesita palabras rebuscadas; lo importante es que cuente los hechos claros y proteja tanto al estudiante como tu trabajo.\n\n` +
            `• Anota fecha, hora, lugar y quiénes participan (los nombres reales y cédulas van **solo** en tu documento físico, no me los pases por aquí).\n` +
            `• Describe únicamente lo que ocurrió, evitando etiquetas como "malcriado" o "agresivo".\n` +
            `• Copia entre comillas las palabras exactas del estudiante para dejar constancia de que fue escuchado (Art. 80 LOPNNA).\n` +
            `• Cierra leyendo el texto en voz alta y recogiendo las firmas (recuerda que el acta orienta, media o deriva; no sanciona ni sustituye a un tribunal).\n\n` +
            `¿Sobre qué situación quieres que armemos el borrador? (por ejemplo: inasistencias, acoso o falta de respeto).`,
          articulos: ['Art. 80 LOPNNA', 'Art. 88 LOPNNA', 'Art. 201-204 LOPNNA'],
          tipoActa: 'apertura',
          sugerenciaActa: 'Ir al Generador de Actas',
        };

      default:
        return null;
    }
  }

  function generarBorradorRedaccionCaso(escenario, edad) {
    const descripciones = {
      acoso_escolar:
        '"En fecha [FECHA], siendo las [HORA], comparece ante esta Defensoría Escolar el/la estudiante [INICIALES O CÓDIGO DE EXPEDIENTE], de [EDAD] años, quien en ejercicio de su derecho a opinar y ser oído (Art. 80 LOPNNA) expresa textualmente: \'[TRANSCRIBIR AQUÍ SUS PALABRAS EXACTAS]\'. Se deja constancia objetiva de los hechos reportados y de los acuerdos de convivencia establecidos con su representante."',
      falta_respeto_docente:
        '"En fecha [FECHA], siendo las [HORA], en esta Defensoría Escolar se recibe al docente y al estudiante [INICIALES O CÓDIGO], de [EDAD] años, acompañado de su representante. El docente expone de forma objetiva lo ocurrido en el aula el día [FECHA]. Seguidamente, garantizando su derecho a ser escuchado (Art. 80 LOPNNA), el estudiante manifiesta: \'[CITA TEXTUAL]\'. En el marco de la mediación educativa (Arts. 201-204 LOPNNA), se acuerda..."',
      maltrato_adulto:
        '"En fecha [FECHA], siendo las [HORA], se levanta constancia ante presunta afectación a la integridad personal del estudiante [INICIALES O CÓDIGO] (Arts. 32 y 32-A LOPNNA). Se describe únicamente lo observado: [SEÑALES VISIBLES O REPORTE INICIAL SIN CALIFICATIVOS]. Al ser escuchado con respeto (Art. 80 LOPNNA), el estudiante expresa: \'[CITA TEXTUAL]\'. Cumpliendo el deber de denunciar amenazas o violaciones de derechos (Art. 91 LOPNNA), se remite de inmediato al CPNNA."',
      inasistencia:
        '"En fecha [FECHA], siendo las [HORA], esta Defensoría Escolar deja constancia de las inasistencias del estudiante [INICIALES O CÓDIGO], de [EDAD] años, desde el [FECHA INICIO]. Presente su representante, se conversa sobre su deber de garantizar la asistencia regular (Art. 54 LOPNNA) y se acuerda seguimiento para el día [FECHA]."',
    };

    const textoModelo = descripciones[escenario] || descripciones.falta_respeto_docente;
    const edadNota = edad !== null
      ? `Ajusta la edad (${edad} años) y completa los corchetes solo en tu documento físico o en el Generador de Actas (no me envíes nombres reales ni cédulas por aquí).`
      : 'Completa los campos entre corchetes solo en tu documento físico o en el Generador de Actas (no me envíes nombres reales ni cédulas por aquí).';

    return {
      escenario: escenario || 'redaccion_acta',
      texto:
        `Aquí tienes un borrador sencillo adaptado a tu caso. Solo copia y llena los corchetes en tu documento físico o en el Generador de Actas (no me envíes nombres reales ni cédulas por aquí):\n\n` +
        `${textoModelo}\n\n` +
        `Recuerda dejar intactas las palabras exactas del estudiante entre comillas para demostrar que fue escuchado (Art. 80 LOPNNA). ${edadNota}`,
      articulos: ['Art. 80 LOPNNA', 'Art. 201-204 LOPNNA'],
      tipoActa: escenario === 'maltrato_adulto' ? 'remision-cpnna' : (escenario === 'inasistencia' ? 'remision-cpnna' : 'compromiso'),
      sugerenciaActa: 'Abrir en Generador de Actas',
      modo: 'offline',
    };
  }

  function responderSeguimientoConversacional(textoUsuario, contexto) {
    const t = textoUsuario.trim();
    const { ultimoEscenario, ultimaEdad, ultimoBotTexto, yaPreguntoExpediente } = contexto;
    const nuevaEdad = detectarEdad(t);

    // 1. Saludo inicial natural sin consulta puntual todavía
    if (/^(hola+|buen(os|as)\s*(d[ií]as|tardes|noches)|saludos|hey|qu[eé] tal|necesito (ayuda|orientaci[oó]n)|tengo una duda|tengo un caso)[!.,\s]*$/i.test(t)) {
      return {
        texto:
          `¡Hola, colega! Qué gusto saludarte. Estoy aquí para acompañarte paso a paso como un compañero más en tu labor de Defensor Escolar.\n\n` +
          `Cuéntame con tus propias palabras qué situación se presentó en el plantel (sin nombres reales ni cédulas) y lo vamos resolviendo juntos.`,
        articulos: [],
        tipoActa: null,
        modo: 'offline',
      };
    }

    // 2. Agradecimiento / despedida / confirmación amable
    if (/^(muchas gracias|gracias|excelente|perfecto|entendido|ok|vale|de acuerdo|listo|genial|me queda claro)[!.,\s]*$/i.test(t)) {
      return {
        escenario: ultimoEscenario || undefined,
        texto:
          `¡Siempre a tu orden, colega! Estás haciendo un trabajo valiosísimo cuidando a los estudiantes y actuando dentro de tus funciones.\n\n` +
          `Cuando necesites revisar otro paso, preparar un acta o consultar un caso nuevo, escríbeme con toda confianza.`,
        articulos: [],
        tipoActa: null,
        modo: 'offline',
      };
    }

    // 3. Si hay un caso activo en memoria y el usuario da seguimiento
    if (ultimoEscenario) {
      // 3a. Pide ayuda para redactar el acta sobre el caso en curso
      if (/red[aá]ctame|qu[eé] pongo|c[oó]mo (escribo|redacto)|borrador|modelo.*acta|texto.*acta/i.test(t)) {
        return generarBorradorRedaccionCaso(ultimoEscenario, nuevaEdad !== null ? nuevaEdad : ultimaEdad);
      }

      // 3b. No ha podido comunicarse / varios intentos / no contesta / no tiene contacto de emergencia
      const sinComunicacion =
        /(no (me )?he podido comunicar|no (contesta|responde|atiende)|varios intentos|he llamado|intentado.*comunicar|no tengo.*tel[eé]fono|n[uú]mero.*no|no aparece|no hay contacto|no tiene contacto|ya revis[eé].*expediente)/i.test(t) ||
        (/^(no|todav[ií]a no|nada|tampoco)[!.,\s]*$/i.test(t) && /comunicar.*representante|expediente|contacto de emergencia/i.test(ultimoBotTexto));

      if (sinComunicacion) {
        const yaBuscoExpediente =
          yaPreguntoExpediente ||
          /expediente|ficha|contacto de emergencia|no hay contacto|tampoco/i.test(t);

        if (!yaBuscoExpediente) {
          return {
            escenario: ultimoEscenario,
            texto:
              `¡Qué situación tan común, colega! No te preocupes, hiciste bien en insistir. Cuando el representante no responde, lo siguiente es buscar otras vías dentro del plantel.\n\n` +
              `¿Ya revisaste su expediente o ficha de inscripción a ver si dejó algún **contacto de emergencia**, otro familiar cercano o vecino que pueda darnos razón?\n\n` +
              `Ve anotando en una hojita o acta la fecha y hora de cada llamada o mensaje que intentaste, porque ese registro respalda que la escuela sí actuó para proteger su derecho a estudiar (Art. 54 LOPNNA).`,
            articulos: ['Art. 54 LOPNNA'],
            tipoActa: 'remision-cpnna',
            sugerenciaActa: 'Preparar Citación / Remisión',
            modo: 'offline',
          };
        }

        return {
          escenario: ultimoEscenario,
          texto:
            `Perfecto, colega. Si ya intentaste comunicarte y tampoco lograste ubicar a nadie en el expediente o contacto de emergencia, ya cumpliste con todo lo que está al alcance de la escuela.\n\n` +
            `Lo que te toca ahora es:\n` +
            `• Deja constancia escrita en un **acta de orientación / constancia** con las fechas y horas de todos tus intentos de contacto.\n` +
            `• Como la Defensoría Educativa orienta y promueve derechos pero **no** puede obligar por la fuerza a la familia ni sustituir al CPNNA, remite el caso mediante **remisión al CPNNA / CMDNNA** para que ellos ubiquen al representante y dicten medidas de protección que aseguren la asistencia del estudiante (Arts. 54 y 126 LOPNNA).\n\n` +
            `¿Quieres que te ayude a armar el borrador de esa remisión al CPNNA?`,
          articulos: ['Art. 54 LOPNNA', 'Art. 126 LOPNNA', 'Art. 160 LOPNNA'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión al CPNNA',
          modo: 'offline',
        };
      }

      // 3c. Sí se comunicó con el representante y explica lo que dijo o que no viene / se niega
      if (/(representante|mam[aá]|pap[aá]|padre|madre).*(no va|no viene|no asiste|se niega|no quiere|no firm)|no vino el representante|no asisti[oó]/i.test(t)) {
        const esUrgente = ultimoEscenario === 'maltrato_adulto' || ultimoEscenario === 'abuso_sexual';
        return {
          escenario: ultimoEscenario,
          texto:
            `Pasa muchísimo, colega, y es clave que protejas tu trabajo dejando constancia. Si el representante no asistió o se niega a firmar, anota la fecha de la citación y escribe *"No compareció"* (o haz que dos testigos del plantel firmen si estuvo ahí y se negó).\n\n` +
            `Envíale una segunda citación escrita recordando su deber de acompañar la educación de su representado (Art. 54 LOPNNA). Si sigue sin responder, remite el expediente mediante **remisión al CPNNA**, que es quien sí tiene autoridad para citarlo obligatoriamente (Arts. 126 y 160 LOPNNA); nosotros orientamos y acompañamos, pero no sancionamos ni sustituimos al CPNNA.\n` +
            (esUrgente ? `\n⚠️ Como este caso es grave, no esperes al representante agresor para denunciar de inmediato ante el CPNNA y el Ministerio Público (Art. 91 LOPNNA).` : '') +
            `\n\n¿Ya le enviaron una segunda citación o prefieres pasar directo a la remisión al CPNNA?`,
          articulos: ['Art. 54 LOPNNA', 'Art. 91 LOPNNA', 'Art. 126 LOPNNA', 'Art. 160 LOPNNA'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión al CPNNA',
          urgente: esUrgente,
          modo: 'offline',
        };
      }

      // 3d. En maltrato_adulto, aclara si el adulto es del plantel o familiar
      if (ultimoEscenario === 'maltrato_adulto' && /(docente|profesor|maestro|director|obrero|personal|trabajador|pap[aá]|mam[aá]|padre|madre|padrastro|madrastra|t[ií]o|abuel|familiar|en su casa|hogar)/i.test(t)) {
        const esPlantel = /(docente|profesor|maestro|director|obrero|personal|trabajador)/i.test(t);
        return {
          escenario: ultimoEscenario,
          texto: esPlantel
            ? `Gracias por aclarármelo, colega. Al tratarse de alguien que trabaja en el plantel, además de resguardar al estudiante y denunciar ante el **CPNNA y el Ministerio Público** (Art. 91 LOPNNA), entrega un informe escrito hoy mismo a Dirección y Supervisión para que aparten a esa persona del contacto directo con el estudiante mientras las autoridades actúan (DT-1 Num. 5 LOE).\n\nRecuerda: nosotros documentamos lo observado y protegemos al estudiante, pero NO investigamos ni sancionamos laboral o penalmente. ¿Necesitas que te ayude a redactar la remisión urgente?`
            : `Entendido, colega. Si el maltrato viene de su entorno familiar, por ningún motivo devuelvas al estudiante a una situación de peligro inmediato sin avisar primero al **CPNNA y al Ministerio Público** (Art. 91 LOPNNA). En estos casos está prohibido conciliar con el representante agresor (Arts. 308-317 LOPNNA).\n\nDocumenta solo lo que viste y lo que el estudiante te dijo espontáneamente (Art. 80 LOPNNA), y tramita la **remisión urgente al CPNNA**. ¿El estudiante está acompañado y seguro ahorita en el plantel?`,
          articulos: esPlantel ? ['Art. 91 LOPNNA', 'DT-1 Num. 5 LOE'] : ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 308-317 LOPNNA'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión Urgente al CPNNA',
          urgente: true,
          modo: 'offline',
        };
      }

      // 3e. Responde que sí habló con el representante o explica el motivo (salud, pasaje, trabajo, compromiso)
      if (/(habl[eé] con|me dijo|dice que|no tiene pasaje|econ[oó]mic|enferm|salud|trabaja|comprometi[oó]|s[ií],?\s*ya (habl|cit|escuch))/i.test(t)) {
        const hayTrabajoInfantil = /trabaja/i.test(t) && (ultimaEdad === null || ultimaEdad < 14);
        return {
          escenario: ultimoEscenario,
          texto: hayTrabajoInfantil
            ? `¡Qué bueno que lograste conversar y saber el motivo! Si el estudiante tiene menos de 14 años y está trabajando en horario escolar, la ley prohíbe el trabajo infantil antes de los 14 años (Art. 96 LOPNNA). Orienta al representante con respeto sobre su derecho a estudiar (Art. 53 LOPNNA) y, si la situación continúa, haz una **remisión al CPNNA** para que apoyen a la familia con medidas de protección (Art. 126 LOPNNA).`
            : `¡Excelente gestión, colega! Ya diste el paso más importante: escuchar qué está pasando realmente. Ahora deja ese acuerdo por escrito en un **acta de orientación** o **acuerdo conciliatorio** (con compromisos claros y fecha de revisión), recordando que el estudiante tiene derecho a estudiar y recibir apoyo razonable en sus evaluaciones (Art. 53 LOPNNA).\n\nSi quieres, te ayudo a redactar el borrador de esa acta para que quede lista.`,
          articulos: hayTrabajoInfantil ? ['Art. 53 LOPNNA', 'Art. 96 LOPNNA', 'Art. 126 LOPNNA'] : ['Art. 53 LOPNNA', 'Art. 54 LOPNNA', 'Art. 201-204 LOPNNA'],
          tipoActa: hayTrabajoInfantil ? 'remision-cpnna' : 'compromiso',
          sugerenciaActa: hayTrabajoInfantil ? 'Remisión al CPNNA' : 'Acta de Orientación / Acuerdo',
          modo: 'offline',
        };
      }

      // 3f. Pregunta si se puede conciliar / llegar a un acuerdo de paz
      if (/concili|acuerdo de paz|mediar|perdonar|disculp/i.test(t)) {
        const prohibido = ultimoEscenario === 'maltrato_adulto' || ultimoEscenario === 'abuso_sexual';
        return {
          escenario: ultimoEscenario,
          texto: prohibido
            ? `No, colega: en este caso está **terminantemente prohibido conciliar** o pedir disculpas. La ley excluye de cualquier acuerdo los hechos de violencia grave, maltrato de adultos o abuso sexual (Arts. 308-317 LOPNNA).\n\nAquí lo que corresponde es escuchar al estudiante sin presionarlo (Art. 80 LOPNNA), dejar constancia objetiva y enviar una **remisión urgente al CPNNA y al Ministerio Público** (Art. 91 LOPNNA).`
            : `Sí, en este caso sí pueden dialogar y llegar a un **acuerdo conciliatorio** voluntario (Arts. 201-204 LOPNNA), siempre que no haya delito ni maltrato grave. Eso sí: escucha primero la versión del estudiante (Art. 80 LOPNNA) y deja los compromisos por escrito con una fecha para revisar si se cumplieron.`,
          articulos: prohibido ? ['Art. 91 LOPNNA', 'Art. 308-317 LOPNNA'] : ['Art. 80 LOPNNA', 'Art. 201-204 LOPNNA'],
          tipoActa: prohibido ? 'remision-cpnna' : 'compromiso',
          sugerenciaActa: prohibido ? 'Remisión al CPNNA' : 'Acuerdo Conciliatorio',
          urgente: prohibido,
          modo: 'offline',
        };
      }

      // 3g. Aclara o cambia únicamente la edad ("tiene 15 años", "y si tiene 12?")
      if (nuevaEdad !== null && t.split(/\s+/).length <= 12) {
        const respEdad = construirRespuestaEscenario(ultimoEscenario, nuevaEdad, t, true);
        if (respEdad) {
          respEdad.modo = 'offline';
          return respEdad;
        }
      }
    }

    return null;
  }

  function generarRespuestaOffline(textoUsuario, historialChat = []) {
    const contexto = extraerContextoConversacion(historialChat);
    const edadDetectada = detectarEdad(textoUsuario);
    const edadEfectiva = edadDetectada !== null ? edadDetectada : contexto.ultimaEdad;

    // 1. Si ya hay un caso activo, revisar primero si es un seguimiento conversacional natural
    if (contexto.ultimoEscenario) {
      const seguimientoActivo = responderSeguimientoConversacional(textoUsuario, contexto);
      if (seguimientoActivo) {
        return seguimientoActivo;
      }
    }

    // 2. Verificar escenario explícito en el mensaje actual
    const escenarioActual = detectarEscenarioPrincipal(textoUsuario);
    if (escenarioActual) {
      const resp = construirRespuestaEscenario(escenarioActual, edadEfectiva, textoUsuario, false);
      if (resp) {
        resp.modo = 'offline';
        return resp;
      }
    }

    // 3. Verificar saludo o agradecimiento cuando no hay caso activo
    const seguimiento = responderSeguimientoConversacional(textoUsuario, contexto);
    if (seguimiento) {
      return seguimiento;
    }

    // 4. Búsqueda por artículo específico (LOPNNA / LOE / CRBV)
    const matchArt = textoUsuario.match(/art(?:[íi]culo|\.?)\s*(\d+(?:-[a-zA-Z])?)/i);
    if (matchArt) {
      const numArt = matchArt[1];
      const fuenteArt = /\bloe\b|educaci[oó]n/i.test(textoUsuario) ? 'loe' : 'lopnna';
      if (window.BaseLegal) {
        const reg =
          window.BaseLegal.obtenerPorArticulo(numArt, fuenteArt) ||
          window.BaseLegal.obtenerPorArticulo(numArt, null);
        if (reg) {
          return {
            escenario: contexto.ultimoEscenario || undefined,
            texto:
              `¡Claro, colega! En palabras sencillas, lo que dice esa norma es esto: ${reg.sintesis} (${reg.id} ${reg.fuenteLabel}).\n\n` +
              `En el día a día del plantel, recuerda aplicarla escuchando siempre al estudiante (Art. 80 LOPNNA) y teniendo presente que nosotros orientamos, mediamos y promovemos derechos, pero no sancionamos ni sustituimos al CPNNA o a un tribunal.\n\n` +
              `¿Tienes algún caso concreto ahorita donde necesites aplicar este artículo? Cuéntamelo sin usar nombres reales ni cédulas.`,
            articulos: [`${reg.id} ${reg.fuenteLabel}`, 'Art. 80 LOPNNA'],
            tipoActa: null,
            modo: 'offline',
          };
        }
      }
      const fallbackArt = BASE_LEGAL.find(b => b.art.toLowerCase().includes(numArt.toLowerCase()));
      if (fallbackArt) {
        return {
          texto:
            `En la práctica, esa norma significa lo siguiente: ${fallbackArt.texto} (${fallbackArt.art}).\n\n` +
            `¿Quieres que veamos cómo aplicarla o documentarla en un caso concreto de tu escuela?`,
          articulos: [fallbackArt.art],
          tipoActa: null,
          modo: 'offline',
        };
      }
    }

    // 5. Búsqueda semántica en la Base Documental Comprimida (LOPNNA, LOE, Redacción)
    const coincidencias = obtenerFragmentosDocumentales(textoUsuario, 3);
    if (coincidencias.length > 0) {
      const cuerpo = coincidencias
        .map(c => `• ${c.sintesis} (${c.id} ${c.fuenteLabel}).`)
        .join('\n');
      return {
        escenario: contexto.ultimoEscenario || undefined,
        texto:
          `Revisando nuestros documentos de apoyo, esto es lo más útil para lo que preguntas:\n\n${cuerpo}\n\n` +
          `Recuerda escuchar siempre al estudiante (Art. 80 LOPNNA) y que nuestra Defensoría orienta, media y deriva, sin sancionar ni sustituir al CPNNA o al Ministerio Público.\n\n` +
          `Si quieres, cuéntame un poco más qué pasó en el plantel (sin nombres reales ni cédulas) y te digo exactamente qué hacer y qué acta usar.`,
        articulos: coincidencias.map(c => `${c.id} (${c.fuenteLabel})`),
        tipoActa: null,
        modo: 'offline',
      };
    }

    // 6. Respuesta conversacional abierta cuando falta detalle del caso
    return {
      escenario: contexto.ultimoEscenario || undefined,
      texto:
        `Te escucho, colega. Cuéntame con tus propias palabras qué pasó en el plantel (sin nombres reales ni cédulas): ¿fue una situación de acoso, inasistencias, conflicto con un docente o maltrato de un adulto?\n\n` +
        `Apenas me des ese detalle vemos juntos qué te toca hacer paso a paso, qué no te corresponde y qué documento usar.`,
      articulos: ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 201-204 LOPNNA'],
      tipoActa: null,
      modo: 'offline',
    };
  }

  /* =========================================================
     MOTOR ONLINE: GOOGLE GEMINI 2.5 FLASH
     ========================================================= */
  function construirContextoDocumentalParaGemini(textoUsuario) {
    const fragmentos = obtenerFragmentosDocumentales(textoUsuario, 6);
    const imprescindibles = ['80', '91', '531', '532', '308'];
    const extras = [];

    if (window.BaseLegal) {
      imprescindibles.forEach(num => {
        const reg = window.BaseLegal.obtenerPorArticulo(num, 'lopnna');
        if (reg && !fragmentos.some(f => f.id === reg.id)) {
          extras.push(reg);
        }
      });
    }

    let infoPlantel = '';
    try {
      if (typeof DB !== 'undefined' && DB.Config) {
        const cfg = DB.Config.obtener();
        if (cfg && (cfg.nombre || cfg.defensorNombre)) {
          infoPlantel = `[PERFIL DEL DOCENTE DEFENSOR: ${cfg.defensorNombre || 'Defensor(a)'} · Plantel: ${cfg.nombre || 'Institución Educativa'}]\n`;
        }
      }
    } catch (_) {}

    const todos = [...fragmentos, ...extras.slice(0, 4)];
    const docsTxt = todos.length
      ? '[DOCUMENTOS LEGALES CARGADOS EN LA APP — PRIORIZAR EN LA RESPUESTA]\n' +
        todos.map(d => `- ${d.id} (${d.fuenteLabel}) | ${d.titulo}: ${d.sintesis}`).join('\n')
      : '';

    return `${infoPlantel}${docsTxt}`.trim();
  }

  function extraerArticulosDeTexto(texto) {
    const encontrados = new Set();
    const regex = /Art(?:s|\.)?\.?\s*\d+(?:-[A-Za-z])?(?:\s*(?:al|y|-|–)\s*\d+)?(?:\s*(?:LOPNNA|LOE|CRBV))?/gi;
    let m;
    while ((m = regex.exec(texto)) !== null) {
      encontrados.add(m[0].replace(/\s+/g, ' ').trim());
      if (encontrados.size >= 6) break;
    }
    return Array.from(encontrados);
  }

  async function consultarGeminiOnline(textoUsuario, historialChat = []) {
    const apiKey = obtenerApiKey();
    if (!apiKey) {
      throw new Error('NO_API_KEY');
    }

    const textoSeguro = sanitizarDatosIdentificables(textoUsuario);

    // Enviar hasta los últimos 12 turnos para mantener una conversación realmente fluida
    const turnosRecientes = (historialChat || [])
      .slice(-12)
      .filter(m => m && m.respuesta && m.respuesta.texto)
      .map(m => ({
        role: m.origen === 'usuario' ? 'user' : 'model',
        parts: [{ text: sanitizarDatosIdentificables(m.respuesta.texto).slice(0, 2000) }],
      }));

    if (
      turnosRecientes.length > 0 &&
      turnosRecientes[turnosRecientes.length - 1].role === 'user' &&
      turnosRecientes[turnosRecientes.length - 1].parts[0].text.trim() === textoSeguro.trim()
    ) {
      turnosRecientes.pop();
    }

    // Solo inyectar contexto legal en el primer turno o cuando se mencione un artículo/ley explícitamente
const necesitaDocs = turnosRecientes.length === 0 || /art|lopnna|loe|ley|acta|cpnna|fiscal/i.test(textoSeguro);
const contextoDocs = necesitaDocs ? construirContextoDocumentalParaGemini(textoSeguro) : '';
const promptConContexto = contextoDocs
? Contexto legal de referencia (úsalo solo como apoyo si aporta valor, sin recitarlo mecánicamente):\n${contextoDocs}\n\nMensaje del docente:\n${textoSeguro}
: textoSeguro;

const payload = {
systemInstruction: {
parts: [{ text: INSTRUCCION_SISTEMA_GEMINI }],
},
contents: [
...turnosRecientes,
{ role: 'user', parts: [{ text: promptConContexto }] },
],
generationConfig: {
temperature: 0.75,
maxOutputTokens: 2048,
},
}; 
       

    const controlador = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controlador ? setTimeout(() => controlador.abort(), 22000) : null;

    try {
      const resp = await fetch(GEMINI_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
        signal: controlador ? controlador.signal : undefined,
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const detalle = (data && data.error && data.error.message) || `HTTP ${resp.status}`;
        throw new Error(`GEMINI_HTTP_${resp.status}: ${detalle}`);
      }

      const candidato = data && data.candidates && data.candidates[0];
      const partes = candidato && candidato.content && candidato.content.parts;
      // Excluir partes internas de razonamiento (thought: true) en modelos Gemini 2.5
      const textoIA = Array.isArray(partes)
        ? partes
            .filter(p => p && !p.thought && typeof p.text === 'string')
            .map(p => p.text)
            .join('')
            .trim()
        : '';

      if (!textoIA) {
        throw new Error('GEMINI_EMPTY_RESPONSE');
      }

      const analisisLocal = generarRespuestaOffline(textoUsuario, historialChat);

      return {
        escenario: analisisLocal.escenario,
        texto: textoIA,
        articulos: extraerArticulosDeTexto(textoIA).length
          ? extraerArticulosDeTexto(textoIA)
          : analisisLocal.articulos,
        tipoActa: analisisLocal.tipoActa || null,
        sugerenciaActa: analisisLocal.sugerenciaActa || null,
        urgente: Boolean(analisisLocal.urgente),
        modo: 'online',
        modelo: GEMINI_MODELO,
      };
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  /**
   * Punto de entrada híbrido (Online Gemini 2.5 Flash <-> Offline Documental).
   */
  async function generarRespuestaHibrida(textoUsuario, historialChat = []) {
    const estado = obtenerModoActual();

    if (estado.online && estado.apiKeyConfigurada) {
      try {
        return await consultarGeminiOnline(textoUsuario, historialChat);
      } catch (err) {
        const local = generarRespuestaOffline(textoUsuario, historialChat);
        const msgErr = String(err && err.message ? err.message : '');
        if (msgErr.includes('401') || msgErr.includes('403') || msgErr.includes('API_KEY')) {
          local.avisoFallback = 'La API Key de Gemini fue rechazada o expiró; respondiendo con el Motor Local Documental.';
       } else {
  local.avisoFallback = 'Error Gemini (' + (msgErr || 'sin conexión') + '): usando Motor Local.';
}
        }
        return local;
      }
    }

    return generarRespuestaOffline(textoUsuario, historialChat);
  }

  /* =========================================================
     SALUDO INICIAL Y SUGERENCIAS
     ========================================================= */
  const MENSAJE_BIENVENIDA = {
    texto:
      `¡Hola, colega! 👋 Soy tu **Acompañante Práctico para Defensores Escolares**.\n\n` +
      `Estoy aquí para explicarte con palabras sencillas qué te toca hacer en cada situación, qué **NO** te corresponde (cuidando los límites frente al CPNNA, Ministerio Público o tribunales) y qué documento o derivación usar.\n\n` +
      `Cuéntame el caso **sin escribir nombres reales, cédulas ni datos identificables** de niños, niñas o adolescentes.`,
    articulos: ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 201-204 LOPNNA'],
    tipoActa: null,
    modo: 'offline',
  };

  const SUGERENCIAS_INICIALES = [
    'Estudiante de 13 años con acoso escolar (bullying)',
    'Falta de respeto reiterada al docente en aula',
    'Maltrato físico o verbal de un adulto hacia un estudiante',
    'Inasistencia reiterada y posible deserción escolar',
    'Infracción grave: diferencia entre menor de 14 y mayor de 14 años',
    'Ayúdame a redactar un acta cumpliendo el Art. 80 LOPNNA',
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
    BASE_LEGAL,
  };
})();
