import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'node:crypto';
import fs from 'node:fs';
import dotenv from 'dotenv';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';

const CONFIG_FILE = path.resolve(__dirname, 'agenda-config.json');

function loadPersistedConfig(): { scriptUrl?: string; authToken?: string } {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      return data || {};
    }
  } catch {}
  return {};
}

function savePersistedConfig(cfg: { scriptUrl?: string; authToken?: string }) {
  try {
    const existing = loadPersistedConfig();
    fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...existing, ...cfg }, null, 2), 'utf-8');
  } catch (e) {
    console.error('[MEGAPIXEL Server] Error saving agenda config:', e);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.use(
  helmet({
    frameguard: false,
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'", "ws:", "wss:", "https:"],
        workerSrc: ["'self'", "blob:"],
        manifestSrc: ["'self'"],
        frameAncestors: ["'self'", "https:", "http://localhost:*"],
      },
    },
  })
);
app.use(express.json());

// -------------------------------------------------------------
// 1. REAL SERVER-SIDE AUTHENTICATION FOR AUTHORIZED USERS
// -------------------------------------------------------------
interface UserAccount {
  id: 'juan_david' | 'alicia';
  name: string;
  role: string;
  email: string;
  passcode: string;
}

// Configured users with server-side secrets from process.env (never exposed to frontend)
const USER_ACCOUNTS: Record<'juan_david' | 'alicia', UserAccount> = {
  juan_david: {
    id: 'juan_david',
    name: 'Juan David',
    role: 'Director / Propietario',
    email: 'juandavidsamu96@gmail.com',
    passcode: (process.env.AUTH_PASSCODE_JUAN_DAVID || '').trim(),
  },
  alicia: {
    id: 'alicia',
    name: 'Alicia',
    role: 'Coordinadora de Producción',
    email: '',
    passcode: (process.env.AUTH_PASSCODE_ALICIA || '').trim(),
  },
};

const SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();

if (isProduction && !SESSION_SECRET) {
  console.error('[MEGAPIXEL Auth] FATAL: SESSION_SECRET es obligatorio en producción.');
  process.exit(1);
}

const EFFECTIVE_SESSION_SECRET = SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Verify presence of required server environment variables without printing any secret value
const hasJuanDavidPasscode = Boolean(USER_ACCOUNTS.juan_david.passcode);
const hasAliciaPasscode = Boolean(USER_ACCOUNTS.alicia.passcode);
const hasSessionSecret = Boolean(SESSION_SECRET);

if (!hasJuanDavidPasscode || !hasAliciaPasscode || !hasSessionSecret) {
  console.log(`[MEGAPIXEL Auth] Estado de variables: AUTH_PASSCODE_JUAN_DAVID=${hasJuanDavidPasscode ? 'DEFINIDA' : 'FALTANTE'}, AUTH_PASSCODE_ALICIA=${hasAliciaPasscode ? 'DEFINIDA' : 'FALTANTE'}, SESSION_SECRET=${hasSessionSecret ? 'DEFINIDA' : 'FALTANTE'}`);
} else {
  console.log('[MEGAPIXEL Auth] Variables de autenticación cargadas correctamente desde process.env (AUTH_PASSCODE_JUAN_DAVID, AUTH_PASSCODE_ALICIA, SESSION_SECRET).');
}

interface SessionJwtPayload {
  userId: 'juan_david' | 'alicia';
}

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

// Helper to safely compare passcodes resistant to timing attacks
function timingSafeCheck(input: string, target: string): boolean {
  if (typeof input !== 'string' || typeof target !== 'string') return false;
  const bufInput = Buffer.from(input);
  const bufTarget = Buffer.from(target);
  if (bufInput.length !== bufTarget.length) {
    // Perform dummy comparison of equal length to avoid timing disparity
    crypto.timingSafeEqual(bufInput, bufInput);
    return false;
  }
  return crypto.timingSafeEqual(bufInput, bufTarget);
}

// Helper to extract session JWT from HTTP-Only Cookie
function extractSessionCookie(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').map(c => c.trim());
    for (const c of cookies) {
      if (c.startsWith('mp_session=')) {
        return decodeURIComponent(c.substring('mp_session='.length)).trim();
      }
    }
  }
  return null;
}

