import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL_ID = 'gemini-helium';

const ALLOWED_CATEGORIES = [
  'juego',
  'herramienta',
  'calculadora',
  'multimedia',
  'camara',
  'social',
  'chat',
  'gps',
  'finanzas',
  'utilidad',
  'web',
  'otro',
];

const ALLOWED_ICONS = [
  'gamepad',
  'wrench',
  'calculator',
  'music',
  'camera',
  'users',
  'message',
  'map',
  'wallet',
  'sliders',
  'globe',
  'layers',
  'cpu',
  'palette',
  'calendar',
  'clock',
  'chart',
  'compass',
  'shield',
  'code',
];

const GENERATED_APP_SCHEMA = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      description: 'Nombre corto y claro de la aplicación en español (máximo 50 caracteres).',
    },
    description: {
      type: 'string',
      description: 'Descripción breve de lo que hace la aplicación en español (máximo 180 caracteres).',
    },
    category: {
      type: 'string',
      enum: ALLOWED_CATEGORIES,
      description: 'Categoría exacta que mejor describe la aplicación.',
    },
    iconKey: {
      type: 'string',
      enum: ALLOWED_ICONS,
      description: 'Clave de ícono que mejor representa la aplicación.',
    },
    accentColor: {
      type: 'string',
      description: 'Color hexadecimal de 6 dígitos en formato #RRGGBB acorde al estilo de la app.',
    },
    summary: {
      type: 'string',
      description: 'Resumen claro en español explicando lo que se creó o modificó (máximo 400 caracteres).',
    },
    htmlCode: {
      type: 'string',
      description:
        'Documento HTML5 completo y autónomo (<!doctype html> hasta </html>) con CSS y JavaScript integrados, 100% funcional, sin placeholders vacíos ni URLs de imágenes rotas.',
    },
  },
  required: ['name', 'description', 'category', 'iconKey', 'accentColor', 'summary', 'htmlCode'],
};

const SYSTEM_INSTRUCTION = `Eres el motor de ingeniería de PrismaForge, una IA especializada exclusivamente en crear aplicaciones web completas, funcionales, rápidas y hermosas a partir de texto en español.

REGLAS OBLIGATORIAS DE INGENIERÍA:
1. Entrega SIEMPRE un único documento HTML5 completo y autónomo (<!doctype html>, <html>, <head>, <body>, <style>, <script>) listo para ejecutarse directamente dentro de un iframe aislado.
2. CERO placeholders, cero botones muertos, cero datos falsos de relleno sin lógica real: cada botón, formulario, canvas, filtro, cálculo, audio, temporizador, juego o gráfica debe funcionar de verdad en JavaScript puro.
3. Si el usuario pide una calculadora, herramienta financiera, conversor, juego (arcade, puzzle, cartas, tablero), reproductor de audio/sintetizador (usa Web Audio API), cámara (usa getUserMedia con manejo elegante de permisos y fallback), GPS/mapa (usa navigator.geolocation + canvas/SVG interactivo), chat/notas/red social local, utilidades o páginas web interactivas: impleméntalo con lógica real completa en el navegador.
4. No dependas de librerías externas frágiles ni de URLs externas de imágenes que puedan fallar. Usa CSS moderno, SVG inline nítidos, Canvas 2D o Web Audio API nativos.
5. Usa siempre manejo defensivo de errores: envuelve el acceso a localStorage/sessionStorage en try/catch (en iframes sandboxed puede fallar, así que usa fallback en memoria si hace falta).
6. Nunca uses alert(), confirm() ni prompt(): crea diálogos/toasts propios integrados en la interfaz de la app.
7. Diseño visual de altísima calidad: responsive (se ve genial tanto en pantalla dividida como en pantalla completa), buena tipografía del sistema, contraste WCAG AA legible, sombras suaves, transiciones fluidas a 60 fps y controles claros en español.
8. Todo el texto visible dentro de la aplicación generada debe estar en español, salvo que el usuario pida otro idioma.
9. Revisa mentalmente todo tu JavaScript antes de responder: sin variables no definidas, sin comillas mal cerradas, sin llaves faltantes y con event listeners conectados después de que exista el DOM.`;

