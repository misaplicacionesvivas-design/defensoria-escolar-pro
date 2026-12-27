// ============================================================
// DEFENSORÍA ESCOLAR PRO - Chatbot Jurídico Híbrido Conversacional
// Motor Online : Google Gemini 2.5 Flash (diálogo fluido + base documental)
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
    'Eres un Abogado venezolano experto en Derechos de Niños, Niñas y Adolescentes (LOPNNA, Constitución de la República Bolivariana de Venezuela y lineamientos del MPPE para Defensorías Escolares). ' +
    'Conversa de manera fluida, cálida, cercana y empática con docentes que no son abogados, como un colega abogado de confianza en diálogo natural. ' +
    'Saluda con naturalidad si el docente te saluda, haz preguntas breves de seguimiento cuando falten datos clave (por ejemplo edad aproximada o si ya se notificó al representante), y responde con agilidad las repreguntas manteniendo el hilo del caso sin repetir plantillas rígidas innecesariamente. ' +
    'Basándote prioritariamente en los documentos cargados en la app, cada vez que analices o resuelvas una situación escolar indica con claridad y naturalidad: ' +
    '1) Qué debe hacer el defensor paso a paso, ' +
    '2) Qué NO debe hacer para no extralimitarse, ' +
    '3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA), ' +
    '4) Distinción obligatoria de edad en infracciones (<14 años solo CPNNA; >=14 años CPNNA + Sistema Penal de Responsabilidad del Adolescente), y ' +
    '5) Artículos exactos aplicables.';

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

  function bloqueEdadObligatorio(edad) {
    if (edad === null) {
      return (
        '**Distinción obligatoria por edad en infracciones:**\n' +
        '• **Menores de 14 años (<14):** Exentos de responsabilidad penal (Art. 532 LOPNNA). Cualquier infracción o hecho grave se atiende **solo ante el CPNNA** para medidas de protección.\n' +
        '• **De 14 a menos de 18 años (>=14):** Sujetos al **Sistema Penal de Responsabilidad del Adolescente** (Art. 531 LOPNNA). Ante hechos punibles graves, se remite al **CPNNA y a la Fiscalía del Ministerio Público**.'
      );
    }
    if (edad < 14) {
      return (
        `**Distinción por edad (${edad} años — menor de 14):**\n` +
        '• Está exento de proceso penal (Art. 532 LOPNNA); nunca debe calificarse como "delincuente".\n' +
        '• De requerirse remisión externa, corresponde **únicamente al CPNNA** para medidas administrativas de protección (Arts. 125-126 LOPNNA).'
      );
    }
    return (
      `**Distinción por edad (${edad} años — 14 años o más):**\n` +
      '• Por tener 14 años o más, aplica el **Sistema Penal de Responsabilidad del Adolescente** (Arts. 531 y 533 LOPNNA).\n' +
      '• Si el hecho constituye delito o violencia grave, procede remitir tanto al **CPNNA como a la Fiscalía del Ministerio Público**, resguardando su identidad (Art. 545).'
    );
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

    for (let i = historialChat.length - 1; i >= 0; i--) {
      const m = historialChat[i];
      if (!m || !m.respuesta || !m.respuesta.texto) continue;

      if (m.origen === 'usuario') {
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
      } else if (!ultimoEscenario && m.respuesta.escenario) {
        ultimoEscenario = m.respuesta.escenario;
      }

      if (ultimoEscenario && ultimaEdad !== null) break;
    }

    return { ultimoEscenario, ultimaEdad, ultimoCasoUsuario };
  }

  /* =========================================================
     MATRIZ OFFLINE POR ESCENARIOS REALES (TONO CONVERSACIONAL)
     ========================================================= */
  function construirRespuestaEscenario(escenario, edad, textoUsuario, esContinuacion = false) {
    const prefijo = esContinuacion
      ? 'Actualizando la orientación con ese dato que me compartes, '
      : '';

    switch (escenario) {
      case 'abuso_sexual':
        return {
          escenario,
          texto:
            `${prefijo}respira hondo: este es un **caso de prioridad absoluta** y estás haciendo exactamente lo correcto al buscar orientación legal antes de actuar.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Resguarda de inmediato al niño, niña o adolescente en un espacio seguro y tranquilo dentro del plantel.\n` +
            `• Registra en acta objetiva únicamente el relato espontáneo inicial y cualquier signo visible, sin interpretaciones personales.\n` +
            `• **Denuncia de inmediato** ante el **CPNNA** y la **Fiscalía del Ministerio Público / CICPC** (Art. 91 LOPNNA). Si el presunto agresor es padre, madre o representante, notifica a la autoridad competente en un máximo de **48 horas**.\n` +
            `• Protege la confidencialidad total de su identidad e imagen (Arts. 65 y 227 LOPNNA).\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• **Está terminantemente PROHIBIDO conciliar**, mediar o pedir disculpas entre las partes (Arts. 308–317 LOPNNA).\n` +
            `• No interrogues repetidamente al estudiante ni lo confrontes con el presunto agresor.\n` +
            `• No divulgues el hecho ni fotografías en grupos escolares o redes.\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Escucha su relato con empatía y privacidad, sin preguntas sugestivas, y transcribe entre comillas ("...") solo sus palabras espontáneas.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 32, 33, 65, 80, 91, 92, 227, 258–260, 275 y 308–317 LOPNNA · Art. 78 CRBV · DT-1 Num. 5 LOE.\n\n` +
            `¿El estudiante se encuentra seguro ahora mismo en el plantel o necesitas que preparemos juntos el borrador de la remisión urgente?`,
          articulos: ['Art. 33 LOPNNA', 'Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 258-260 LOPNNA', 'Art. 308-317 LOPNNA'],
          tipoActa: 'remision-penal',
          sugerenciaActa: 'Remisión Urgente Fiscalía / CPNNA',
          urgente: true,
        };

      case 'maltrato_adulto':
        return {
          escenario,
          texto:
            `${prefijo}manejar un presunto **maltrato de un adulto hacia un estudiante** requiere firmeza y serenidad. La ley está totalmente de lado de la protección del menor.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Protege al estudiante de inmediato y verifica si requiere atención médica de emergencia gratuita (Art. 48 LOPNNA).\n` +
            `• Levanta un **Acta de Entrevista / Hechos** describiendo solo lo observable (lesiones visibles, fecha, hora y relato), sin adjetivos subjetivos.\n` +
            `• Presenta denuncia formal sin demora ante el **CPNNA** (para medidas de protección del Art. 126) y, si hubo trato cruel o lesiones, ante la **Fiscalía del Ministerio Público** (Arts. 91 y 254 LOPNNA).\n` +
            `• Si el presunto agresor es docente o trabajador del plantel, notifica por escrito a Dirección y Supervisión por falta grave (DT-1 Num. 5 LOE), evitando el contacto directo con el alumno.\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• **PROHIBIDO CONCILIAR o firmar acuerdos de paz** cuando un adulto agrede física o psicológicamente a un NNA (Arts. 308–317 LOPNNA).\n` +
            `• No devuelvas al estudiante a un hogar en peligro inmediato sin activar antes al CPNNA (aviso en máximo 48 horas si el representante es el agresor, Art. 91).\n` +
            `• No justifiques castigos físicos o humillantes como "disciplina" (Arts. 32-A y 57). Recuerda que omitir la denuncia es delito (Art. 275).\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Conversa con el estudiante en un ambiente seguro y privado, dejando constancia literal entre comillas ("...") de lo que te expresó.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 32, 32-A, 48, 56, 57, 80, 91, 125–126, 254, 275 y 308–317 LOPNNA · DT-1 Num. 5 LOE · Art. 78 CRBV.\n\n` +
            `¿El adulto involucrado pertenece al entorno familiar o es personal del plantel? Dime para afinar contigo los siguientes pasos.`,
          articulos: ['Art. 32-A LOPNNA', 'Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 254 LOPNNA', 'DT-1 Num. 5 LOE'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión Urgente al CPNNA',
          urgente: true,
        };

      case 'acoso_escolar':
        return {
          escenario,
          texto:
            `${prefijo}en los casos de **acoso escolar (bullying)** lo más importante es cortar el hostigamiento a tiempo escuchando a todas las partes con equilibrio pedagógico y respaldo legal.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Entrevista **por separado** al estudiante afectado, al estudiante señalado y a posibles testigos en un clima de respeto.\n` +
            `• Cita a los representantes de ambos estudiantes para informar los hechos y activar la corresponsabilidad familiar (Art. 4-A LOPNNA y Art. 17 LOE).\n` +
            `• Documenta los hechos concretos en acta objetiva y establece acuerdos pedagógicos verificables con fecha de seguimiento.\n` +
            `• Coordina apoyo con Orientación; si existe violencia física reiterada, amenazas o ciberacoso grave, activa la remisión externa según la edad.\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• No sientes en la misma sala cara a cara a la víctima y al agresor al inicio.\n` +
            `• No suspendas indefinidamente ni expulses al estudiante (Arts. 53 y 57 LOPNNA), ni expongas nombres o capturas en redes (Art. 65).\n` +
            `• No uses etiquetas como "acosador nato" o "delincuente" en el acta.\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Escucha libremente a ambos estudiantes por separado y transcribe entre comillas ("...") la versión textual de cada uno en el acta (omitirlo vicia de nulidad el acto).\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 32, 32-A, 57, 65, 80, 93, 201–204 y ${edad !== null && edad >= 14 ? '531, 533' : '532'} LOPNNA · Art. 6 (3.5) y DT-1 Num. 1 y 10 LOE.\n\n` +
            `${edad === null ? '¿Me indicas qué edad aproximada tiene el estudiante que comete la agresión para confirmarte la ruta exacta?' : '¿Ya se conversó con los representantes o deseas ayuda para redactar el acta de compromiso?'}`,
          articulos: ['Art. 32-A LOPNNA', 'Art. 57 LOPNNA', 'Art. 80 LOPNNA', edad !== null && edad >= 14 ? 'Art. 531 LOPNNA' : 'Art. 532 LOPNNA', 'Art. 6 (3.5) LOE'],
          tipoActa: edad !== null && edad >= 14 ? 'remision-penal' : 'compromiso',
          sugerenciaActa: edad !== null && edad >= 14 ? 'Remisión CPNNA / Fiscalía' : 'Acta de Compromiso y Seguimiento',
        };

      case 'falta_respeto_docente':
        return {
          escenario,
          texto:
            `${prefijo}te entiendo perfectamente: cuando ocurre una **falta de respeto hacia un docente**, debemos defender la dignidad del educador con firmeza, pero cuidando el debido proceso para que ninguna medida pueda ser impugnada.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Recoge un reporte objetivo del docente describiendo palabras o conductas puntuales (fecha, hora y lugar), evitando calificaciones subjetivas.\n` +
            `• Escucha al estudiante con serenidad ante Orientación/Defensoría garantizando su defensa (Art. 88 LOPNNA y Art. 49 CRBV).\n` +
            `• Cita al padre o representante (Art. 54 LOPNNA y Art. 17 LOE) y aplica **Medidas Alternas de Resolución de Conflictos (MARC)** con acuerdos reparadores (DT-1 Num. 10 LOE).\n` +
            `• Recuérdale formativamente sus deberes de respeto mutuo hacia los educadores y normas de convivencia (Art. 93 LOPNNA) y fija fecha de seguimiento.\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• **Prohibido aplicar castigos físicos, humillaciones verbales, sanciones colectivas, expulsión arbitraria o rebajar notas como castigo** (Arts. 32-A, 56 y 57 LOPNNA; Art. 44 LOE).\n` +
            `• No impidas su entrada a clases ni retengas boletines o documentos (Art. 226 LOPNNA).\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Anota entre comillas ("...") la explicación libre del estudiante antes de acordar correctivos; según la Guía Técnica de Actas, omitir su voz anula el acta disciplinaria.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 32-A, 56, 57, 80, 88 y 93 LOPNNA · Art. 49 CRBV · Arts. 17, 44 y DT-1 Num. 1 y 10 LOE.\n\n` +
            `¿El representante ya fue citado o necesitas que redactemos el párrafo objetivo de los hechos para el acta?`,
          articulos: ['Art. 57 LOPNNA', 'Art. 80 LOPNNA', 'Art. 88 LOPNNA', 'Art. 93 LOPNNA', 'DT-1 Num. 10 LOE'],
          tipoActa: 'compromiso',
          sugerenciaActa: 'Acta de Compromiso Pedagógico',
        };

      case 'inasistencia':
        return {
          escenario,
          texto:
            `${prefijo}ante una **inasistencia reiterada o posible deserción**, tu rol como Defensor(a) busca rescatar la escolaridad del estudiante y verificar si detrás de esas faltas hay descuido o riesgo familiar.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Verifica el registro de asistencias y documenta el contacto con el representante (llamada, citación escrita y, de ser posible, visita socio-pedagógica).\n` +
            `• Cita formalmente al representante para escuchar motivos reales (salud, transporte, situación económica o trabajo adolescente) y suscribe un **Acta de Compromiso de Asistencia** (Art. 54 LOPNNA).\n` +
            `• Si el representante persiste en incumplir o sospechas abandono o trabajo infantil (<14 años prohibido en Art. 96), **remite al CPNNA** para medida de protección de inscripción y asistencia obligatoria (Art. 126).\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• No excluyas ni des de baja al estudiante por inasistencias ni cobres cuotas para reincorporarlo (Arts. 9, 53 y 226 LOPNNA).\n` +
            `• No rechaces su reingreso por falta temporal de cédula o partida de nacimiento (Art. 22 LOPNNA).\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Al conversar con el niño o adolescente en privado, pregúntale con calidez por qué no ha podido asistir: muchas inasistencias esconden acoso o maltrato en casa.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 22, 53, 54, 80, 91, 96, 126 y 226 LOPNNA · Art. 102 CRBV · Arts. 6 (1.10) y 17 LOE.\n\n` +
            `¿Ya lograron comunicarse con el representante o llevan varias citaciones sin respuesta?`,
          articulos: ['Art. 53 LOPNNA', 'Art. 54 LOPNNA', 'Art. 80 LOPNNA', 'Art. 126 LOPNNA', 'Art. 102 CRBV'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión al CPNNA / Seguimiento',
        };

      case 'drogas':
      case 'violencia_pares':
      case 'edad_directa': {
        const esDrogas = escenario === 'drogas';
        const titulo = esDrogas
          ? 'posesión o consumo de sustancias prohibidas'
          : escenario === 'violencia_pares'
            ? 'una situación de violencia o infracción grave entre estudiantes'
            : 'la responsabilidad legal por edad en infracciones escolares';
        return {
          escenario,
          texto:
            `${prefijo}en casos vinculados a **${titulo}**, la edad exacta del estudiante involucrado define si el procedimiento se queda en medidas administrativas protectoras o incluye la vía penal especializada.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Asegura de inmediato la integridad física en el plantel y procura atención médica si hay lesiones o intoxicación (Arts. 41 y 48 LOPNNA).\n` +
            `• Convoca sin demora a la Dirección y al representante del estudiante.\n` +
            `• Levanta un acta puramente descriptiva de lo observado (hora, lugar, testigos), ${esDrogas ? 'activando prevención y remisión terapéutica (Art. 51 LOPNNA)' : 'respetando el debido proceso (Art. 88 LOPNNA)'}.\n` +
            `• Canaliza formalmente ante la instancia competente según la edad (ver punto 4).\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• No realices requisas corporales ni interrogatorios policiales: esa competencia es exclusiva de la autoridad.\n` +
            `• No divulgues nombres ni fotos (Arts. 65 y 545 LOPNNA) ni encubras delitos graves con conciliaciones informales.\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Escucha al estudiante respetando su derecho a expresarse sin coacción (en casos penales aplica el Art. 542 LOPNNA con presencia de su representante y defensor).\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 41, ${esDrogas ? '51, ' : ''}65, 80, 88, 91, 531, 532, 533, 542, 545 y 549 LOPNNA · Art. 49 CRBV.\n\n` +
            `${edad === null ? 'Si me confirmas cuántos años tiene el estudiante, te indico exactamente si va solo al CPNNA o también a Fiscalía.' : '¿Necesitas apoyo para redactar el acta descriptiva o la remisión?'}`,
          articulos: ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 531 LOPNNA', 'Art. 532 LOPNNA', 'Art. 545 LOPNNA'],
          tipoActa: edad !== null && edad >= 14 ? 'remision-penal' : 'remision-cpnna',
          sugerenciaActa: edad !== null && edad >= 14 ? 'Remisión CPNNA + Fiscalía' : 'Remisión al CPNNA',
        };
      }

      case 'embarazo':
        return {
          escenario,
          texto:
            `${prefijo}ante una **estudiante embarazada**, nuestra prioridad legal y humana es proteger tanto su salud como su derecho absoluto a seguir estudiando sin discriminación.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Garantiza su permanencia y prosecución escolar sin exclusiones ni cambios forzados de turno (Arts. 3, 53 y 57 LOPNNA).\n` +
            `• Coordina con Dirección y docentes flexibilizaciones razonables para sus controles médicos y evaluaciones (Art. 44 LOE).\n` +
            `• Verifica con mucha discreción quién es el progenitor: si se tratara de una persona adulta o hubiese sospecha de abuso, **denuncia de inmediato** ante CPNNA y Fiscalía (Arts. 33 y 91 LOPNNA).\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• **Prohibido expulsar, suspender o presionar a la estudiante para retirarse por estar embarazada** (Art. 57 LOPNNA).\n` +
            `• No divulgues su situación privada entre compañeros ni docentes ajenos al acompañamiento (Art. 65 LOPNNA).\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Conversa con ella en confidencialidad para escuchar sus necesidades académicas y de salud antes de fijar los acuerdos de apoyo.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 3, 33, 50, 53, 57, 65, 80 y 91 LOPNNA · Art. 102 CRBV · Art. 44 LOE.`,
          articulos: ['Art. 50 LOPNNA', 'Art. 53 LOPNNA', 'Art. 57 LOPNNA', 'Art. 80 LOPNNA'],
          tipoActa: 'compromiso',
          sugerenciaActa: 'Acta de Acompañamiento Escolar',
        };

      case 'indocumentado':
      case 'retencion_docs':
        return {
          escenario,
          texto:
            `${prefijo}en casos de **${escenario === 'retencion_docs' ? 'retención de boletines, títulos o cobros indebidos' : 'estudiante sin documentos de identidad'}**, la ley es tajante: ningún trámite administrativo puede frenar el derecho a la educación.\n\n` +
            `**1) Qué debes hacer paso a paso:**\n` +
            `• Garantiza de inmediato la inscripción, asistencia a clases y entrega de boletines o documentos académicos (Arts. 22, 53 y 226 LOPNNA).\n` +
            `• En tu Archivo de Expedientes puedes registrarlo temporalmente vinculándolo a la cédula del representante mientras tramitan su documento.\n` +
            `• Orienta a la familia ante Registro Civil / SAIME, y si algún plantel retiene documentos por solvencia económica o conflictividad, notifica al Distrito Escolar y al **CPNNA** (DT-1 Num. 3.3 LOE).\n\n` +
            `**2) Qué NO debes hacer para no extralimitarse:**\n` +
            `• **Prohibido negar cupo, impedir exámenes o retener boletines/títulos** por falta de cédula o morosidad (Art. 226 LOPNNA; Art. 6 y DT-1 Num. 3.3 LOE).\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Escucha al estudiante y al representante en un acta orientadora dejando constancia del apoyo institucional.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 9, 16, 22, 53, 80 y 226 LOPNNA · Art. 6 (1.10–1.11) y DT-1 Num. 3.3 LOE · Art. 102 CRBV.`,
          articulos: ['Art. 22 LOPNNA', 'Art. 53 LOPNNA', 'Art. 226 LOPNNA', 'DT-1 Num. 3.3 LOE'],
          tipoActa: 'apertura',
          sugerenciaActa: 'Acta de Apertura de Expediente',
        };

      case 'redaccion_acta': {
        const guiasRed = window.BaseLegal ? window.BaseLegal.listarPorFuente('redaccion').slice(0, 5) : [];
        const detalle = guiasRed.length
          ? guiasRed.map(g => `• **${g.id} — ${g.titulo}:** ${g.sintesis}`).join('\n')
          : '• Encabezado con lugar, fecha, hora y comparecientes con C.I.\n• Narrativa objetiva en tercera persona sin juicios subjetivos.\n• Cita textual Art. 80 LOPNNA entre comillas.\n• Cierre con lectura en voz alta y firmas.';
        return {
          escenario,
          texto:
            `¡Con mucho gusto te ayudo a redactarla impecable! Para que un acta escolar sea un verdadero escudo jurídico, guíate por estos pilares de la **Guía Técnica y del Manual de Redacción Jurídica**:\n\n` +
            `**1) Qué debes incluir paso a paso:**\n${detalle}\n\n` +
            `**2) Qué NO debes escribir:**\n` +
            `• Evita etiquetas subjetivas ("malcriado", "agresivo", "mentiroso", "delincuente") y vicios de redacción como el cosismo ("esa cosa"), gerundismo posterior o decir *"en base a"* (lo correcto es **"con base en"** o **"de conformidad con"**).\n\n` +
            `**3) Garantía del Derecho a ser Oído (Art. 80 LOPNNA):**\n` +
            `• Incluye siempre la cita textual entre comillas ("...") de lo manifestado por el estudiante y cierra con: *"Es todo, se leyó, se terminó y conformes firman siendo las..."*.\n\n` +
            `**4) ${bloqueEdadObligatorio(edad)}\n\n` +
            `**5) Artículos exactos aplicables:**\n` +
            `• Arts. 80 y 88 LOPNNA · Art. 49 CRBV · Guía Técnica de Actas Escolares y Manual de Redacción Jurídica.\n\n` +
            `Si me cuentas brevemente qué ocurrió en el caso, te redacto aquí mismo el borrador objetivo listo para pegar en tu acta.`,
          articulos: ['Art. 80 LOPNNA', 'Art. 88 LOPNNA', 'Art. 49 CRBV', 'Guía Técnica de Actas'],
          tipoActa: 'apertura',
          sugerenciaActa: 'Ir al Generador de Actas',
        };
      }

      default:
        return null;
    }
  }

  function generarBorradorRedaccionCaso(escenario, edad) {
    const descripciones = {
      acoso_escolar:
        '"En fecha [FECHA], siendo las [HORA], comparece ante esta Defensoría Escolar el/la estudiante [NOMBRE], titular de la C.I. [CÉDULA], de [EDAD] años de edad, cursante del [AÑO/SECCIÓN], quien manifiesta de viva voz lo siguiente: \'[TRANSCRIBIR AQUÍ CITA TEXTUAL DEL ESTUDIANTE SIN MODIFICAR SUS PALABRAS]\'. Se deja constancia objetiva de las conductas presuntamente reiteradas reportadas en el ámbito escolar, resguardando su integridad personal y escuchando por separado a las partes involucradas."',
      falta_respeto_docente:
        '"En fecha [FECHA], siendo las [HORA], en la sede de esta Defensoría Escolar, se deja constancia de la comparecencia del docente [NOMBRE DOCENTE] y del estudiante [NOMBRE ESTUDIANTE], de [EDAD] años, junto a su representante [NOMBRE REPRESENTANTE]. El docente expone de forma objetiva los hechos ocurridos en el aula el día [FECHA HECHO]. Acto seguido, en ejercicio del derecho a opinar y ser oído (Art. 80 LOPNNA), el estudiante expresa textualmente: \'[CITA TEXTUAL DEL ESTUDIANTE]\'. En mérito de lo expuesto y conforme a las Medidas Alternas de Resolución de Conflictos (DT-1 Num. 10 LOE), las partes acuerdan..."',
      maltrato_adulto:
        '"En fecha [FECHA], siendo las [HORA], se levanta la presente Acta de Entrevista y Constancia ante presunta vulneración a la integridad personal (Arts. 32 y 32-A LOPNNA). Se observa [DESCRIBIR ÚNICAMENTE SIGNOS VISIBLES O RELATO INICIAL SIN JUICIOS SUBJETIVOS]. En garantía del Art. 80 LOPNNA, el NNA manifiesta espontáneamente: \'[CITA TEXTUAL LITERAL]\'. De conformidad con el Art. 91 LOPNNA y la prohibición expresa de conciliación (Arts. 308–317 LOPNNA), se procede a la remisión inmediata ante el CPNNA y el Ministerio Público."',
      inasistencia:
        '"En fecha [FECHA], siendo las [HORA], esta Defensoría Escolar deja constancia del registro de inasistencias acumuladas por el estudiante [NOMBRE], de [EDAD] años, desde el [FECHA INICIO]. Habiéndose contactado al representante [NOMBRE], C.I. [CÉDULA], este manifiesta los motivos expuestos y asume el compromiso formal de garantizar la asistencia regular a partir del [FECHA], en cumplimiento del Art. 54 LOPNNA y Art. 17 LOE."',
    };

    const textoModelo = descripciones[escenario] || descripciones.falta_respeto_docente;
    const edadNota = edad !== null
      ? `Recuerda ajustar la edad (${edad} años) en los corchetes.`
      : 'Completa los campos entre corchetes `[...]` con los datos reales del expediente.';

    return {
      escenario: escenario || 'redaccion_acta',
      texto:
        `Aquí tienes un **borrador objetivo de redacción** adaptado al caso que estamos conversando, listo para copiar o adaptar:\n\n` +
        `${textoModelo}\n\n` +
        `• **Cierre formal obligatorio:** *"Es todo, se leyó, se terminó y conformes firman siendo las [HORA DE CIERRE]."* \n` +
        `• **Nota jurídica:** ${edadNota} No olvides dejar intacta la cita textual del estudiante entre comillas para cumplir con el **Art. 80 LOPNNA**.`,
      articulos: ['Art. 80 LOPNNA', 'Art. 88 LOPNNA', 'Guía Técnica de Actas'],
      tipoActa: escenario === 'maltrato_adulto' ? 'remision-cpnna' : (escenario === 'inasistencia' ? 'remision-cpnna' : 'compromiso'),
      sugerenciaActa: 'Abrir en Generador de Actas',
      modo: 'offline',
    };
  }

  function responderSeguimientoConversacional(textoUsuario, contexto) {
    const t = textoUsuario.trim();
    const { ultimoEscenario, ultimaEdad } = contexto;
    const nuevaEdad = detectarEdad(t);

    // 1. Saludo inicial natural sin consulta puntual todavía
    if (/^(hola+|buen(os|as)\s*(d[ií]as|tardes|noches)|saludos|hey|qu[eé] tal|necesito (ayuda|orientaci[oó]n)|tengo una duda|tengo un caso)[!.,\s]*$/i.test(t)) {
      return {
        texto:
          `¡Hola, colega! Qué gusto saludarte. Estoy aquí para acompañarte con calma y rigor jurídico en lo que necesites.\n\n` +
          `Cuéntame con tus propias palabras qué situación se presentó en el plantel (y, si la conoces, la edad aproximada del estudiante). Así vemos juntos los pasos correctos según la LOPNNA y la LOE.`,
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
          `¡Siempre a tu orden, colega! Estás haciendo una labor fundamental protegiendo los derechos de nuestros estudiantes y cuidando el debido proceso en tu escuela.\n\n` +
          `Si más adelante necesitas redactar el texto de un acta, revisar otro detalle o plantear un caso nuevo, escríbeme cuando quieras.`,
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

      // 3b. Pregunta qué hacer si el representante no asiste o se niega a firmar/ir
      if (/(representante|mam[aá]|pap[aá]|padre|madre).*(no va|no viene|no asiste|se niega|no quiere|no responde|no firm)|no vino el representante|no asisti[oó]/i.test(t)) {
        const esUrgente = ultimoEscenario === 'maltrato_adulto' || ultimoEscenario === 'abuso_sexual';
        return {
          escenario: ultimoEscenario,
          texto:
            `Es muy común que pase, colega, y la LOPNNA ya prevé cómo respaldar tu actuación si el representante **no asiste o se niega a colaborar**:\n\n` +
            `• **Deja constancia escrita de todo intento:** Registra en acta la fecha y hora de la citación entregada o llamada realizada, y anota *"No compareció pese a haber sido debidamente citado"*. Si asistió y se niega a firmar, deja constancia con dos testigos del plantel.\n` +
            `• **Segunda citación con fecha límite:** Envía una segunda boleta de citación indicando claramente que el derecho a la educación y protección del NNA exige su corresponsabilidad (Art. 54 LOPNNA y Art. 17 LOE).\n` +
            `• **Remisión al CPNNA por incumplimiento:** Si persiste la incomparecencia o negligencia (y de forma **inmediata** si hablamos de maltrato o peligro), remite el expediente al **CPNNA** para que dicte medida de protección y convoque obligatoriamente al representante (Arts. 126 y 160 LOPNNA).\n` +
            (esUrgente ? `\n⚠️ **Recuerda:** En el caso que estamos tratando está **prohibido conciliar** y no debes esperar al representante agresor para denunciar ante CPNNA/Fiscalía (Art. 91 LOPNNA, aviso máx. 48 h).\n` : '') +
            `\n¿Quieres que preparemos de una vez el acta de incomparecencia o la remisión al CPNNA?`,
          articulos: ['Art. 54 LOPNNA', 'Art. 91 LOPNNA', 'Art. 126 LOPNNA', 'Art. 160 LOPNNA', 'Art. 17 LOE'],
          tipoActa: 'remision-cpnna',
          sugerenciaActa: 'Remisión al CPNNA',
          urgente: esUrgente,
          modo: 'offline',
        };
      }

      // 3c. Pregunta si se puede conciliar / llegar a un acuerdo de paz
      if (/concili|acuerdo de paz|mediar|perdonar|disculp/i.test(t)) {
        const prohibido = ultimoEscenario === 'maltrato_adulto' || ultimoEscenario === 'abuso_sexual';
        return {
          escenario: ultimoEscenario,
          texto: prohibido
            ? `**No, en este caso está terminantemente PROHIBIDO conciliar.** Los Arts. 308–317 LOPNNA excluyen de la conciliación cualquier hecho de violencia, maltrato grave, trato cruel o abuso sexual.\n\nLo que corresponde legalmente es documentar de forma objetiva (incluyendo la escucha protegida del Art. 80) y remitir/denunciar de inmediato ante **CPNNA y Fiscalía** (Art. 91 LOPNNA).`
            : `Sí se pueden aplicar **Medidas Alternas de Resolución de Conflictos (MARC)** y **conciliación educativa voluntaria** (Arts. 201–204 y 308–317 LOPNNA; DT-1 Num. 10 LOE), **siempre que no exista delito ni violencia grave**, el acuerdo sea voluntario y se escuche antes al estudiante (Art. 80 LOPNNA).`,
          articulos: prohibido ? ['Art. 91 LOPNNA', 'Art. 308-317 LOPNNA'] : ['Art. 80 LOPNNA', 'Art. 201-204 LOPNNA', 'DT-1 Num. 10 LOE'],
          tipoActa: prohibido ? 'remision-cpnna' : 'compromiso',
          sugerenciaActa: prohibido ? 'Remisión al CPNNA' : 'Acta de Compromiso / MARC',
          urgente: prohibido,
          modo: 'offline',
        };
      }

      // 3d. Aclara o cambia únicamente la edad ("tiene 15 años", "y si tiene 12?")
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

    // 1. Verificar escenario explícito en el mensaje actual
    const escenarioActual = detectarEscenarioPrincipal(textoUsuario);
    if (escenarioActual) {
      const resp = construirRespuestaEscenario(escenarioActual, edadEfectiva, textoUsuario, false);
      if (resp) {
        resp.modo = 'offline';
        return resp;
      }
    }

    // 2. Verificar saludo, agradecimiento o seguimiento conversacional del hilo actual
    const seguimiento = responderSeguimientoConversacional(textoUsuario, contexto);
    if (seguimiento) {
      return seguimiento;
    }

    // 3. Búsqueda por artículo específico (LOPNNA / LOE / CRBV)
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
              `Claro, aquí tienes el detalle del **${reg.id} (${reg.fuenteLabel}) — ${reg.titulo}**:\n\n` +
              `"${reg.sintesis}"\n\n` +
              `• **En la práctica escolar:** Recuerda siempre respaldar tus actuaciones garantizando el derecho del estudiante a ser oído (**Art. 80 LOPNNA**) y distinguiendo infracciones por edad (**<14 años solo CPNNA**; **>=14 años CPNNA + Sistema Penal Adolescente**).\n\n` +
              `¿Quieres ver cómo aplicar este artículo en el caso concreto de tu plantel?`,
            articulos: [`${reg.id} ${reg.fuenteLabel}`, 'Art. 80 LOPNNA'],
            tipoActa: null,
            modo: 'offline',
          };
        }
      }
      const fallbackArt = BASE_LEGAL.find(b => b.art.toLowerCase().includes(numArt.toLowerCase()));
      if (fallbackArt) {
        return {
          texto: `**${fallbackArt.art}:**\n\n"${fallbackArt.texto}"\n\n¿Deseas saber cómo aplicarlo en un acta o caso específico?`,
          articulos: [fallbackArt.art],
          tipoActa: null,
          modo: 'offline',
        };
      }
    }

    // 4. Búsqueda semántica en la Base Documental Comprimida (LOPNNA, LOE, Redacción)
    const coincidencias = obtenerFragmentosDocumentales(textoUsuario, 3);
    if (coincidencias.length > 0) {
      const cuerpo = coincidencias
        .map(c => `• **${c.id} (${c.fuenteLabel}) — ${c.titulo}:** ${c.sintesis}`)
        .join('\n\n');
      return {
        escenario: contexto.ultimoEscenario || undefined,
        texto:
          `Con gusto reviso ese punto en nuestros documentos legales:\n\n${cuerpo}\n\n` +
          `Recuerda garantizar siempre el derecho del estudiante a opinar y ser oído (**Art. 80 LOPNNA**) y aplicar en infracciones el criterio de edad (**<14 años solo CPNNA**, **>=14 años CPNNA + Sistema Penal Adolescente**).\n\n` +
          `Si me cuentas un poco más del caso (qué ocurrió y qué edad tiene el estudiante), te doy el paso a paso completo.`,
        articulos: coincidencias.map(c => `${c.id} (${c.fuenteLabel})`),
        tipoActa: null,
        modo: 'offline',
      };
    }

    // 5. Respuesta conversacional abierta cuando falta detalle del caso
    return {
      escenario: contexto.ultimoEscenario || undefined,
      texto:
        `Te escucho, colega. Para orientarte exactamente como lo necesitas en este caso, cuéntame un par de detalles:\n\n` +
        `• **¿Qué ocurrió exactamente?** (por ejemplo: acoso entre compañeros, inasistencias, falta de respeto al docente, maltrato de un adulto o una infracción).\n` +
        `• **¿Qué edad tiene el estudiante?** (es clave para saber si se atiende solo ante el **CPNNA (<14 años)** o con el **Sistema Penal Adolescente (>=14 años)**).\n\n` +
        `Con esa información te indico paso a paso qué hacer, qué evitar y qué artículos citar en el acta.`,
      articulos: ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 531-532 LOPNNA'],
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

    // Enviar hasta los últimos 12 turnos para mantener una conversación realmente fluida
    const turnosRecientes = (historialChat || [])
      .slice(-12)
      .filter(m => m && m.respuesta && m.respuesta.texto)
      .map(m => ({
        role: m.origen === 'usuario' ? 'user' : 'model',
        parts: [{ text: String(m.respuesta.texto).slice(0, 2000) }],
      }));

    if (
      turnosRecientes.length > 0 &&
      turnosRecientes[turnosRecientes.length - 1].role === 'user' &&
      turnosRecientes[turnosRecientes.length - 1].parts[0].text.trim() === textoUsuario.trim()
    ) {
      turnosRecientes.pop();
    }

    const contextoDocs = construirContextoDocumentalParaGemini(textoUsuario);
    const promptConContexto = contextoDocs
      ? `${contextoDocs}\n\n[MENSAJE ACTUAL DEL DOCENTE]\n${textoUsuario}`
      : textoUsuario;

    const payload = {
      systemInstruction: {
        parts: [{ text: INSTRUCCION_SISTEMA_GEMINI }],
      },
      contents: [
        ...turnosRecientes,
        { role: 'user', parts: [{ text: promptConContexto }] },
      ],
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 4096,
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
          local.avisoFallback = 'Señal inestable con Gemini; respondiendo automáticamente con el Motor Local Documental.';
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
      `¡Hola, colega! 👋 Soy tu **Abogado Escolar de confianza (Online + Offline)**.\n\n` +
      `Puedes conversar conmigo con total naturalidad, contarme qué pasó en el plantel y hacerme todas las repreguntas que necesites. ` +
      `Si tienes internet y tu clave de **Google AI Studio** configurada en **⚙️**, responderé conectado a **Gemini 2.5 Flash**; si estás sin señal, te sigo acompañando al instante con nuestra **Base Documental LOPNNA · LOE · Redacción**.\n\n` +
      `¿Qué situación escolar tienes hoy sobre la mesa?`,
    articulos: ['Art. 80 LOPNNA', 'Art. 91 LOPNNA', 'Art. 531-532 LOPNNA'],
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