function verifySessionToken(token: string): SessionJwtPayload | null {
  try {
    const decoded = jwt.verify(token, EFFECTIVE_SESSION_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;
    if (decoded && (decoded.userId === 'juan_david' || decoded.userId === 'alicia')) {
      return { userId: decoded.userId };
    }
    return null;
  } catch {
    return null;
  }
}

function validateAppsScriptUrl(rawUrl: string): URL | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'script.google.com') return null;
    return parsed;
  } catch {
    return null;
  }
}

// Middleware: Require valid server-side authentication
function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractSessionCookie(req);
  if (!token) {
    return res.status(401).json({
      ok: false,
      error: 'No autorizado. Se requiere iniciar sesión con la clave de acceso de Juan David o Alicia.',
      code: 'UNAUTHENTICATED'
    });
  }

  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({
      ok: false,
      error: 'Sesión inválida o expirada. Por favor ingresa tu clave nuevamente.',
      code: 'SESSION_EXPIRED'
    });
  }

  // Attach authenticated user to request
  (req as any).user = USER_ACCOUNTS[session.userId];
  next();
}

// -------------------------------------------------------------
// AUTH ENDPOINTS (/api/auth/*)
// -------------------------------------------------------------

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Demasiados intentos de inicio de sesión. Intenta nuevamente en 15 minutos.'
  }
});

// POST /api/auth/login
app.post('/api/auth/login', loginLimiter, async (req: Request, res: Response) => {
  const { userId, passcode } = req.body;

  if (!userId || (userId !== 'juan_david' && userId !== 'alicia')) {
    return res.status(400).json({ ok: false, error: 'Usuario no reconocido. Selecciona Juan David o Alicia.' });
  }

  if (!passcode || typeof passcode !== 'string') {
    return res.status(400).json({ ok: false, error: 'Debes ingresar tu clave de acceso.' });
  }

  const validUserId = userId as 'juan_david' | 'alicia';
  const account = USER_ACCOUNTS[validUserId];

  // Prevent login if environment variable for this user is missing or empty
  if (!account.passcode) {
    return res.status(503).json({
      ok: false,
      error: 'Inicio de sesión no disponible: no se ha configurado la variable de entorno de acceso para este usuario en el servidor.'
    });
  }

  // Timing-safe verification
  const isValid = timingSafeCheck(passcode.trim(), account.passcode);

  if (!isValid) {
    // Artificial small delay to mitigate brute force
    await new Promise(resolve => setTimeout(resolve, 300));
    return res.status(401).json({
      ok: false,
      error: 'Clave de acceso incorrecta para el usuario seleccionado.'
    });
  }

  // Sign stateless JWT session cookie with SESSION_SECRET
  const token = jwt.sign(
    { userId: validUserId },
    EFFECTIVE_SESSION_SECRET,
    { algorithm: 'HS256', expiresIn: SESSION_TTL_SECONDS }
  );

  // Set HTTP-Only session cookie
  res.cookie('mp_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_TTL_MS,
    path: '/',
    secure: isProduction,
  });

  res.json({
    ok: true,
    user: {
      id: account.id,
      name: account.name,
      role: account.role,
      email: account.email,
    },
  });
});

// GET /api/auth/session
app.get('/api/auth/session', (req: Request, res: Response) => {
  const token = extractSessionCookie(req);
  if (!token) {
    return res.json({ authenticated: false, user: null });
  }

  const session = verifySessionToken(token);
  if (!session) {
    return res.json({ authenticated: false, user: null });
  }

  const account = USER_ACCOUNTS[session.userId];
  res.json({
    authenticated: true,
    user: {
      id: account.id,
      name: account.name,
      role: account.role,
      email: account.email,
    },
  });
});

// POST /api/auth/logout
app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.clearCookie('mp_session', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
  });
  res.json({ ok: true, message: 'Sesión cerrada correctamente.' });
});