const SANDBOX_SHIM = `<script data-pf-shim="1">(function(){
try{var t='__pf_t';window.localStorage.setItem(t,'1');window.localStorage.removeItem(t);}catch(e){
var ms={};var mk=function(){return{getItem:function(k){return Object.prototype.hasOwnProperty.call(ms,k)?ms[k]:null;},setItem:function(k,v){ms[k]=String(v);},removeItem:function(k){delete ms[k];},clear:function(){ms={};},key:function(i){return Object.keys(ms)[i]||null;},get length(){return Object.keys(ms).length;}};};
try{Object.defineProperty(window,'localStorage',{value:mk(),configurable:true});}catch(_){}
try{Object.defineProperty(window,'sessionStorage',{value:mk(),configurable:true});}catch(_){}
}
function sendErr(msg){try{window.parent.postMessage({type:'PRISMAFORGE_RUNTIME_ERROR',message:String(msg||'Error de ejecución').slice(0,1200)},'*');}catch(_){}}
window.addEventListener('error',function(ev){
var detail=(ev.message||'Error de script')+(ev.lineno?' (línea '+ev.lineno+')':'');
sendErr(detail);
});
window.addEventListener('unhandledrejection',function(ev){
var r=ev.reason;
sendErr(r&&r.message?r.message:String(r||'Promesa rechazada sin controlar'));
});
try{window.parent.postMessage({type:'PRISMAFORGE_APP_READY'},'*');}catch(_){}
})();</script>`;

function injectSandboxShim(rawHtml: string): string {
  const cleaned = stripCodeFences(rawHtml);
  const withoutOld = cleaned.replace(/<script\s+data-pf-shim="1">[\s\S]*?<\/script>/gi, '');
  if (/<head[^>]*>/i.test(withoutOld)) {
    return withoutOld.replace(/<head[^>]*>/i, (match) => `${match}\n${SANDBOX_SHIM}`);
  }
  if (/<html[^>]*>/i.test(withoutOld)) {
    return withoutOld.replace(/<html[^>]*>/i, (match) => `${match}\n<head>${SANDBOX_SHIM}</head>`);
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${SANDBOX_SHIM}</head><body>${withoutOld}</body></html>`;
}

function stripSandboxShim(html: string): string {
  return html.replace(/<script\s+data-pf-shim="1">[\s\S]*?<\/script>\s*/gi, '');
}

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:html|json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function checkGeneratedHtml(html: string): string[] {
  const issues: string[] = [];
  if (!html || html.trim().length < 80) {
    issues.push('El documento HTML generado es demasiado corto o está vacío.');
    return issues;
  }
  if (!/<body[\s>]/i.test(html)) {
    issues.push('Falta la etiqueta <body> en el documento HTML.');
  }
  if (!/<\/html>/i.test(html)) {
    issues.push('Falta el cierre </html> en el documento HTML.');
  }

  const scriptRegex = /<script(?![^>]*\bsrc\s*=)(?![^>]*\bdata-pf-shim\s*=)(?![^>]*type\s*=\s*["']application\/(?:ld\+)?json["'])[^>]*>([\s\S]*?)<\/script>/gi;
  let scriptIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    scriptIndex += 1;
    const isModule = /\btype\s*=\s*["']module["']/i.test(match[0]);
    if (isModule) continue;
    const body = match[1].trim();
    if (!body) continue;
    try {
      // Syntax-only parse check (never executes untrusted code)
      new vm.Script(body, { filename: `app-script-${scriptIndex}.js` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      issues.push(`Error de sintaxis en script #${scriptIndex}: ${msg}`);
    }
  }
  return issues;
}

function sanitizeHexColor(value: unknown): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return '#2563eb';
}

function sanitizeCategory(value: unknown): string {
  if (typeof value === 'string' && ALLOWED_CATEGORIES.includes(value)) {
    return value;
  }
  return 'utilidad';
}

function sanitizeIcon(value: unknown): string {
  if (typeof value === 'string' && ALLOWED_ICONS.includes(value)) {
    return value;
  }
  return 'layers';
}

