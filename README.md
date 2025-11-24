# 🤖 PARSmart Mobile

**Asistente Inteligente Conversacional** - Una aplicación web progresiva (PWA) para dispositivos móviles que conecta con flujos de trabajo de n8n mediante webhooks.

![Next.js](https://img.shields.io/badge/Next.js-16.0.4-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19.2.0-61dafb?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square&logo=typescript)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.x-38bdf8?style=flat-square&logo=tailwindcss)

---

## ✨ Características

- 💬 **Chat Conversacional** - Interfaz de chat moderna y fluida
- 🎤 **Reconocimiento de Voz** - Entrada de voz nativa del navegador (Web Speech API)
- 📎 **Adjuntar Archivos** - Soporte para imágenes, PDFs y otros documentos
- 🔗 **Múltiples Webhooks** - Gestiona varios bots/agentes simultáneamente
- 🎨 **Diseño Premium** - UI/UX con glassmorphism y paleta oro/negro
- 📱 **PWA Ready** - Instalable como app nativa en móviles
- 🔄 **Sesiones Persistentes** - Mantiene el contexto de conversación
- 📝 **Markdown Support** - Renderizado de respuestas con formato

---

## 🚀 Inicio Rápido

### Prerrequisitos

- Node.js 20.x o superior
- npm o yarn
- Cuenta de n8n con webhook configurado

### Instalación

```bash
# Clonar el repositorio
git clone https://github.com/TU_USUARIO/parsmart-movil.git
cd parsmart-movil

# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev
```

La aplicación estará disponible en [http://localhost:3000](http://localhost:3000)

---

## ⚙️ Configuración

### 1. Configurar Webhook de n8n

1. Abre la aplicación en tu navegador
2. Haz clic en el ícono de **Configuración** (⚙️)
3. Agrega un nuevo webhook:
   - **Nombre del Bot**: Nombre descriptivo (ej: "Asistente Legal")
   - **URL del Webhook**: Tu URL de n8n (ej: `https://n8n.tudominio.com/webhook/parsmart`)
4. Selecciona el webhook activo
5. Guarda los cambios

### 2. Session ID

El `sessionId` se genera automáticamente para mantener el contexto de la conversación. Puedes editarlo manualmente si necesitas:
- Reiniciar la conversación
- Compartir sesión entre dispositivos
- Debugging

---

## 📦 Estructura del Proyecto

```
parsmart/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── proxy/
│   │   │       └── route.ts      # Proxy para n8n
│   │   ├── globals.css           # Estilos globales
│   │   ├── layout.tsx            # Layout principal
│   │   └── page.tsx              # Componente principal del chat
│   └── lib/
│       └── utils.ts              # Utilidades (cn helper)
├── public/                       # Assets estáticos
├── next.config.ts                # Configuración de Next.js
├── tailwind.config.ts            # Configuración de Tailwind
└── package.json
```

---

## 🎨 Paleta de Colores

| Color | Hex | Uso |
|-------|-----|-----|
| **Background** | `#050505` | Fondo principal |
| **Gold 300** | `#F3D878` | Acentos claros |
| **Gold 400** | `#E5C558` | Texto destacado |
| **Gold 500** | `#D4AF37` | Botones principales |
| **Gold 600** | `#AA8C2C` | Mensajes del usuario |
| **White/10** | `rgba(255,255,255,0.1)` | Glassmorphism |

---

## 🔌 API de n8n

### Formato de Solicitud

```json
{
  "chatInput": "Mensaje del usuario",
  "sessionId": "session_abc123",
  "attachments": [
    {
      "name": "documento.pdf",
      "mime": "application/pdf",
      "dataBase64": "base64_string...",
      "type": "application/pdf"
    }
  ]
}
```

### Formato de Respuesta Esperado

**Nuevo Schema (Recomendado):**
```json
{
  "status": "success",
  "agent": "PARSmart",
  "message": "Respuesta del asistente en **Markdown**",
  "timestamp": "2024-11-24T14:00:00Z",
  "data": {
    "expediente": "EXP-2024-001"
  }
}
```

**Legacy Schema (Compatible):**
```json
{
  "output": "Respuesta del asistente",
  "text": "Texto alternativo"
}
```

---

## 🚢 Despliegue

### Vercel (Recomendado)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/TU_USUARIO/parsmart-movil)

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
vercel
```

### Variables de Entorno

No se requieren variables de entorno. La configuración se maneja desde la UI.

---

## 🛠️ Tecnologías

- **Framework**: [Next.js 16](https://nextjs.org/) con App Router
- **UI**: [React 19](https://react.dev/) + [TailwindCSS 4](https://tailwindcss.com/)
- **Iconos**: [Lucide React](https://lucide.dev/)
- **Markdown**: [react-markdown](https://github.com/remarkjs/react-markdown)
- **TypeScript**: Tipado estático completo
- **PWA**: Soporte para instalación nativa

---

## 📱 PWA - Instalación en Móvil

### Android (Chrome)
1. Abre la app en Chrome
2. Toca el menú (⋮)
3. Selecciona "Agregar a pantalla de inicio"

### iOS (Safari)
1. Abre la app en Safari
2. Toca el botón de compartir
3. Selecciona "Agregar a pantalla de inicio"

---

## 🐛 Solución de Problemas

### El indicador de Next.js (N) aparece en desarrollo
Ya está configurado para ocultarse. Si persiste:
- Limpia el caché del navegador (Ctrl + Shift + R)
- Verifica `next.config.ts` → `devIndicators.position`

### Error de CORS con n8n
Asegúrate de que tu webhook de n8n:
- Acepte solicitudes POST
- Tenga CORS habilitado (o usa el proxy `/api/proxy`)

### La voz no funciona
- Verifica que estés usando HTTPS (o localhost)
- Permite permisos de micrófono en el navegador
- Funciona solo en Chrome/Edge (Web Speech API)

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

---

## 👨‍💻 Autor

Desarrollado con ❤️ para automatización inteligente con n8n

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas! Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add: Amazing Feature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

---

## 📞 Soporte

¿Tienes preguntas o problemas? Abre un [issue](https://github.com/TU_USUARIO/parsmart-movil/issues)

---

**⭐ Si este proyecto te fue útil, considera darle una estrella en GitHub!**