// -------------------------------------------------------------
// 2. AGENDA MP INTEGRATION (STRICTLY READ-ONLY)
// -------------------------------------------------------------

interface AgendaMpConfig {
  scriptUrl: string;
  authToken: string;
  lastSync: string | null;
  lastStatus: 'connected' | 'disconnected' | 'pending';
  lastError: string | null;
}

const persistedConfig = loadPersistedConfig();

const config: AgendaMpConfig = {
  scriptUrl: persistedConfig.scriptUrl || process.env.AGENDA_MP_SCRIPT_URL || '',
  authToken: persistedConfig.authToken || process.env.AGENDA_MP_AUTH_TOKEN || '',
  lastSync: null,
  lastStatus: (persistedConfig.scriptUrl || process.env.AGENDA_MP_SCRIPT_URL) && (persistedConfig.authToken || process.env.AGENDA_MP_AUTH_TOKEN) ? 'connected' : 'pending',
  lastError: null,
};

let cachedData: any = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 60 * 1000;

function maskUrl(url: string): string {
  if (!url) return '';
  if (url.length <= 20) return '••••••••••••';
  return url.substring(0, 14) + '••••••••' + url.substring(url.length - 8);
}

/**
 * Real helper to query the independent read-only Agenda MP Google Apps Script API.
 * The script URL and token are kept strictly on the server (from process.env).
 * The API returns: { success: boolean, data: { Datos: [...], Notas: [...], Config: {...} } }
 */
async function fetchAgendaMpData(scriptUrl: string, token: string): Promise<any> {
  const url = new URL(scriptUrl);
  if (token) {
    url.searchParams.set('token', token);
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'User-Agent': 'MEGAPIXEL-Studio-Client/1.0',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
  }

  const rawText = await response.text();
  let json: any;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error('La respuesta de Agenda MP no es un formato JSON válido.');
  }

  return json;
}

// -------------------------------------------------------------
// PROTECTED API: Status of Agenda MP connection
// -------------------------------------------------------------
app.get('/api/agendamp/status', requireAuth, (req: Request, res: Response) => {
  const effectiveUrl = config.scriptUrl || (process.env.AGENDA_MP_SCRIPT_URL || '').trim();
  const effectiveToken = config.authToken || (process.env.AGENDA_MP_AUTH_TOKEN || '').trim();
  if (effectiveUrl && !config.scriptUrl) config.scriptUrl = effectiveUrl;
  if (effectiveToken && !config.authToken) config.authToken = effectiveToken;

  const isConfigured = Boolean(effectiveUrl && effectiveToken);
  res.json({
    configured: isConfigured,
    status: isConfigured ? config.lastStatus : 'pending',
    maskedUrl: isConfigured ? maskUrl(effectiveUrl) : '',
    hasToken: Boolean(effectiveToken),
    lastSync: config.lastSync,
    lastError: config.lastError,
    systemTime: new Date().toISOString()
  });
});

// -------------------------------------------------------------
// PROTECTED API: Configure Agenda MP connection
// -------------------------------------------------------------
app.post('/api/agendamp/configure', requireAuth, async (req: Request, res: Response) => {
  const { scriptUrl, authToken } = req.body;

  if (!scriptUrl || typeof scriptUrl !== 'string') {
    return res.status(400).json({ ok: false, error: 'La URL del script de Google Apps Script es obligatoria.' });
  }

  const cleanUrl = scriptUrl.trim();
  const parsedUrl = validateAppsScriptUrl(cleanUrl);
  if (!parsedUrl) {
    return res.status(400).json({
      ok: false,
      error: 'La URL debe usar protocolo https: y pertenecer exactamente al dominio script.google.com.'
    });
  }

  const cleanToken = (authToken || '').trim();

  // Test read-only connection with the new unified API endpoint
  try {
    const testResult = await fetchAgendaMpData(cleanUrl, cleanToken);

    if (testResult && testResult.success === false) {
      return res.status(401).json({
        ok: false,
        error: testResult.error || testResult.message || 'El script rechazó la conexión (posible token incorrecto).'
      });
    }

    config.scriptUrl = cleanUrl;
    config.authToken = cleanToken;
    config.lastStatus = 'connected';
    config.lastSync = new Date().toISOString();
    config.lastError = null;

    savePersistedConfig({ scriptUrl: cleanUrl, authToken: cleanToken });

    cachedData = testResult;
    lastFetchTime = Date.now();

    res.json({
      ok: true,
      message: 'Conexión con la API de solo lectura de Agenda MP configurada y verificada exitosamente.',
      status: 'connected',
      lastSync: config.lastSync
    });
  } catch (err: any) {
    const errorMsg = err.name === 'TimeoutError'
      ? 'Tiempo de espera agotado al conectar con Google Apps Script (más de 15s).'
      : (err.message || 'Error de red al conectar con Google Apps Script.');

    config.lastStatus = 'disconnected';
    config.lastError = errorMsg;

    return res.status(502).json({
      ok: false,
      error: `No se pudo conectar con Agenda MP: ${errorMsg}`
    });
  }
});