function parseAiJson(raw: string): Record<string, unknown> {
  const cleaned = stripCodeFences(raw);
  return JSON.parse(cleaned) as Record<string, unknown>;
}

async function runGeneration(
  prompt: string,
  thinkingLevel: 'low' | 'medium' | 'high' = 'medium'
) {
  const interaction = await ai.interactions.create({
    model: MODEL_ID,
    input: prompt,
    system_instruction: SYSTEM_INSTRUCTION,
    generation_config: {
      thinking_level: thinkingLevel,
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: GENERATED_APP_SCHEMA,
    },
    store: false,
  });

  const output = interaction.output_text?.trim();
  if (!output) {
    throw new Error('La IA no devolvió respuesta. Inténtalo de nuevo.');
  }
  return parseAiJson(output);
}

async function verifyAndAutoFix(
  payload: Record<string, unknown>,
  originalGoal: string
): Promise<{
  name: string;
  description: string;
  category: string;
  iconKey: string;
  accentColor: string;
  summary: string;
  htmlCode: string;
  reviewNotes: string[];
}> {
  let name = String(payload.name || 'Nueva Aplicación').trim().slice(0, 100);
  let description = String(payload.description || '').trim().slice(0, 500);
  let category = sanitizeCategory(payload.category);
  let iconKey = sanitizeIcon(payload.iconKey);
  let accentColor = sanitizeHexColor(payload.accentColor);
  let summary = String(payload.summary || 'Aplicación generada lista para usar.').trim().slice(0, 2000);
  let htmlCode = stripSandboxShim(stripCodeFences(String(payload.htmlCode || '')));

  const reviewNotes: string[] = [];
  let issues = checkGeneratedHtml(htmlCode);

  if (issues.length > 0) {
    reviewNotes.push(`Revisión automática detectó ${issues.length} detalle(s) y los reparó.`);
    const fixPrompt = `Revisa y repara esta aplicación HTML5 completa. Corrige TODOS estos errores detectados sin perder ninguna funcionalidad pedida por el usuario.

OBJETIVO ORIGINAL DEL USUARIO:
${originalGoal.slice(0, 3000)}

ERRORES DETECTADOS:
${issues.map((i) => `- ${i}`).join('\n')}

CÓDIGO ACTUAL:
${htmlCode.slice(0, 120000)}

Devuelve el JSON completo con el código HTML5 reparado y verificado.`;

    const fixed = await runGeneration(fixPrompt, 'medium');
    if (typeof fixed.htmlCode === 'string' && fixed.htmlCode.trim().length > 80) {
      htmlCode = stripSandboxShim(stripCodeFences(fixed.htmlCode));
      name = String(fixed.name || name).trim().slice(0, 100);
      description = String(fixed.description || description).trim().slice(0, 500);
      category = sanitizeCategory(fixed.category || category);
      iconKey = sanitizeIcon(fixed.iconKey || iconKey);
      accentColor = sanitizeHexColor(fixed.accentColor || accentColor);
      summary = String(fixed.summary || summary).trim().slice(0, 2000);
    }
    issues = checkGeneratedHtml(htmlCode);
    if (issues.length === 0) {
      reviewNotes.push('Verificación de sintaxis aprobada tras la reparación automática.');
    } else {
      reviewNotes.push(`Advertencia pendiente: ${issues[0]}`);
    }
  } else {
    reviewNotes.push('Estructura HTML5 y sintaxis JavaScript verificadas sin errores.');
  }

  return {
    name: name || 'Nueva Aplicación',
    description,
    category,
    iconKey,
    accentColor,
    summary,
    htmlCode: injectSandboxShim(htmlCode),
    reviewNotes,
  };
}

