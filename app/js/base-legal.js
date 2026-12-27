/**
 * base-legal.js — Base Legal Offline Comprimida y Optimizada
 * Defensoría Escolar Pro
 *
 * Extrae, depura y comprime en formato tabular compacto el contenido clave de:
 * 1. LOPNNA (G.O. Ext. 5.859 del 10/12/2007) — 1,78 MB PDF -> índices escolares esenciales
 * 2. LOE (G.O. 5.929 Ext. del 15/08/2009) — 420 KB PDF -> principios, convivencia y régimen
 * 3. Manual de Redacción Jurídica (Ismael Rodríguez Campos) + Guía Técnica de Actas Escolares
 *    — 68,4 MB PDFs -> reglas de redacción objetiva, conectores, vicios y 4 pilares del acta
 *
 * Diseñado para carga instantánea (<5 ms) y búsqueda 100% offline sin consumo excesivo de RAM.
 */
window.BaseLegal = (function () {
  'use strict';

  // Metadatos de compresión para mostrar rendimiento offline al docente
  const METADATOS = {
    fuentes: [
      { id: 'lopnna', nombre: 'LOPNNA (G.O. 5.859)', pesoOriginalKB: 1783 },
      { id: 'loe', nombre: 'LOE (Ley Orgánica de Educación)', pesoOriginalKB: 420 },
      { id: 'redaccion', nombre: 'Manual de Redacción Jurídica y Actas', pesoOriginalKB: 68477 },
    ],
    totalOriginalMB: 70.7,
  };

  /**
   * Estructura compacta por tupla: [id, titulo, sintesis, palabrasClave]
   * Se expande bajo demanda sin duplicar claves de objeto en memoria.
   */
  const REGISTROS = {
    lopnna: [
      ['Art. 1', 'Objeto de la LOPNNA', 'Garantiza a todos los niños y adolescentes en territorio venezolano el disfrute pleno y efectivo de sus derechos y garantías desde el instante de su concepción mediante protección integral.', 'objeto proteccion integral garantias'],
      ['Art. 2', 'Definición de Niño y Adolescente', 'Niño o niña es toda persona con menos de doce años de edad. Adolescente es toda persona con doce años o más y menos de dieciocho años de edad.', 'edad nino adolescente 12 18 definicion'],
      ['Art. 3', 'Igualdad y No Discriminación', 'Las disposiciones se aplican por igual sin discriminación por raza, color, sexo, edad, idioma, pensamiento, conciencia, religión, origen, posición económica o discapacidad.', 'igualdad discriminacion inclusion derechos'],
      ['Art. 4-A', 'Principio de Corresponsabilidad', 'El Estado, las familias y la sociedad son corresponsables en la defensa y garantía de los derechos de niños y adolescentes, asumiendo cada actor su rol protector.', 'corresponsabilidad familia estado sociedad escuela'],
      ['Art. 7', 'Prioridad Absoluta', 'El Estado, familias y sociedad deben asegurar todos los derechos con prioridad absoluta: preferencia en atención, auxilio, políticas públicas y asignación de recursos.', 'prioridad absoluta preferencia atencion auxilio'],
      ['Art. 8', 'Interés Superior del Niño', 'Obliga a tomar la decisión más favorable para el desarrollo integral y ejercicio pleno de derechos; en conflicto entre derechos colectivos e individuales prevalece el interés superior del niño.', 'interes superior decision proteccion'],
      ['Art. 9', 'Principio de Gratuidad', 'Las solicitudes, pedimentos, demandas y actuaciones administrativas o judiciales en materia LOPNNA se harán en papel común y sin estampillas ni aranceles.', 'gratuidad actas tramites papel comun'],
      ['Art. 12', 'Naturaleza de los Derechos y Garantías', 'Los derechos y garantías reconocidos son inherentes a la persona humana, de orden público, intransigibles, irrenunciables, interdependientes e indivisibles.', 'orden publico irrenunciables derechos'],
      ['Art. 16', 'Derecho a un Nombre y Nacionalidad', 'Todo niño y adolescente tiene derecho a un nombre propio, apellidos del padre y madre y a ser inscrito en el Registro Civil de forma gratuita inmediatamente después de nacer.', 'identidad nombre partida nacimiento cedula registro'],
      ['Art. 22', 'Derecho a Documentos Públicos de Identidad', 'Tienen derecho a obtener documentos públicos que comprueben su identidad (partida, cédula). Ningún plantel puede negar el ingreso o prosecución escolar por falta temporal de documento.', 'identidad cedula documentos inscripcion escolar'],
      ['Art. 26', 'Derecho a ser Criado en una Familia', 'Derecho a vivir, ser criado y desarrollarse en el seno de su familia de origen; excepcionalmente en familia sustituta, jamás con separación arbitraria por pobreza.', 'familia origen sustituta crianza'],
      ['Art. 30', 'Derecho a un Nivel de Vida Adecuado', 'Comprende alimentación nutritiva y balanceada, vestido apropiado y vivienda digna, segura e higiénica; la insuficiencia económica obliga al Estado a apoyar a la familia.', 'alimentacion vestido vivienda nivel vida'],
      ['Art. 32', 'Derecho a la Integridad Personal', 'Prohíbe el maltrato físico, psíquico o moral, torturas y tratos crueles, inhumanos o degradantes en familia, escuela o comunidad.', 'integridad maltrato violencia trato cruel proteccion'],
      ['Art. 32-A', 'Derecho al Buen Trato', 'Comprende una crianza y educación no violenta basada en el amor, el afecto, la comprensión mutua, el respeto recíproco y la solidaridad. Prohíbe castigos físicos o humillantes.', 'buen trato castigo fisico disciplina positiva crianza'],
      ['Art. 33', 'Protección contra Abuso y Explotación Sexual', 'Protege contra cualquier forma de abuso, acoso y explotación sexual. El Estado y planteles deben garantizar atención inmediata, confidencial y denuncia oportuna.', 'abuso sexual acoso explotacion proteccion denuncia'],
      ['Art. 41', 'Derecho a la Salud y Servicios de Salud', 'Garantiza atención integral, oportuna y gratuita de salud y acceso prioritario en centros públicos ante emergencias o requerimientos médicos escolares.', 'salud emergencia medica atencion sanitaria'],
      ['Art. 48', 'Derecho a Atención Médica de Emergencia', 'Todos los centros de salud públicos y privados están obligados a prestar atención médica de emergencia inmediata a niños y adolescentes sin exigir depósitos previos.', 'emergencia medica hospital clinica urgencia'],
      ['Art. 50', 'Salud Sexual y Reproductiva', 'Derecho a información y educación en salud sexual y reproductiva según desarrollo; adolescentes desde 14 años tienen derecho a solicitar servicios confidenciales.', 'salud sexual reproductiva embarazo adolescente'],
      ['Art. 51', 'Protección contra Sustancias Estupefacientes', 'Protege contra consumo, venta o inducción al uso de alcohol, tabaco, chimó, drogas o psicotrópicos; requiere prevención escolar y remisión terapéutica.', 'drogas alcohol sustancias tabaco prevencion'],
      ['Art. 53', 'Derecho a la Educación', 'Educación gratuita y obligatoria en instituciones públicas; debe asegurarse inscripción cercana, cupo garantizado y permanencia sin exclusiones ni cobros indebidos.', 'educacion cupo inscripcion gratuita permanencia'],
      ['Art. 54', 'Obligación de Padres y Representantes en Educación', 'Padres, representantes o responsables tienen la obligación inmediata de garantizar la inscripción oportuna y asistencia regular a clases, participando activamente en el proceso educativo.', 'inasistencia representantes obligacion asistencia abandono'],
      ['Art. 55', 'Derecho a Participar en el Proceso de Educación', 'Derecho a ser informados y participar activamente en su educación; igualmente garantiza el derecho de padres y representantes a involucrarse y dialogar con el plantel.', 'participacion representantes comunicacion escuela'],
      ['Art. 56', 'Derecho a ser Respetado por los Educadores', 'Todos los niños y adolescentes tienen derecho a ser respetados por sus educadores; queda prohibido el trato humillante, descalificación verbal, burla o agresión docente.', 'respeto educadores docentes trato digno bullying docente'],
      ['Art. 57', 'Disciplina Escolar Acorde con los Derechos', 'La disciplina escolar debe administrarse respetando derechos, garantías y dignidad. Prohíbe sanciones corporales, colectivas, expulsión arbitraria o exclusión por embarazo.', 'disciplina escolar expulsion embarazo sanciones medidas'],
      ['Art. 65', 'Derecho al Honor, Reputación, Propia Imagen e Intimidad', 'Prohíbe exponer o divulgar datos, fotografías o videos de niños o adolescentes en redes sociales o medios que lesionen su honor, vida privada o identidad en casos disciplinarios/penales.', 'honor imagen confidencialidad redes sociales fotos privacidad'],
      ['Art. 80', 'Derecho a Opinar y a ser Oído', 'Derecho a expresar libremente su opinión en familia, escuela y procedimientos, y a que su voz sea tomada en cuenta según su desarrollo. Toda acta disciplinaria o de orientación debe escucharlo.', 'opinar ser oido declaracion acta escucha garantia'],
      ['Art. 86', 'Derecho a Defender sus Derechos', 'Todos los niños y adolescentes pueden acudir directamente ante cualquier autoridad o defensoría escolar para exigir protección, sin necesidad de autorización de padres cuando el conflicto los involucra.', 'defensa acudir defensoria autonomia proteccion'],
      ['Art. 88', 'Derecho a la Defensa y al Debido Proceso', 'Todo procedimiento escolar o administrativo sancionatorio debe garantizar notificación previa, derecho a ser oído, defensa, presentación de pruebas y decisión motivada.', 'debido proceso defensa pruebas notificacion sancion'],
      ['Art. 91', 'Deber y Derecho de Denunciar Amenazas o Violaciones', 'Toda persona —y obligatoriamente directivos y docentes— que tenga conocimiento de violación o amenaza grave debe denunciarla de inmediato ante CPNNA, Fiscalía o autoridad competente. Si el agresor es padre/representante, notificar en máximo 48 horas.', 'denuncia obligacion docente 48 horas cpnna fiscalia'],
      ['Art. 92', 'Prevención y Sanción por Omisión de Denuncia', 'Establece responsabilidad administrativa y penal para autoridades educativas o sanitarias que omitan reportar sospechas fundadas de maltrato o abuso.', 'omision denuncia responsabilidad directivos'],
      ['Art. 93', 'Deberes de Niños y Adolescentes', 'Honrar la patria, respetar derechos de los demás, respetar a padres/educadores, cumplir obligaciones escolares y conservar el ambiente; su exigencia va acorde a la edad y sin lesionar derechos.', 'deberes convivencia normas cumplimiento'],
      ['Art. 96', 'Edad Mínima de Admisión al Trabajo', 'Se fija en catorce años la edad mínima para el trabajo en todo el territorio nacional; el trabajo adolescente requiere protección especial y no puede interferir con la escolaridad.', 'trabajo infantil 14 anos explotacion laboral escolaridad'],
      ['Art. 125', 'Definición de Medidas de Protección', 'Son medidas que impone la autoridad competente cuando se produce amenaza o violación de derechos por acción u omisión de Estado, sociedad, padres o escuela, con el fin de restituirlos.', 'medidas proteccion restitucion amenaza'],
      ['Art. 126', 'Tipos de Medidas de Protección (CPNNA)', 'Incluye inclusión en programas de apoyo, inscripción y asistencia obligatoria a escuela, orientación familiar, tratamiento médico/psicológico, orden de abstención y abrigo excepcional.', 'inclusion escolar tratamiento psicologico orientacion abrigo'],
      ['Art. 158', 'Consejo de Protección de Niños, Niñas y Adolescentes (CPNNA)', 'Órgano administrativo municipal encargado de asegurar la protección en caso de amenaza o violación individual de derechos mediante medidas administrativas de cumplimiento obligatorio.', 'cpnna consejo proteccion municipio medida administrativa'],
      ['Art. 160–161', 'Atribuciones del Consejo de Protección', 'Instar a conciliación o dictar medidas de protección inmediatas (Art. 126), emitir autorizaciones de viaje/trabajo y denunciar hechos punibles ante el Ministerio Público.', 'atribuciones cpnna conciliacion denuncia ministerio publico'],
      ['Art. 201–204', 'Defensorías de Niños, Niñas y Adolescentes', 'Servicios de interés público que promueven derechos, orientan familias, realizan conciliaciones voluntarias en conflictos de convivencia y remiten casos graves al CPNNA o Fiscalía.', 'defensoria escolar conciliacion orientacion remision'],
      ['Art. 219', 'Multas por Violación de Derechos Educativos', 'Sanciona con multa a quien niegue o restrinja indebidamente el derecho a la educación o imponga sanciones disciplinarias ilegales en instituciones educativas.', 'multa sancion plantel educacion'],
      ['Art. 220', 'Violación de Derechos y Garantías en Escuelas', 'Multa de 15 a 90 U.T. a directores o docentes que violen derechos en instituciones educativas, apliquen castigos prohibidos o excluyan alumnos ilegalmente.', 'sancion director plantel 15 90 ut'],
      ['Art. 221', 'Violación del Derecho a Opinar y ser Oído', 'Sanciona al funcionario, educador o autoridad que impida o coarte el derecho del estudiante o niño a expresar su opinión y ser escuchado en asuntos que le conciernen.', 'sancion impedir opinion ser oido'],
      ['Art. 226', 'Violación del Derecho a la Educación', 'Sanciona con multa a quien viole garantías educativas: exigir pagos ilegales en planteles oficiales, negar inscripción por falta de documentos o retener boletas/títulos.', 'retencion documentos cobro inscripcion multa'],
      ['Art. 227', 'Violación de Confidencialidad', 'Sanciona con multa a quien divulgue datos, nombres o imágenes de niños o adolescentes en procedimientos judiciales, policiales o disciplinarios.', 'confidencialidad imagen sancion multa divulgacion'],
      ['Art. 254', 'Trato Cruel o Maltrato (Delito)', 'Quien someta a un niño o adolescente a trato cruel o maltrato físico, psíquico o moral que cause sufrimiento grave será penado con prisión de 1 a 3 años.', 'trato cruel maltrato delito prision fiscalia'],
      ['Art. 258–260', 'Explotación y Abuso Sexual (Delitos)', 'Tipifica delitos graves de explotación sexual, abuso y pornografía infantil con penas severas de prisión sin prescripción ordinaria y obliga a denuncia penal inmediata.', 'abuso sexual delito prision fiscalia denuncia inmediata'],
      ['Art. 275', 'Omisión de Denuncia (Delito)', 'Quien teniendo deber legal (educador, médico, funcionario) omita denunciar tortura, trato cruel o abuso sexual conocido en el ejercicio de su cargo será penado con prisión de 3 meses a 1 año.', 'omision denuncia delito prision educador funcionario'],
      ['Art. 308–317', 'Procedimiento de Conciliación ante Defensorías', 'La conciliación es voluntaria, gratuita, confidencial y no aplicable en casos de delito, violencia grave o abuso sexual; culmina en acuerdo escrito ejecutable ante el CPNNA.', 'conciliacion acuerdo voluntaria defensoria no aplica abuso'],
      ['Art. 358', 'Instituciones de Convivencia Familiar', 'Regula el derecho del niño a mantener contacto directo con ambos progenitores tras separación; los conflictos graves se canalizan por CPNNA o Tribunal de Protección.', 'convivencia familiar padres custodia separacion'],
      ['Art. 531', 'Ámbito del Sistema Penal de Responsabilidad del Adolescente', 'Aplica únicamente a adolescentes entre 12 y menos de 18 años que incurran en hechos punibles tipificados como delitos o faltas en la ley penal.', 'penal adolescente 12 18 delito responsabilidad'],
      ['Art. 532', 'Niños Menores de 12 Años (Exentos de Responsabilidad Penal)', 'Cuando un niño menor de 12 años incurra en un hecho punible, nunca se le aplica proceso penal; solo proceden medidas de protección dictadas por el CPNNA y orientación familiar.', 'menor 12 anos exento penal medida proteccion cpnna'],
      ['Art. 533', 'Grupos Etarios en Responsabilidad Penal (12–13 y 14–17)', 'Diferencia las sanciones aplicables: grupo de 12 a menos de 14 años (sin privación de libertad ordinaria salvo excepciones graves) y grupo de 14 a menos de 18 años.', 'grupos etarios 14 anos sancion adolescente'],
      ['Art. 542', 'Derecho a ser Oído en Materia Penal Adolescente', 'Garantiza al adolescente el derecho a declarar o abstenerse sin coacción y con presencia obligatoria de su defensor público o privado y representante.', 'declaracion defensa penal adolescente garantia'],
      ['Art. 545', 'Confidencialidad de Identidad en Casos Penales', 'Prohíbe absolutamente divulgar identidad, nombre completo, dirección o fotografía de adolescentes investigados o sancionados por hechos punibles.', 'confidencialidad penal identidad privacidad'],
      ['Art. 549', 'Separación de Adultos', 'En cualquier retención preventiva o detención policial, los adolescentes deben permanecer estrictamente separados de personas adultas en recintos especializados.', 'separacion adultos detencion adolescente'],
      ['Art. 620–628', 'Medidas Socioeducativas (Orientación y Libertad Asistida)', 'Incluye amonestación, imposición de reglas de conducta, servicios a la comunidad, libertad asistida, semi-libertad y privación de libertad como último recurso y menor tiempo posible.', 'medidas socioeducativas comunidad amonestacion libertad asistida']
    ],

    loe: [
      ['Art. 1', 'Objeto de la LOE', 'Desarrolla los principios y valores rectores, derechos, garantías y deberes en educación asumida por el Estado como función indeclinable y derecho humano fundamental.', 'objeto loe derecho humano educacion'],
      ['Art. 3', 'Principios y Valores Rectores', 'Democracia participativa, responsabilidad social, igualdad sin discriminación, defensa de la soberanía, formación para la paz, tolerancia, justicia, solidaridad y respeto a los derechos humanos.', 'principios valores paz tolerancia convivencia'],
      ['Art. 5', 'Estado Docente', 'El Estado ejerce la rectoría del Sistema Educativo garantizando educación gratuita en todos los niveles oficiales, infraestructura digna, docentes idóneos y supervisión permanente.', 'estado docente rectoria gratuidad supervision'],
      ['Art. 6 (1.10–1.11)', 'Gratuidad y Prohibición de Retención de Documentos', 'Prohíbe exigir pagos o contribuciones obligatorias en instituciones oficiales y prohíbe retener calificaciones, boletines o títulos por deudas o conflictos administrativos.', 'gratuidad retencion boletines titulos cobros ilegales'],
      ['Art. 6 (3.5)', 'Escuela como Espacio de Paz y Convivencia', 'Establece la obligatoriedad de construir la escuela como espacio de convivencia democrática, cultura de paz, resolución pacífica de conflictos y respeto mutuo.', 'escuela espacio paz convivencia resolucion conflictos'],
      ['Art. 7–8', 'Educación Laica e Igualdad de Género', 'Garantiza educación laica independiente de dogmas confesionales e igualdad plena de género entre niñas, niños, adolescentes y docentes sin estereotipos excluyentes.', 'laica igualdad genero inclusion'],
      ['Art. 10–12', 'Prohibición de Propaganda Partidista e Incitación al Odio', 'Prohíbe utilizar los planteles educativos para propaganda política partidista, proselitismo o difusión de discursos de odio, violencia o discriminación.', 'propaganda odio violencia neutralidad plantel'],
      ['Art. 14–15', 'Fines de la Educación Integral', 'Desarrollar el potencial creativo, pensamiento crítico, ética ciudadana, valoración del trabajo liberador, conciencia ecológica y cultura de paz y derechos humanos.', 'fines educacion integral ciudadania etica'],
      ['Art. 17', 'Corresponsabilidad de las Familias', 'Las familias tienen el deber, derecho y responsabilidad en la orientación y formación de valores, hábitos de estudio, convivencia respetuosa y seguimiento escolar permanente.', 'familias representantes deber seguimiento valores'],
      ['Art. 18–20', 'Comunidad Educativa y Consejos Educativos', 'La comunidad educativa agrupa a padres, docentes, estudiantes, personal administrativo y obrero en corresponsabilidad para construir acuerdos de convivencia y gestión participativa.', 'comunidad educativa consejos educativos acuerdos convivencia'],
      ['Art. 21', 'Organización del Estudiantado', 'Reconoce las organizaciones estudiantiles (voceros y consejos) como espacios legítimos de participación democrática en la vida institucional y elaboración de acuerdos.', 'estudiantes organizacion voceros participacion'],
      ['Art. 25', 'Estructura del Sistema Educativo', 'Organiza el subsistema de Educación Básica (Inicial, Primaria y Media General/Técnica) y el subsistema de Educación Universitaria, garantizando prosecución continua.', 'sistema educativo niveles inicial primaria media'],
      ['Art. 44', 'Evaluación Educativa Integral y Continua', 'La evaluación es democrática, participativa, continua, integral y formativa; nunca puede usarse como represalia punitiva o sanción por conducta ajena al desempeño.', 'evaluacion notas represalia conducta formativa'],
      ['Art. 49', 'Régimen y Calendario Escolar', 'Establece un mínimo de doscientos (200) días hábiles de actividades educativas anuales garantizando continuidad pedagógica y derecho efectivo al aprendizaje.', 'calendario escolar 200 dias clases continuidad'],
      ['DT-1 Num. 1', 'Debido Proceso en Procedimientos Disciplinarios', 'La Disposición Transitoria Primera exige que todo procedimiento sancionatorio contra estudiantes o personal respete estrictamente derecho a ser oído, defensa y proporcionalidad.', 'disposicion transitoria debido proceso sancion defensa'],
      ['DT-1 Num. 3.3', 'Prohibición de Retener Documentos en Planteles Privados', 'En planteles privados está estrictamente prohibido suspender clases, negar evaluaciones o retener documentos académicos del estudiante por insolvencia económica de sus representantes.', 'privados morosidad insolvencia retener documentos'],
      ['DT-1 Num. 5', 'Faltas Graves del Personal Docente', 'Tipifica como faltas graves del docente aplicar castigos corporales o afrentosos, violencia verbal/psicológica, negligencia grave en cuidado de alumnos o incumplimiento de deberes protectores.', 'faltas graves docente castigos negligencia violencia'],
      ['DT-1 Num. 10', 'Medidas Alternas de Resolución de Conflictos (MARC)', 'Para la disciplina estudiantil solo se aplican medidas pedagógicas y alternas de mediación y conciliación dentro del marco de la LOPNNA, sin vulnerar el derecho a permanecer estudiando.', 'marc mediacion conciliacion disciplina escolar lopnna']
    ],

    redaccion: [
      ['Pilar I (Acta)', 'Encabezado: Tiempo, Espacio e Identidad Plena', 'Toda acta debe iniciar con fecha exacta, hora de inicio, lugar específico (plantel/aula/oficina) e identificación completa de los comparecientes: nombres, apellidos, cédula de identidad y rol exacto.', 'acta encabezado fecha hora cedula comparecientes rol'],
      ['Pilar II (Acta)', 'Narrativa Objetiva Libre de Juicios Subjetivos', 'Describa hechos concretos, observables y cronológicos ("manifestó en voz alta...", "se constató lesión visible en...") sin usar adjetivos descalificativos ("malcriado", "agresivo", "problemático", "mentiroso").', 'objetividad hechos observables sin juicios etiqueta acta'],
      ['Pilar III (Acta)', 'Garantía Art. 80 LOPNNA y Cita Textual (So Pena de Nulidad)', 'Todo estudiante involucrado debe opinar libremente. Se debe transcribir entre comillas ("...") sus propias palabras en primera persona, sin coacción ni distorsión; omitirlo vicia de nulidad el acta disciplinaria.', 'art 80 cita textual estudiante nulidad declaracion'],
      ['Pilar IV (Acta)', 'Intervención Pedagógica, Acuerdos y Cierre Formal', 'Registrar acuerdos medibles (quién, qué y fecha de revisión), remisiones (CPNNA, Orientación, Salud) y cerrar con lectura en voz alta mediante la fórmula: "Es todo, se leyó, se terminó y conformes firman siendo las...".', 'acuerdos remision cierre lectura formula final firmas'],
      ['Cualidades Jurídicas', 'Exactitud, Claridad, Concisión, Propiedad y Fundamentación', 'Según el Manual de Redacción Jurídica (Cap. 3): use términos legales exactos, oraciones cortas sujeto+verbo+predicado, evite rodeos, respete la dignidad de las partes y fundamente siempre cada medida en artículo vigente.', 'manual redaccion claridad exactitud concision fundamentacion'],
      ['Tono e Impersonalidad', 'Estilo Formal, Impersonal y Voz Activa Clara', 'Redacte en tercera persona impersonal ("Se deja constancia...", "Comparece ante esta Defensoría..."), manteniendo respeto institucional sin tono coloquial ni familiaridades que resten validez probatoria.', 'tono impersonal tercera persona formalidad validez'],
      ['Vicios a Evitar', 'Cosismo, Gerundismo, Pleonasmo, Anfibología y Queísmo', 'Evite palabras vacías ("cosa", "algo"), abuso del gerundio posterior ("firmando luego el acta" -> "y luego firmó"), redundancias ("testigo presencial", "subir arriba", "lapso de tiempo") y ambigüedades sintácticas.', 'vicios cosismo gerundismo pleonasmo anfibologia queismo'],
      ['Conectores: Apertura y Causa', 'Fórmulas para Introducir Hechos y Fundamentar Motivos', 'Apertura/Exposición: "En virtud de lo expuesto", "De conformidad con", "En atención a". Causa/Motivación: "Considerando que", "Dado que", "Por cuanto", "En razón de lo antes señalado".', 'conectores apertura causa considerando por cuanto'],
      ['Conectores: Orden y Contraste', 'Fórmulas Cronológicas y de Contraste Argumentativo', 'Orden temporal: "En primer término", "Seguidamente", "Posteriormente", "Acto seguido", "Finalmente". Contraste/Objeción: "No obstante", "Sin embargo", "Por el contrario", "A pesar de lo manifestado".', 'conectores orden cronologia contraste sin embargo acto seguido'],
      ['Conectores: Cierre y Conclusión', 'Fórmulas para Acuerdos y Cierre Resolutivo', 'Conclusión/Acuerdo: "En consecuencia", "Por lo tanto", "En tal sentido se acuerda", "En mérito de lo expuesto". Remisión: "De acuerdo con lo previsto en", "Para los fines legales consiguientes".', 'conectores cierre conclusion en consecuencia por lo tanto'],
      ['Glosario Correcto', 'Usos Jurídicos Correctos vs. Incorrectos (Manual)', 'Use "con base en" (no "en base a"); "de conformidad con" (no "de acuerdo a"); "a efectos de" o "con el objeto de" (no "a objeto de"); "haya lugar" (no "haiga"); distinguir "aprehender" (retener) de "aprender".', 'glosario correccion en base a con base en usos'],
      ['Secuencia Progresiva', 'Etapas del Abordaje Escolar antes de Remisión Externa', 'Salvo delito o violencia grave (denuncia directa inmediata), seguir secuencia: 1) Acta inicial diagnóstica + escucha Art. 80; 2) Citación y acuerdos con representante; 3) Acta de seguimiento verificable; 4) Remisión motivada a CPNNA/Fiscalía.', 'etapas secuencia progresiva seguimiento remision']
    ]
  };

  function normalizarTexto(txt) {
    return String(txt || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s.-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function expandirRegistro(fuente, tupla) {
    return {
      fuente,
      fuenteLabel: fuente === 'lopnna' ? 'LOPNNA' : fuente === 'loe' ? 'LOE' : 'Redacción Jurídica',
      id: tupla[0],
      titulo: tupla[1],
      sintesis: tupla[2],
      tags: tupla[3],
    };
  }

  /**
   * Busca artículos y reglas en la base local offline ordenados por relevancia.
   */
  function buscar(consulta, filtroFuente = 'todas', limite = 8) {
    const qNorm = normalizarTexto(consulta);
    const fuentes = filtroFuente === 'todas'
      ? ['lopnna', 'loe', 'redaccion']
      : (REGISTROS[filtroFuente] ? [filtroFuente] : ['lopnna', 'loe', 'redaccion']);

    if (!qNorm) {
      const lista = [];
      fuentes.forEach(f => {
        REGISTROS[f].slice(0, filtroFuente === 'todas' ? 3 : limite).forEach(t => lista.push(expandirRegistro(f, t)));
      });
      return lista.slice(0, limite);
    }

    const tokens = qNorm.split(' ').filter(t => t.length >= 2);
    const resultados = [];

    fuentes.forEach(f => {
      REGISTROS[f].forEach(tupla => {
        const [id, titulo, sintesis, tags] = tupla;
        const idNorm = normalizarTexto(id);
        const titNorm = normalizarTexto(titulo);
        const sinNorm = normalizarTexto(sintesis);
        const tagNorm = normalizarTexto(tags);

        let puntaje = 0;
        if (idNorm === qNorm || idNorm.includes(qNorm)) puntaje += 25;
        tokens.forEach(tok => {
          if (idNorm.includes(tok)) puntaje += 12;
          if (titNorm.includes(tok)) puntaje += 8;
          if (tagNorm.includes(tok)) puntaje += 6;
          if (sinNorm.includes(tok)) puntaje += 3;
        });

        if (puntaje > 0) {
          resultados.push({ puntaje, item: expandirRegistro(f, tupla) });
        }
      });
    });

    resultados.sort((a, b) => b.puntaje - a.puntaje);
    return resultados.slice(0, limite).map(r => r.item);
  }

  /**
   * Busca un artículo puntual por número y fuente opcional ('lopnna' | 'loe').
   */
  function obtenerPorArticulo(numero, fuente = null) {
    const limpio = String(numero || '').trim().toLowerCase();
    if (!limpio) return null;
    const fuentes = fuente && REGISTROS[fuente] ? [fuente] : ['lopnna', 'loe'];

    for (const f of fuentes) {
      const encontrado = REGISTROS[f].find(t => {
        const id = t[0].toLowerCase();
        return id === `art. ${limpio}` || id.includes(limpio);
      });
      if (encontrado) return expandirRegistro(f, encontrado);
    }
    return null;
  }

  function listarPorFuente(fuente) {
    if (!REGISTROS[fuente]) return [];
    return REGISTROS[fuente].map(t => expandirRegistro(fuente, t));
  }

  function resumenEstadisticas() {
    const totalRegistros =
      REGISTROS.lopnna.length + REGISTROS.loe.length + REGISTROS.redaccion.length;
    const pesoEstimadoKB = Math.round(JSON.stringify(REGISTROS).length / 1024);
    return {
      totalRegistros,
      lopnnaCount: REGISTROS.lopnna.length,
      loeCount: REGISTROS.loe.length,
      redaccionCount: REGISTROS.redaccion.length,
      totalOriginalMB: METADATOS.totalOriginalMB,
      pesoLocalKB: pesoEstimadoKB,
      fuentes: METADATOS.fuentes,
    };
  }

  return {
    buscar,
    obtenerPorArticulo,
    listarPorFuente,
    resumenEstadisticas,
  };
})();