// -------------------------------------------------------------
// PROTECTED API: Disconnect / Reset Agenda MP connection
// -------------------------------------------------------------
app.post('/api/agendamp/disconnect', requireAuth, (req: Request, res: Response) => {
  config.scriptUrl = '';
  config.authToken = '';
  config.lastStatus = 'pending';
  config.lastSync = null;
  config.lastError = null;
  cachedData = null;
  lastFetchTime = 0;

  savePersistedConfig({ scriptUrl: '', authToken: '' });

  res.json({ ok: true, message: 'Desconectado de Agenda MP correctamente.' });
});

// -------------------------------------------------------------
// PROTECTED API: Fetch Data from Agenda MP (Strictly Read-Only)
// -------------------------------------------------------------
app.get('/api/agendamp/data', requireAuth, async (req: Request, res: Response) => {
  const effectiveUrl = config.scriptUrl || (process.env.AGENDA_MP_SCRIPT_URL || '').trim();
  const effectiveToken = config.authToken || (process.env.AGENDA_MP_AUTH_TOKEN || '').trim();

  if (!effectiveUrl) {
    return res.status(412).json({
      ok: false,
      configured: false,
      error: 'Agenda MP aún no está configurada. Por favor vincula la URL del Web App de Apps Script en la sección de Conexión.',
      data: null
    });
  }

  if (!validateAppsScriptUrl(effectiveUrl)) {
    return res.status(400).json({
      ok: false,
      error: 'La URL configurada de Agenda MP es inválida (debe ser https://script.google.com/...).',
      data: null
    });
  }

  const force = req.query.force === 'true';
  const now = Date.now();
  if (!force && cachedData && (now - lastFetchTime < CACHE_TTL_MS)) {
    return res.json({
      ok: true,
      cached: true,
      lastSync: config.lastSync,
      data: cachedData
    });
  }

  try {
    const apiResult = await fetchAgendaMpData(effectiveUrl, effectiveToken);

    if (apiResult && apiResult.success === false) {
      throw new Error(apiResult.error || apiResult.message || 'La API devolvió success: false');
    }

    config.lastStatus = 'connected';
    config.lastSync = new Date().toISOString();
    config.lastError = null;
    cachedData = apiResult;
    lastFetchTime = now;

    res.json({
      ok: true,
      cached: false,
      lastSync: config.lastSync,
      data: apiResult
    });
  } catch (err: any) {
    config.lastStatus = 'disconnected';
    config.lastError = err.message || 'Error al obtener datos de Agenda MP';

    if (cachedData) {
      return res.json({
        ok: true,
        stale: true,
        warning: `Error de actualización en vivo (${config.lastError}), mostrando últimos datos disponibles en caché.`,
        lastSync: config.lastSync,
        data: cachedData
      });
    }

    res.status(502).json({
      ok: false,
      error: `Error al leer Agenda MP: ${config.lastError}`,
      data: null
    });
  }
});