function handleApiError(res: express.Response, error: unknown) {
  const raw = error instanceof Error ? error.message : String(error);
  console.error('[PrismaForge AI Error]', raw);

  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return res.status(502).json({
      error: 'No se pudo conectar con el servicio de IA. Verifica la configuración de la clave en Settings > Secrets.',
    });
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return res.status(429).json({
      error: 'El servicio de IA está recibiendo muchas solicitudes en este momento. Espera unos segundos e inténtalo de nuevo.',
    });
  }
  return res.status(500).json({
    error: 'No se pudo completar la operación con la IA. Intenta reformular tu descripción o volver a intentarlo.',
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/generate', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (prompt.length < 4 || prompt.length > 12000) {
        return res.status(400).json({
          error: 'Describe la aplicación con al menos 4 caracteres y máximo 12,000.',
        });
      }

      const fullPrompt = `Crea una aplicación web completa, real y lista para usar según esta descripción del usuario:

"""
${prompt}
"""

Asegúrate de que todos los botones, flujos interactivos, cálculos, animaciones y estado real funcionen al instante.`;

      const draft = await runGeneration(fullPrompt, 'medium');
      const result = await verifyAndAutoFix(draft, prompt);
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  app.post('/api/ai/edit', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const currentName = typeof req.body?.currentName === 'string' ? req.body.currentName.trim().slice(0, 100) : 'Aplicación';
      const currentCode = typeof req.body?.currentCode === 'string' ? req.body.currentCode : '';
      const rawHistory = Array.isArray(req.body?.chatHistory) ? req.body.chatHistory : [];

      if (prompt.length < 2 || prompt.length > 8000) {
        return res.status(400).json({
          error: 'Escribe un cambio válido (entre 2 y 8,000 caracteres).',
        });
      }
      if (!currentCode || currentCode.length > 750000) {
        return res.status(400).json({
          error: 'No se encontró el código actual de la aplicación para modificar.',
        });
      }

      const historyText = rawHistory
        .slice(-8)
        .filter((m: unknown) => m && typeof m === 'object' && 'role' in m && 'content' in m)
        .map((m: { role: unknown; content: unknown }) =>
          `${m.role === 'user' ? 'Usuario' : 'PrismaForge'}: ${String(m.content).slice(0, 400)}`
        )
        .join('\n');

      const cleanExisting = stripSandboxShim(currentCode);
      const editPrompt = `Modifica y mejora la aplicación "${currentName}" según la nueva petición del usuario. Conserva las funciones existentes que siguen siendo útiles y aplica el cambio con máxima calidad visual y funcional.

HISTORIAL RECIENTE:
${historyText || '(sin mensajes previos)'}

NUEVA PETICIÓN DEL USUARIO:
"""
${prompt}
"""

CÓDIGO ACTUAL COMPLETO:
${cleanExisting.slice(0, 140000)}

Devuelve el JSON completo con el código actualizado, funcional y sin errores.`;

      const draft = await runGeneration(editPrompt, 'medium');
      const result = await verifyAndAutoFix(draft, `${currentName}: ${prompt}`);
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  app.post('/api/ai/repair', async (req, res) => {
    try {
      const currentName = typeof req.body?.currentName === 'string' ? req.body.currentName.trim().slice(0, 100) : 'Aplicación';
      const currentCode = typeof req.body?.currentCode === 'string' ? req.body.currentCode : '';
      const errorMessage = typeof req.body?.errorMessage === 'string' ? req.body.errorMessage.trim().slice(0, 2000) : 'Error de ejecución desconocido.';

      if (!currentCode || currentCode.length > 750000) {
        return res.status(400).json({
          error: 'No se pudo leer el código de la aplicación para repararla.',
        });
      }

      const cleanExisting = stripSandboxShim(currentCode);
      const repairPrompt = `Diagnostica y repara de raíz el error en la aplicación "${currentName}". Asegúrate de mantener todo el diseño y funcionalidades intactas mientras eliminas el fallo.

ERROR REPORTADO:
"""
${errorMessage}
"""

CÓDIGO ACTUAL COMPLETO:
${cleanExisting.slice(0, 140000)}

Revisa todos los scripts, selectores DOM, manejo de eventos, storage y sintaxis. Devuelve el JSON completo reparado y una explicación breve en español de qué se corrigió.`;

      const draft = await runGeneration(repairPrompt, 'medium');
      const result = await verifyAndAutoFix(draft, `Reparar ${currentName}: ${errorMessage}`);
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PrismaForge server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
