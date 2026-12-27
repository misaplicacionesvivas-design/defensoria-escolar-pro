// ============================================================
// DEFENSORÍA ESCOLAR PRO - Generador de Actas
// Basado en la Guía Técnica para la Redacción de Actas Escolares
// y en los Modelos de Actas de la Defensoría Escolar (Venezuela)
// ============================================================

const GeneradorActas = (() => {

  /* ---------------------------------------------------------
     UTILIDADES INTERNAS
     --------------------------------------------------------- */
  function cfg() { return DB.Config.obtener(); }

  function escudoHTML(src, alt, cssClass) {
    if (src) {
      return `<div class="doc-logotipo-cuadro"><img src="${src}" alt="${alt}" class="${cssClass}" onerror="this.parentElement.innerHTML='<span>LOGOTIPO</span>'" /></div>`;
    }
    return `<div class="doc-logotipo-cuadro"><span>LOGOTIPO</span></div>`;
  }

  function membreteHTML() {
    const c = cfg();
    const escudoInst = escudoHTML(c.escudo, 'Logotipo Institucional', 'escudo-left');

    return `
<div class="doc-membrete">
  ${escudoInst}
  <div class="info-centro">
    <div class="republica">República Bolivariana de Venezuela<br>Ministerio del Poder Popular para la Educación</div>
    <div class="institucion">${c.nombre || '[INSTITUCIÓN]'}</div>
    <div class="datos-inst">
      ${c.estado ? c.estado + (c.municipio ? ', Municipio ' + c.municipio : '') : '[ESTADO-MUNICIPIO]'}<br>
      Código DEA: (${c.codigoDEA || '___________'}) &nbsp;|&nbsp; RIF: (${c.rif || '___________'})
    </div>
  </div>
</div>`;
  }

  function siguienteNumero() {
    const actas = DB.Actas.listar();
    const n = actas.length + 1;
    const año = new Date().getFullYear();
    return `${String(n).padStart(3,'0')}-${año}`;
  }

  function numeroActa() {
    return `N° ${siguienteNumero()}`;
  }

  function fechaLarga() {
    return DB.formatearFecha(Date.now());
  }

  function ciudadFecha() {
    const c = cfg();
    const ciudad = c.municipio || c.estado || 'la localidad';
    return `${ciudad.charAt(0).toUpperCase() + ciudad.slice(1)}, ${fechaLarga()}`;
  }

  function firmasHTML(incluirDirector = true) {
    const c = cfg();
    const firmaDefensor = `
<div class="doc-firma">
  <strong>DEFENSOR(A) ESCOLAR</strong><br>
  ${c.defensorNombre || '_________________________'}<br>
  <span style="font-size:0.75rem">C.I.: ${c.defensorCedula || '___________'}</span>
</div>`;

    const firmaRepresentante = `
<div class="doc-firma">
  <strong>REPRESENTANTE / PADRE O MADRE</strong><br>
  _________________________<br>
  <span style="font-size:0.75rem">C.I.: ___________</span>
</div>`;

    const firmaDirector = `
<div class="doc-firma">
  <strong>DIRECTOR(A)</strong><br>
  _________________________<br>
  <span style="font-size:0.75rem">C.I.: ___________</span>
</div>`;

    const firmaTestigo = `
<div class="doc-firma">
  <strong>TESTIGO / DOCENTE</strong><br>
  _________________________<br>
  <span style="font-size:0.75rem">C.I.: ___________</span>
</div>`;

    if (incluirDirector) {
      return `<div class="doc-firmas" style="grid-template-columns:1fr 1fr 1fr;">${firmaDefensor}${firmaDirector}${firmaRepresentante}</div>`;
    }
    return `<div class="doc-firmas">${firmaDefensor}${firmaRepresentante}</div>`;
  }

  /* =========================================================
     TIPOS DE ACTAS
     ========================================================= */

  /* ---------------------------------------------------------
     1. ACTA DE COMPROMISO Y ORIENTACIÓN PARA REPRESENTANTES
        (Basada en el modelo: "MODELO ACTA DE COMPROMISO Y ORIENTACION PARA PADRES Y REPRESENTANTES")
     --------------------------------------------------------- */
  function actaCompromisoRepresentante(datos) {
    const c = cfg();
    const num = numeroActa();
    const menor14 = parseInt(datos.edad || '0', 10) < 14;

    const articulosLopnna = menor14
      ? `<span class="articulo-ref-doc">Arts. 32, 86 y 126 LOPNNA</span> <span class="articulo-ref-doc">Art. 50 LOPNNA (obligación de representantes)</span>`
      : `<span class="articulo-ref-doc">Arts. 32, 86, 126 y 628 LOPNNA</span> <span class="articulo-ref-doc">Arts. 531 y ss. LOPNNA (Sistema Penal Adolescente)</span>`;

    return `
${membreteHTML()}

<div class="doc-titulo-acta">ACTA DE COMPROMISO Y ORIENTACIÓN<br>PARA PADRES, MADRES Y REPRESENTANTES</div>
<div class="doc-numero">${num} &nbsp;|&nbsp; ${ciudadFecha()}</div>

<div class="doc-cuerpo">
<p>En la sede de la institución <strong>${c.nombre || '[INSTITUCIÓN]'}</strong>, ubicada en el Estado ${c.estado || '[ESTADO]'}, Municipio ${c.municipio || '[MUNICIPIO]'}, siendo las <strong>_____:_____</strong> horas del día indicado en el encabezado, se constituyó la Defensoría Escolar, en la persona del(la) Profesor(a) <strong>${c.defensorNombre || '[DEFENSOR(A)]'}</strong>, C.I. N° ${c.defensorCedula || '___________'}, con el objeto de hacer comparecer al (a la) ciudadano(a) <strong>${datos.nombreRepresentante || '_________________________'}</strong>, C.I. N° <strong>${datos.cedulaRepresentante || '___________'}</strong>, en su carácter de padre / madre / representante legal del (de la) estudiante <strong>${datos.nombreEstudiante || '_________________________'}</strong>, C.I. / Edad: ${datos.cedulaEstudiante || datos.edad || '___________'}, cursante del <strong>${datos.gradoSeccion || '_____'}</strong>, a fin de tratar el siguiente asunto:</p>

<p><strong>MOTIVO:</strong> ${datos.motivo || '_________________________________________________________________________'}</p>

<p><strong>DESCRIPCIÓN DE LOS HECHOS:</strong> ${datos.descripcion || '___________________________________________________________________________ ____________________________________________________________________________ ____________________________________________________________________________'}</p>

<p>Una vez expuesta la situación, se procedió a orientar al representante sobre sus deberes y derechos contemplados en la Ley Orgánica para la Protección de Niños, Niñas y Adolescentes (LOPNNA) y la Constitución de la República Bolivariana de Venezuela (CRBV). Se destacaron especialmente los siguientes instrumentos jurídicos: ${articulosLopnna}.</p>

${menor14
  ? `<p style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:12px;"><strong>⚠️ NOTA LEGAL (Menor de 14 años):</strong> En virtud de que el(la) estudiante tiene <strong>menos de 14 años</strong>, de conformidad con el artículo 532 de la LOPNNA, no es sujeto de responsabilidad penal adolescente. La presente situación queda en conocimiento del Consejo de Protección de Niños, Niñas y Adolescentes (CPNNA) para las medidas de protección que correspondan, según el Art. 126 de la LOPNNA.</p>`
  : `<p style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:12px;"><strong>⚠️ NOTA LEGAL (14 años o más):</strong> En virtud de que el(la) estudiante tiene <strong>14 años o más</strong>, podría estar sujeto(a) al Sistema Penal de Responsabilidad del Adolescente, según los artículos 531 y siguientes de la LOPNNA. Se informa al representante que, según la gravedad del hecho, el caso podrá ser remitido tanto al CPNNA como a la Fiscalía competente del Ministerio Público.</p>`
}

<p><strong>ACUERDOS ESTABLECIDOS:</strong></p>
<ol style="margin-left:20px;">
  <li style="margin-bottom:8px;">_______________________________________________</li>
  <li style="margin-bottom:8px;">_______________________________________________</li>
  <li style="margin-bottom:8px;">_______________________________________________</li>
</ol>

<p>En señal de conformidad, comprensión y aceptación de los acuerdos establecidos, firman los comparecientes a continuación:</p>
</div>

${firmasHTML(true)}

<div style="margin-top:24px;font-size:0.75rem;color:#666;text-align:center;border-top:1px solid #eee;padding-top:12px;">
  Defensoría Escolar | ${c.nombre || '[INSTITUCIÓN]'} | Código DEA: ${c.codigoDEA || '___'} | Documento generado con Defensoría Escolar Pro®
</div>`;
  }

  /* ---------------------------------------------------------
     2. ACTA DE REMISIÓN AL CPNNA
        (Menores de 14 años ─ exclusivamente al CPNNA)
     --------------------------------------------------------- */
  function actaRemisionCPNNA(datos) {
    const c = cfg();
    const num = numeroActa();
    const edad = parseInt(datos.edad || '0', 10);

    return `
${membreteHTML()}

<div class="doc-titulo-acta">OFICIO DE REMISIÓN<br>AL CONSEJO DE PROTECCIÓN DE NIÑOS, NIÑAS Y ADOLESCENTES<br>(C.P.N.N.A.)</div>
<div class="doc-numero">${num} &nbsp;|&nbsp; ${ciudadFecha()}</div>

<div class="doc-cuerpo">
<p><strong>Consejo de Protección de Niños, Niñas y Adolescentes</strong><br>
Municipio ${c.municipio || '______________'}, Estado ${c.estado || '______________'}<br>
Presente.-</p>

<p>Me dirijo a usted en la oportunidad de saludarle y al mismo tiempo remitir ante ese honorable organismo el caso del (de la) niño(a) / adolescente <strong>${datos.nombreEstudiante || '_________________________'}</strong>, de <strong>${datos.edad || '__'} años de edad</strong>, C.I. N° <strong>${datos.cedulaEstudiante || '_________'}</strong>, cursante del <strong>${datos.gradoSeccion || '_________'}</strong> de la Unidad Educativa <strong>${c.nombre || '[INSTITUCIÓN]'}</strong>.</p>

<p><strong>FUNDAMENTO LEGAL:</strong> La presente remisión se efectúa en estricto cumplimiento de lo dispuesto en los artículos <strong>86, 126 y 532</strong> de la Ley Orgánica para la Protección de Niños, Niñas y Adolescentes (LOPNNA), en concordancia con el artículo <strong>78</strong> de la Constitución de la República Bolivariana de Venezuela (CRBV). ${edad < 14 ? `<strong>En razón de que el(la) estudiante tiene menos de 14 años de edad, NO es sujeto de responsabilidad penal adolescente</strong>, por lo que el asunto es de competencia exclusiva de ese Consejo de Protección (Art. 532 LOPNNA).` : ''}</p>

<p><strong>DESCRIPCIÓN DE LOS HECHOS QUE MOTIVAN LA REMISIÓN:</strong></p>
<p style="background:#f8fafc;border-left:4px solid var(--color-secundario, #2563a8);padding:12px;border-radius:0 8px 8px 0;">
  ${datos.descripcion || '___________________________________________________________________________ ____________________________________________________________________________ ____________________________________________________________________________'}
</p>

<p><strong>DATOS DEL REPRESENTANTE LEGAL:</strong><br>
Nombre: <strong>${datos.nombreRepresentante || '_________________________'}</strong><br>
C.I.: <strong>${datos.cedulaRepresentante || '_________'}</strong><br>
Teléfono: <strong>${datos.telefonoRepresentante || '_________'}</strong></p>

<p><strong>MEDIDAS ADOPTADAS POR LA DEFENSORÍA ESCOLAR PREVIAMENTE:</strong></p>
<ol style="margin-left:20px;">
  <li style="margin-bottom:6px;">_______________________________________________</li>
  <li style="margin-bottom:6px;">_______________________________________________</li>
</ol>

<p>En virtud de lo anterior, solicito respetuosamente a ese Consejo de Protección adoptar las medidas de protección contempladas en el artículo <strong>126 de la LOPNNA</strong> que estime pertinentes para la protección integral del (de la) niño(a) / adolescente antes mencionado(a).</p>

<p>Sin otro particular al cual hacer referencia, quedo de usted,</p>

<p><em>Atentamente,</em></p>
</div>

<div class="doc-firmas">
  <div class="doc-firma">
    <strong>DEFENSOR(A) ESCOLAR</strong><br>
    ${c.defensorNombre || '_________________________'}<br>
    <span style="font-size:0.75rem">C.I.: ${c.defensorCedula || '___________'}</span><br>
    <span style="font-size:0.75rem">Institución: ${c.nombre || '___'}</span>
  </div>
  <div class="doc-firma">
    <strong>RECIBIDO POR (C.P.N.N.A.)</strong><br>
    _________________________<br>
    <span style="font-size:0.75rem">C.I.: ___________</span><br>
    <span style="font-size:0.75rem">Fecha y hora: ___________</span>
  </div>
</div>

<div style="margin-top:24px;font-size:0.75rem;color:#666;text-align:center;border-top:1px solid #eee;padding-top:12px;">
  Defensoría Escolar | ${c.nombre || '[INSTITUCIÓN]'} | Código DEA: ${c.codigoDEA || '___'} | Documento generado con Defensoría Escolar Pro®
</div>`;
  }

  /* ---------------------------------------------------------
     3. ACTA DE REMISIÓN AL SISTEMA PENAL DE RESPONSABILIDAD
        DEL ADOLESCENTE (14 años o más → CPNNA + Fiscalía)
     --------------------------------------------------------- */
  function actaRemisionSistemaPenal(datos) {
    const c = cfg();
    const num = numeroActa();

    return `
${membreteHTML()}

<div class="doc-titulo-acta">OFICIO DE REMISIÓN AL SISTEMA PENAL<br>DE RESPONSABILIDAD DEL ADOLESCENTE<br>(C.P.N.N.A. Y FISCALÍA DEL MINISTERIO PÚBLICO)</div>
<div class="doc-numero">${num} &nbsp;|&nbsp; ${ciudadFecha()}</div>

<div class="doc-cuerpo">
<p style="background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:12px;margin-bottom:16px;">
  <strong>⚠️ IMPORTANTE – Adolescente de 14 años o más:</strong> Esta remisión se realiza de conformidad con los artículos <strong>531, 533 y 534 de la LOPNNA</strong>, dado que el(la) adolescente tiene <strong>14 años o más</strong> y se encuentra dentro del ámbito de aplicación del Sistema Penal de Responsabilidad del Adolescente. Se remite simultáneamente al CPNNA y a la Fiscalía del Ministerio Público.
</p>

<p><strong>Ciudadano(a) Fiscal del Ministerio Público<br>
Consejo de Protección de Niños, Niñas y Adolescentes</strong><br>
Municipio ${c.municipio || '______________'}, Estado ${c.estado || '______________'}<br>
Presente.-</p>

<p>En mi carácter de Defensor(a) Escolar de la institución <strong>${c.nombre || '[INSTITUCIÓN]'}</strong>, me dirijo a ustedes a fin de poner en conocimiento el siguiente caso:</p>

<p><strong>DATOS DEL ADOLESCENTE INVOLUCRADO:</strong><br>
Nombre y Apellidos: <strong>${datos.nombreEstudiante || '_________________________'}</strong><br>
Edad: <strong>${datos.edad || '__'} años</strong> &nbsp;|&nbsp; C.I.: <strong>${datos.cedulaEstudiante || '_________'}</strong><br>
Grado / Sección: <strong>${datos.gradoSeccion || '_________'}</strong><br>
Institución: <strong>${c.nombre || '_________________________'}</strong></p>

<p><strong>DATOS DEL REPRESENTANTE LEGAL:</strong><br>
Nombre: <strong>${datos.nombreRepresentante || '_________________________'}</strong> &nbsp;|&nbsp; C.I.: <strong>${datos.cedulaRepresentante || '_________'}</strong><br>
Teléfono: <strong>${datos.telefonoRepresentante || '_________'}</strong></p>

<p><strong>DESCRIPCIÓN DETALLADA DE LOS HECHOS:</strong></p>
<p style="background:#f8fafc;border-left:4px solid #dc2626;padding:12px;border-radius:0 8px 8px 0;">
  ${datos.descripcion || '___________________________________________________________________________ ____________________________________________________________________________'}
</p>

<p><strong>BASE LEGAL APLICABLE:</strong></p>
<ul style="margin-left:20px;">
  <li style="margin-bottom:6px;"><strong>Art. 531 LOPNNA:</strong> Sistema Penal de Responsabilidad del Adolescente, aplicable a personas entre 14 y 18 años.</li>
  <li style="margin-bottom:6px;"><strong>Art. 533 LOPNNA:</strong> Los adolescentes que incurran en hechos punibles responden conforme a esta Ley.</li>
  <li style="margin-bottom:6px;"><strong>Art. 86 LOPNNA:</strong> Derecho a la educación y formación integral.</li>
  <li style="margin-bottom:6px;"><strong>Art. 126 LOPNNA:</strong> Obligaciones de los padres, madres y responsables.</li>
  <li style="margin-bottom:6px;"><strong>Art. 78 CRBV:</strong> Protección integral de los niños, niñas y adolescentes.</li>
  <li style="margin-bottom:6px;"><strong>Posible calificación del hecho:</strong> ${datos.motivo || '__________________'} (a ser determinado por el órgano competente).</li>
</ul>

<p><strong>ACTUACIONES PREVIAS DE LA DEFENSORÍA ESCOLAR:</strong></p>
<ol style="margin-left:20px;">
  <li style="margin-bottom:6px;">_______________________________________________</li>
  <li style="margin-bottom:6px;">_______________________________________________</li>
  <li style="margin-bottom:6px;">_______________________________________________</li>
</ol>

<p>Por las razones expuestas, solicito respetuosamente a ese Despacho iniciar las diligencias pertinentes conforme al procedimiento especial de responsabilidad penal del adolescente establecido en la LOPNNA.</p>

<p><em>Atentamente,</em></p>
</div>

<div class="doc-firmas" style="grid-template-columns:1fr 1fr 1fr;">
  <div class="doc-firma">
    <strong>DEFENSOR(A) ESCOLAR</strong><br>
    ${c.defensorNombre || '_________________________'}<br>
    <span style="font-size:0.75rem">C.I.: ${c.defensorCedula || '___________'}</span>
  </div>
  <div class="doc-firma">
    <strong>RECIBIDO POR CPNNA</strong><br>
    _________________________<br>
    <span style="font-size:0.75rem">Fecha: ___________</span>
  </div>
  <div class="doc-firma">
    <strong>RECIBIDO POR FISCALÍA</strong><br>
    _________________________<br>
    <span style="font-size:0.75rem">Fecha: ___________</span>
  </div>
</div>

<div style="margin-top:24px;font-size:0.75rem;color:#666;text-align:center;border-top:1px solid #eee;padding-top:12px;">
  Defensoría Escolar | ${c.nombre || '[INSTITUCIÓN]'} | Código DEA: ${c.codigoDEA || '___'} | Documento generado con Defensoría Escolar Pro®
</div>`;
  }

  /* ---------------------------------------------------------
     4. ACTA DE APERTURA DE EXPEDIENTE
     --------------------------------------------------------- */
  function actaAperturaExpediente(datos) {
    const c = cfg();
    const num = numeroActa();
    const edad = parseInt(datos.edad || '0', 10);

    return `
${membreteHTML()}

<div class="doc-titulo-acta">ACTA DE APERTURA DE EXPEDIENTE<br>DE LA DEFENSORÍA ESCOLAR</div>
<div class="doc-numero">${num} &nbsp;|&nbsp; ${ciudadFecha()}</div>

<div class="doc-cuerpo">
<p>En la sede de la institución <strong>${c.nombre || '[INSTITUCIÓN]'}</strong>, Estado ${c.estado || '___'}, Municipio ${c.municipio || '___'}, se constituyó la Defensoría Escolar a cargo del(la) Profesor(a) <strong>${c.defensorNombre || '[DEFENSOR(A)]'}</strong>, C.I. ${c.defensorCedula || '___'}, procediendo a abrir el presente Expediente N° <strong>${num}</strong>, por los motivos que se describen a continuación:</p>

<p><strong>I. DATOS DEL ESTUDIANTE:</strong><br>
Nombre Completo: <strong>${datos.nombreEstudiante || '___________________________'}</strong><br>
Edad: <strong>${datos.edad || '___'}</strong> años &nbsp;|&nbsp; C.I. / Partida de Nacimiento: <strong>${datos.cedulaEstudiante || '___________'}</strong><br>
Grado y Sección: <strong>${datos.gradoSeccion || '__________'}</strong></p>

<p><strong>II. DATOS DEL REPRESENTANTE LEGAL:</strong><br>
Nombre: <strong>${datos.nombreRepresentante || '___________________________'}</strong><br>
C.I.: <strong>${datos.cedulaRepresentante || '___________'}</strong> &nbsp;|&nbsp; Teléfono: <strong>${datos.telefonoRepresentante || '__________'}</strong></p>

<p><strong>III. MOTIVO DE APERTURA:</strong><br>
${datos.motivo || '___________________________________________________________________________'}</p>

<p><strong>IV. DESCRIPCIÓN RESUMIDA DE LA SITUACIÓN:</strong><br>
${datos.descripcion || '___________________________________________________________________________ ____________________________________________________________________________'}</p>

<p><strong>V. CLASIFICACIÓN LEGAL (LOPNNA):</strong><br>
${edad > 0 ? (edad < 14
  ? `El(La) estudiante tiene <strong>${edad} años</strong>, por lo que, de conformidad con el Art. 532 LOPNNA, <strong>NO es sujeto de responsabilidad penal adolescente</strong>. Las actuaciones corresponden al CPNNA.`
  : `El(La) estudiante tiene <strong>${edad} años</strong>, por lo que se encuentra dentro del rango de aplicación del <strong>Sistema Penal de Responsabilidad del Adolescente</strong> (Arts. 531 y ss. LOPNNA). Se podrá remitir a CPNNA y/o Fiscalía.`)
  : 'Clasificación por determinar según edad del estudiante.'
}</p>

<p><strong>VI. ESTADO INICIAL DEL EXPEDIENTE:</strong> <span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:10px;font-weight:700;">ABIERTO</span></p>

<p>Para constancia de lo actuado se levanta la presente acta, en la fecha y lugar indicados en el encabezado.</p>
</div>

${firmasHTML(true)}

<div style="margin-top:24px;font-size:0.75rem;color:#666;text-align:center;border-top:1px solid #eee;padding-top:12px;">
  Defensoría Escolar | ${c.nombre || '[INSTITUCIÓN]'} | Código DEA: ${c.codigoDEA || '___'} | Documento generado con Defensoría Escolar Pro®
</div>`;
  }

  /* ---------------------------------------------------------
     5. ACTA DE ENTREVISTA / SEGUIMIENTO
     --------------------------------------------------------- */
  function actaEntrevista(datos) {
    const c = cfg();
    const num = numeroActa();

    return `
${membreteHTML()}

<div class="doc-titulo-acta">ACTA DE ENTREVISTA Y SEGUIMIENTO<br>DEFENSORÍA ESCOLAR</div>
<div class="doc-numero">${num} &nbsp;|&nbsp; ${ciudadFecha()}</div>

<div class="doc-cuerpo">
<p>En la sede de <strong>${c.nombre || '[INSTITUCIÓN]'}</strong>, siendo las <strong>_____:_____</strong> horas, se llevó a cabo entrevista de seguimiento relacionada con el caso del(la) estudiante <strong>${datos.nombreEstudiante || '_________________________'}</strong>, <strong>${datos.gradoSeccion || '___'}</strong>, conducida por la Defensoría Escolar en la persona del(la) Prof. <strong>${c.defensorNombre || '______________'}</strong>.</p>

<p><strong>PERSONAS COMPARECIENTES:</strong></p>
<ul style="margin-left:20px;">
  <li style="margin-bottom:4px;">Representante: <strong>${datos.nombreRepresentante || '_________________________'}</strong>, C.I. ${datos.cedulaRepresentante || '___'}</li>
  <li style="margin-bottom:4px;">Docente de Aula: _________________________</li>
  <li style="margin-bottom:4px;">Otros: _________________________</li>
</ul>

<p><strong>OBJETO DE LA ENTREVISTA:</strong><br>
${datos.motivo || '___________________________________________________________________________'}</p>

<p><strong>DESARROLLO DE LA ENTREVISTA:</strong><br>
${datos.descripcion || '___________________________________________________________________________ ____________________________________________________________________________ ____________________________________________________________________________'}</p>

<p><strong>ACUERDOS Y COMPROMISOS ALCANZADOS:</strong></p>
<ol style="margin-left:20px;">
  <li style="margin-bottom:8px;">_______________________________________________</li>
  <li style="margin-bottom:8px;">_______________________________________________</li>
  <li style="margin-bottom:8px;">_______________________________________________</li>
</ol>

<p><strong>PRÓXIMA CITA DE SEGUIMIENTO:</strong> _________________________</p>

<p><strong>ESTADO DEL CASO TRAS ESTA ENTREVISTA:</strong><br>
☐ Abierto &nbsp;&nbsp;&nbsp; ☐ En Seguimiento &nbsp;&nbsp;&nbsp; ☐ Remitido &nbsp;&nbsp;&nbsp; ☐ Cerrado</p>

<p>Se suscribe la presente acta a los fines legales y administrativos pertinentes.</p>
</div>

${firmasHTML(false)}

<div style="margin-top:24px;font-size:0.75rem;color:#666;text-align:center;border-top:1px solid #eee;padding-top:12px;">
  Defensoría Escolar | ${c.nombre || '[INSTITUCIÓN]'} | Código DEA: ${c.codigoDEA || '___'} | Documento generado con Defensoría Escolar Pro®
</div>`;
  }

  /* ---------------------------------------------------------
     6. ACTA DE CIERRE DE CASO
     --------------------------------------------------------- */
  function actaCierre(datos) {
    const c = cfg();
    const num = numeroActa();

    return `
${membreteHTML()}

<div class="doc-titulo-acta">ACTA DE CIERRE DE CASO<br>DEFENSORÍA ESCOLAR</div>
<div class="doc-numero">${num} &nbsp;|&nbsp; ${ciudadFecha()}</div>

<div class="doc-cuerpo">
<p>En la sede de <strong>${c.nombre || '[INSTITUCIÓN]'}</strong>, Estado ${c.estado || '___'}, Municipio ${c.municipio || '___'}, siendo las ______:______ horas, el(la) suscrito(a) Defensor(a) Escolar Prof. <strong>${c.defensorNombre || '______________'}</strong>, C.I. ${c.defensorCedula || '___'}, procede a realizar el cierre del expediente correspondiente al(la) estudiante <strong>${datos.nombreEstudiante || '_________________________'}</strong>, <strong>${datos.gradoSeccion || '___'}</strong>.</p>

<p><strong>RESUMEN DE LAS ACTUACIONES REALIZADAS:</strong><br>
${datos.descripcion || '___________________________________________________________________________ ____________________________________________________________________________'}</p>

<p><strong>MOTIVO DEL CIERRE:</strong><br>
☐ Situación resuelta satisfactoriamente<br>
☐ Remisión completada a instancia competente<br>
☐ Acuerdos cumplidos en su totalidad<br>
☐ Otro: _________________________</p>

<p><strong>RECOMENDACIONES FINALES:</strong><br>
_______________________________________________<br>
_______________________________________________</p>

<p>Con la firma de la presente acta, se da por <strong>CERRADO</strong> el expediente N° ________, quedando en el archivo de la Defensoría Escolar.</p>
</div>

${firmasHTML(true)}

<div style="margin-top:24px;font-size:0.75rem;color:#666;text-align:center;border-top:1px solid #eee;padding-top:12px;">
  Defensoría Escolar | ${c.nombre || '[INSTITUCIÓN]'} | Código DEA: ${c.codigoDEA || '___'} | Documento generado con Defensoría Escolar Pro®
</div>`;
  }

  /* =========================================================
     API PÚBLICA
     ========================================================= */
  const TIPOS = [
    {
      id: 'compromiso',
      titulo: 'Acta de Compromiso y Orientación',
      descripcion: 'Para representantes. Registra acuerdos y orientación legal.',
      icono: '🤝',
      funcion: actaCompromisoRepresentante,
    },
    {
      id: 'remision-cpnna',
      titulo: 'Remisión al CPNNA',
      descripcion: 'Oficio de remisión al Consejo de Protección (preferentemente menores de 14 años).',
      icono: '🛡️',
      funcion: actaRemisionCPNNA,
    },
    {
      id: 'remision-penal',
      titulo: 'Remisión al Sistema Penal Adolescente',
      descripcion: 'Oficio para adolescentes de 14 años o más (CPNNA + Fiscalía).',
      icono: '⚖️',
      funcion: actaRemisionSistemaPenal,
    },
    {
      id: 'apertura',
      titulo: 'Acta de Apertura de Expediente',
      descripcion: 'Apertura formal del caso con datos completos del estudiante.',
      icono: '📂',
      funcion: actaAperturaExpediente,
    },
    {
      id: 'entrevista',
      titulo: 'Acta de Entrevista / Seguimiento',
      descripcion: 'Registro de entrevistas, acuerdos y seguimiento del caso.',
      icono: '📋',
      funcion: actaEntrevista,
    },
    {
      id: 'cierre',
      titulo: 'Acta de Cierre de Caso',
      descripcion: 'Cierre formal del expediente con resumen de actuaciones.',
      icono: '✅',
      funcion: actaCierre,
    },
  ];

  function generar(tipoId, datos) {
    const tipo = TIPOS.find(t => t.id === tipoId);
    if (!tipo) return '<p>Tipo de acta no reconocido.</p>';
    return tipo.funcion(datos);
  }

  function generarConMeta(tipoId, datos) {
    const numero = siguienteNumero();
    return {
      numero,
      html: generar(tipoId, datos),
    };
  }

  return { TIPOS, generar, generarConMeta, siguienteNumero };
})();