// -------------------------------------------------------------
// PROTECTED API: Fetch Event Detail (Strictly Read-Only)
// -------------------------------------------------------------
app.get('/api/agendamp/evento', requireAuth, async (req: Request, res: Response) => {
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  const eventoParam = typeof req.query.evento === 'string' ? req.query.evento : '';

  if (!id && !eventoParam) {
    return res.status(400).json({ ok: false, error: 'Se requiere id o nombre de evento.' });
  }

  // Look up inside cached or fetched Datos list
  const datosList: any[] = cachedData?.data?.Datos || cachedData?.Datos || [];
  const found = datosList.find((r: any) =>
    (id && (r.id === id || r.ID === id || r.folio === id)) ||
    (eventoParam && (r.evento === eventoParam || r.cliente === eventoParam))
  );

  res.json({
    ok: true,
    data: found || null
  });
});

// -------------------------------------------------------------
// PROTECTED API: Fetch Team (Strictly Read-Only)
// -------------------------------------------------------------
app.get('/api/agendamp/team', requireAuth, async (req: Request, res: Response) => {
  res.json({
    ok: true,
    data: []
  });
});

// -------------------------------------------------------------
// PROTECTED API: Fetch Drive Folder (Read-Only via Apps Script)
// -------------------------------------------------------------
app.get('/api/agendamp/drive-folder', requireAuth, async (req: Request, res: Response) => {
  const folderId = typeof req.query.folderId === 'string' ? req.query.folderId.trim() : '';

  if (!folderId) {
    return res.status(400).json({
      ok: false,
      error: "Se requiere el identificador de carpeta 'folderId' de Google Drive."
    });
  }

  // Valida formato de ID de Google Drive (25 a 60 caracteres alfanuméricos, guiones o guiones bajos)
  if (!/^[a-zA-Z0-9_-]{25,60}$/.test(folderId)) {
    return res.status(400).json({
      ok: false,
      error: "El formato de 'folderId' proporcionado no es un identificador válido de Google Drive."
    });
  }

  const effectiveUrl = (config.scriptUrl || (process.env.AGENDA_MP_SCRIPT_URL || '').trim()).trim();
  const effectiveToken = (config.authToken || (process.env.AGENDA_MP_AUTH_TOKEN || '').trim()).trim();

  if (!effectiveUrl) {
    return res.status(412).json({
      ok: false,
      error: 'Agenda MP aún no está configurada en el servidor. Configura la URL del Web App de Google Apps Script en la sección de Conexión.',
      data: null
    });
  }

  if (!validateAppsScriptUrl(effectiveUrl)) {
    return res.status(400).json({
      ok: false,
      error: 'La URL configurada de Agenda MP no es válida (debe ser https://script.google.com/...).',
      data: null
    });
  }

  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const url = new URL(effectiveUrl);
    url.searchParams.set('action', 'listFolder');
    url.searchParams.set('folderId', folderId);
    // NOTA: No enviamos 'id' para evitar sobrescribir parámetros de consulta de evento en Apps Script
    if (effectiveToken) {
      url.searchParams.set('token', effectiveToken);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'MEGAPIXEL-Studio-Client/1.0',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return res.json({
        ok: false,
        error: `Error HTTP ${response.status} devuelto por Google Apps Script al consultar la carpeta.`
      });
    }

    const rawText = await response.text();
    let scriptResult: any;
    try {
      let cleanedText = rawText.trim();
      // Si la respuesta viene envuelta en JSONP como callback(...) o jsonp(...)
      const jsonpMatch = cleanedText.match(/^[a-zA-Z0-9_$]+\s*\(\s*([\s\S]*)\s*\);?$/);
      if (jsonpMatch && jsonpMatch[1]) {
        cleanedText = jsonpMatch[1].trim();
      }
      scriptResult = JSON.parse(cleanedText);
    } catch {
      return res.json({
        ok: false,
        error: 'La respuesta de Google Apps Script no es un formato JSON válido (posible redirección, página HTML o falta de permisos en el script).'
      });
    }

    if (scriptResult && scriptResult.success === false) {
      const errMsg = scriptResult.error || scriptResult.message || 'Error al listar la carpeta de Google Drive.';
      return res.json({
        ok: false,
        error: errMsg
      });
    }

    // Normalizar la respuesta al formato DriveFolderResponse
    const payload = (scriptResult && scriptResult.data) ? scriptResult.data : (scriptResult || {});

    // Si Apps Script devolvió los datos generales de la hoja de cálculo (Datos/Notas/Config)
    // en lugar de procesar la acción listFolder, significa que la URL apunta a una versión previa
    const isSpreadsheetFallback = Boolean(
      (payload.Datos || scriptResult.Datos) &&
      !payload.items &&
      !scriptResult.items &&
      !payload.files &&
      !scriptResult.files
    );

    if (isSpreadsheetFallback) {
      return res.json({
        ok: false,
        error: `La URL de Google Apps Script (${effectiveUrl.substring(0, 35)}...) devolvió la vista general de la agenda en lugar del contenido de Drive. Verifica que la URL corresponda a la implementación activa.`
      });
    }

    // Aceptar items o files tanto en payload como directamente en la raíz de scriptResult
    const rawItems: any[] = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(scriptResult.items)
      ? scriptResult.items
      : Array.isArray(payload.files)
      ? payload.files
      : Array.isArray(scriptResult.files)
      ? scriptResult.files
      : [];

    const formatBytes = (bytes?: number): string | undefined => {
      if (typeof bytes !== 'number' || isNaN(bytes) || bytes < 0) return undefined;
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    };

    const items = rawItems.map((item: any) => ({
      id: String(item.id || item.ID || ''),
      name: String(item.name || item.nombre || item.title || 'Sin nombre'),
      mimeType: String(item.mimeType || item.tipo || (item.isFolder || item.esCarpeta ? 'application/vnd.google-apps.folder' : 'application/octet-stream')),
      isFolder: Boolean(item.isFolder || item.esCarpeta || item.mimeType === 'application/vnd.google-apps.folder'),
      size: typeof item.size === 'number' ? item.size : (typeof item.tamano === 'number' ? item.tamano : undefined),
      sizeFormatted: typeof item.sizeFormatted === 'string' ? item.sizeFormatted : formatBytes(typeof item.size === 'number' ? item.size : item.tamano),
      url: String(item.url || item.link || (item.id ? `https://drive.google.com/file/d/${item.id}/view` : '')),
      iconUrl: typeof item.iconUrl === 'string' ? item.iconUrl : undefined,
      lastModified: item.lastModified || item.ultimaModificacion || item.fechaModificacion ? String(item.lastModified || item.ultimaModificacion || item.fechaModificacion) : undefined,
    }));

    const folderData = {
      folderId,
      folderName: String(payload.folderName || payload.nombreCarpeta || payload.name || scriptResult.folderName || 'Carpeta de Drive'),
      folderUrl: String(payload.folderUrl || payload.urlCarpeta || payload.url || scriptResult.folderUrl || `https://drive.google.com/drive/folders/${folderId}`),
      items,
      parentFolderId: payload.parentFolderId ? String(payload.parentFolderId) : null
    };

    res.json({
      ok: true,
      data: folderData
    });
  } catch (err: any) {
    let errorMsg = err.name === 'TimeoutError'
      ? 'Tiempo de espera agotado al conectar con Google Apps Script (más de 15s).'
      : (err.message || 'Error de conexión al consultar Google Apps Script.');

    if (effectiveToken && errorMsg.includes(effectiveToken)) {
      errorMsg = errorMsg.split(effectiveToken).join('***');
    }

    return res.json({
      ok: false,
      error: `Error al consultar la carpeta en Google Drive: ${errorMsg}`
    });
  }
});

// -------------------------------------------------------------
// 3. FRONTEND SERVING
// -------------------------------------------------------------
async function setupServer() {
  // API 404 Fallback: Ensure no /api request ever falls through to Vite middlewares or index.html
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: `Ruta API no encontrada: ${req.method} ${req.path}` });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }));
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        const base = path.basename(filePath);
        if (base === 'index.html' || base === 'sw.js' || base === 'registerSW.js') {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }));
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`[MEGAPIXEL Server] Servidor activo en http://localhost:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error('[MEGAPIXEL Server] Error al iniciar:', err);
  process.exit(1);
});
