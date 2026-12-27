# Defensoría Escolar Pro 📚⚖️

**Aplicación PWA 100% Offline para Docentes Defensores Educativos de Venezuela**

---

## 📱 Cómo Instalar en Android

### Opción 1 – Desde Chrome (Recomendada)
1. Copia la carpeta `app/` a tu teléfono (vía USB, WhatsApp o Google Drive).
2. Abre el archivo `index.html` con **Chrome** en tu teléfono.
3. Chrome mostrará automáticamente el mensaje "Agregar a pantalla de inicio".
4. Acepta → la app se instalará como si fuera una app nativa.

### Opción 2 – Servidor Local
Si tienes un servidor web local (XAMPP, Python, Node), sirve la carpeta `app/` y accede por `http://localhost`.

---

## 🔑 Códigos de Activación

| Código | Tipo | Duración |
|--------|------|----------|
| `PRUEBA7` | Período de Prueba | 7 días |
| `DEFENSOR2026` | Licencia Anual | 365 días |
| `RENUEVA2027` | Renovación Anual | 365 días |

---

## 📁 Estructura del Proyecto

```
Defensoría Escolar Pro/
├── app/                          ← Carpeta principal de la app
│   ├── index.html                ← Punto de entrada principal
│   ├── manifest.json             ← Configuración PWA
│   ├── service-worker.js         ← Cache offline
│   ├── css/
│   │   └── styles.css            ← Estilos completos
│   └── js/
│       ├── licencias.js          ← Sistema de activación y licencias
│       ├── db.js                 ← Base de datos (localStorage)
│       ├── actas.js              ← Generador de 6 tipos de actas
│       ├── chatbot.js            ← Asistente Legal LOPNNA offline
│       └── app.js                ← Controlador principal de la UI
├── LOGO/
│   └── logo_defensoria.png       ← Logo oficial de la app
└── MODELOS DE ACTAS/             ← Documentos de referencia (PDF)
```

---

## ✨ Funcionalidades

### 🔐 Sistema de Licencias
- Pantalla elegante de activación con logo oficial
- Prueba gratuita de 7 días (`PRUEBA7`)
- Licencia anual de 365 días (`DEFENSOR2026`)
- Protección anti-retroceso del reloj
- Pantalla de vencimiento con enlace a renovación

### 🏫 Configuración Institucional
- Escudo de la institución (cargador de imagen)
- Nombre, Estado, Municipio, Código DEA, RIF
- Nombre y Cédula del Defensor(a) Escolar

### 📂 Expedientes y Seguimiento
- Registro completo de casos (estudiante + representante)
- 4 estados: Abierto, En Seguimiento, Remitido, Cerrado
- Bitácora cronológica (notas, entrevistas, acuerdos, remisiones)
- Vinculación automática con actas generadas
- Búsqueda y filtrado por estado

### 📄 Generador de Actas (6 tipos)
1. **Acta de Compromiso y Orientación** para representantes
2. **Remisión al CPNNA** (menores de 14 años)
3. **Remisión al Sistema Penal Adolescente** (14 años o más → CPNNA + Fiscalía)
4. **Acta de Apertura de Expediente**
5. **Acta de Entrevista / Seguimiento**
6. **Acta de Cierre de Caso**

**Características del generador:**
- Membrete completo con escudo, institución, estado/municipio, DEA y RIF
- Logo de la app en la esquina del membrete
- Distinción legal automática por edad (Art. 532 LOPNNA)
- Editor libre con barra de herramientas (negrita, cursiva, etc.)
- Exportación a PDF mediante `Imprimir → Guardar como PDF`

### ⚖️ Asistente Legal Offline (Chatbot)
- Base de conocimiento: LOPNNA + CRBV
- Detecta la edad del estudiante y aplica la ley correcta
- Categoriza automáticamente: bullying, violencia, drogas, inasistencia, etc.
- Cita artículos exactos de la LOPNNA y CRBV
- Botón directo para generar el acta correspondiente
- Funciona 100% sin internet

---

## ⚖️ Base Legal Incluida

| Instrumento | Artículos Clave |
|-------------|-----------------|
| LOPNNA | 32, 32-A, 33, 38, 53, 54, 57, 65, 86, 126, 158, 160, 161, 201, 202, 531, 532, 533, 534, 549 |
| CRBV | 78, 79, 102 |

---

## 🛡️ Seguridad y Privacidad
- **100% offline**: ningún dato sale del dispositivo
- **Sin servidores**: toda la información se guarda en `localStorage`
- **Sin telemetría ni rastreo**: la app no hace llamadas a internet

---

*Defensoría Escolar Pro® – Protegiendo los derechos de los niños, niñas y adolescentes de Venezuela*
