import {
  AgendaDataResponse,
  Evento,
  Cita,
  Nota,
  ServerStatusResponse,
  DriveFolderResponse,
} from '../types';

/**
 * Safely parse currency or numerical amounts from Agenda MP cells.
 * STRICT RULE: If the cell is empty or undefined, returns null.
 * Never converts empty/absent data to 0!
 */
export function parseCurrencySafe(val: any): number | null {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  if (str === '' || str === '-' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'pendiente') {
    return null;
  }
  // Strip currency symbols and commas
  const cleaned = str.replace(/[$,\sMXNmxn]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

/**
 * Normalize dates from various sheet formats (DD/MM/YYYY, YYYY-MM-DD, or Date strings)
 */
export function normalizeDate(val: any): string {
  if (!val) return '';
  const str = String(val).trim();
  // If DD/MM/YYYY
  const ddmmyyyy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ddmmyyyy) {
    const day = ddmmyyyy[1].padStart(2, '0');
    const month = ddmmyyyy[2].padStart(2, '0');
    const year = ddmmyyyy[3];
    return `${year}-${month}-${day}`;
  }
  // If already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.substring(0, 10);
  }
  return str;
}

/**
 * Extract Google Drive folder ID from various URL formats or direct IDs.
 * Returns null if no valid ID could be identified.
 */
export function extractDriveFolderId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Pattern 1: /folders/ID or /folders/u/X/ID or /drive/u/X/folders/ID
  const foldersMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{25,})/);
  if (foldersMatch && foldersMatch[1]) {
    return foldersMatch[1];
  }

  // Pattern 2: id=ID query parameter (e.g. open?id=... or folderview?id=...)
  const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{25,})/);
  if (queryMatch && queryMatch[1]) {
    return queryMatch[1];
  }

  // Pattern 3: /d/ID (e.g. drive/d/ID or folder/d/ID)
  const dMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]{25,})/);
  if (dMatch && dMatch[1]) {
    return dMatch[1];
  }

  // Pattern 4: Direct ID string without URL scheme (alphanumeric, hyphens, underscores)
  if (/^[a-zA-Z0-9_-]{25,60}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

/**
 * Parse raw Apps Script JSON payload into typed domain models.
 * Supports flexible column naming from Google Sheets 'Datos', 'Notas', 'Config'.
 */
/**
 * Parse raw Apps Script JSON payload from the independent read-only API:
 * Expected structure:
 * - success: boolean
 * - data.Datos: array of event/client records
 * - data.Notas: array of notes/reminders/appointments
 * - data.Config: dictionary or array of configurations
 * Strictly preserves the raw data as `_raw` on every record to conserve original column headers.
 */
export function transformRawAgendaData(raw: any): AgendaDataResponse {
  if (!raw) {
    return {
      eventos: [],
      citas: [],
      notas: [],
      config: {},
      rawCount: { datos: 0, notas: 0, config: 0, agenda: 0 },
      detectedHeaders: [],
      rawPayload: null,
    };
  }

  // Support both wrapper { success, data: { Datos, Notas, Config } } and direct payload
  const container = raw.data || raw;

  // 1. Raw entries from 'Datos' (events, clients)
  let rawDatos: any[] = [];
  if (Array.isArray(container.Datos)) {
    rawDatos = container.Datos;
  } else if (Array.isArray(container.datos)) {
    rawDatos = container.datos;
  } else if (Array.isArray(container.agenda)) {
    rawDatos = container.agenda;
  } else if (Array.isArray(container)) {
    rawDatos = container;
  }

  // 2. Raw entries from 'Notas' (notes, appointments, follow-ups)
  let rawNotas: any[] = [];
  if (Array.isArray(container.Notas)) {
    rawNotas = container.Notas;
  } else if (Array.isArray(container.notas)) {
    rawNotas = container.notas;
  }

  // 3. Raw entries from 'Config'
  const rawConfig = container.Config || container.config || {};

  // Detect and extract all original column headers from 'Datos' and 'Notas'
  const headersSet = new Set<string>();
  rawDatos.forEach((row) => {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => headersSet.add(k));
    }
  });
  rawNotas.forEach((row) => {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => headersSet.add(k));
    }
  });
  const detectedHeaders = Array.from(headersSet);

  const eventos: Evento[] = [];
  const citas: Cita[] = [];
  const notas: Nota[] = [];

  // Parse 'Datos'
  rawDatos.forEach((row: any, idx: number) => {
    if (!row || typeof row !== 'object') return;

    // Read values dynamically without altering original data
    const id = String(row.id || row.ID || row.Id || row.folio || row.Folio || row.codigo || `item-${idx + 1}`);
    const cliente = String(
      row.cliente || row.Cliente || row.nombre || row.Nombre || row.cliente_nombre || row.evento || row.titulo || 'Cliente / Evento'
    );
    const tipoEvento = String(
      row.tipo || row.Tipo || row.tipo_evento || row.tipoEvento || row.servicio || 'Evento'
    );
    const fechaEvento = normalizeDate(
      row.fecha || row.Fecha || row.fecha_evento || row.date || row.dia || ''
    );
    const hora = String(row.hora || row.Hora || row.time || '');
    const lugar = String(row.lugar || row.Lugar || row.locacion || row.Locacion || row.salon || '');
    const paquete = String(row.paquete || row.Paquete || row.servicio || row.cobertura || '');
    const formato = String(row.formato || row.Formato || '');
    const etapa = (row.etapa || row.Etapa || row.fase || 'Contratado') as any;
    const estado = (row.estado || row.Estado || row.status || 'Confirmado') as any;

    const montoContratado = parseCurrencySafe(
      row.monto || row.Monto || row.total || row.Total || row.precio || row.costo
    );
    const importePagado = parseCurrencySafe(
      row.pagado || row.Pagado || row.anticipo || row.Anticipo || row.abono
    );

    // Calculate or read balance
    let saldoPendiente = parseCurrencySafe(
      row.saldo || row.Saldo || row.pendiente || row.Pendiente || row.restante
    );
    if (saldoPendiente === null && montoContratado !== null && importePagado !== null) {
      saldoPendiente = Math.max(0, montoContratado - importePagado);
    }

    const telefono = String(row.telefono || row.Telefono || row.celular || row.Celular || row.tel || '');
    const email = String(row.email || row.Email || row.correo || row.Correo || '');
    const notasTexto = String(row.notas || row.Notas || row.observaciones || row.Observaciones || row.comentarios || '');
    const driveFolderUrl = String(row.drive || row.Drive || row.carpeta || '');
    const contratoUrl = String(row.contrato || row.Contrato || '');

    const isCita = Boolean(
      row.esCita ||
      row.tipo?.toLowerCase() === 'cita' ||
      row.tipo_evento?.toLowerCase() === 'cita' ||
      row.motivo
    );

    if (isCita) {
      citas.push({
        id,
        clienteNombre: cliente,
        fecha: fechaEvento,
        hora: hora || '10:00',
        motivo: row.motivo || row.texto || paquete || 'Cita / Reunión',
        lugar: lugar || 'Estudio MEGAPIXEL',
        realizada: Boolean(row.realizada || row.completada || false),
        notas: notasTexto,
        _raw: { ...row },
      });
    }

    eventos.push({
      id,
      cliente,
      tipoEvento,
      fechaEvento,
      hora,
      lugar,
      paquete,
      formato,
      etapa,
      estado,
      montoContratado,
      importePagado,
      saldoPendiente,
      telefono,
      email,
      notasTexto,
      driveFolderUrl,
      contratoUrl,
      _raw: { ...row },
    });
  });

  // Parse 'Notas'
  rawNotas.forEach((row: any, idx: number) => {
    if (!row || typeof row !== 'object') return;

    const id = String(row.id || row.ID || `nota-${idx + 1}`);
    const clienteNombre = String(
      row.cliente || row.Cliente || row.nombre || row.Nombre || row.clienteNombre || 'General'
    );
    const fecha = normalizeDate(row.fecha || row.Fecha || row.dia || '');
    const texto = String(row.texto || row.Texto || row.nota || row.Nota || row.observaciones || row.Observaciones || row.comentarios || row.motivo || '');
    const categoria = String(row.categoria || row.Categoria || row.tipo || 'Nota');
    const autor = String(row.autor || row.Autor || row.usuario || '');

    const isCita = Boolean(
      row.esCita ||
      row.tipo?.toLowerCase() === 'cita' ||
      categoria.toLowerCase() === 'cita' ||
      (row.hora && (row.motivo || row.lugar || row.cliente))
    );

    if (isCita) {
      citas.push({
        id: String(row.id || `cita-nota-${citas.length + 1}`),
        clienteNombre,
        fecha,
        hora: String(row.hora || row.Hora || row.time || '10:00'),
        motivo: String(row.motivo || row.Motivo || texto || 'Cita / Reunión'),
        lugar: String(row.lugar || row.Lugar || 'Estudio MEGAPIXEL'),
        realizada: Boolean(row.realizada || row.completada || false),
        notas: texto,
        _raw: { ...row },
      });
    }

    notas.push({
      id,
      clienteNombre,
      fecha,
      texto,
      categoria,
      autor,
      _raw: { ...row },
    });
  });

  // Parse 'Config'
  const configObj: Record<string, any> = {};
  if (Array.isArray(rawConfig)) {
    rawConfig.forEach((item: any) => {
      if (Array.isArray(item)) {
        if (item[0]) configObj[String(item[0]).trim()] = item[1];
      } else if (item && typeof item === 'object') {
        const k = item.clave || item.Clave || item.key || item.Key || item.parametro || item.campo;
        const v = item.valor || item.Valor || item.value || item.Value || item.dato;
        if (k) {
          configObj[String(k).trim()] = v;
        } else {
          Object.assign(configObj, item);
        }
      }
    });
  } else if (rawConfig && typeof rawConfig === 'object') {
    Object.assign(configObj, rawConfig);
  }

  return {
    eventos,
    citas,
    notas,
    config: configObj,
    rawDatos,
    rawNotas,
    rawConfig: configObj,
    rawCount: {
      datos: rawDatos.length,
      notas: rawNotas.length,
      config: Object.keys(configObj).length,
      agenda: rawDatos.length,
    },
    detectedHeaders,
    rawPayload: raw,
  };
}

const OFFLINE_CACHE_KEY = 'mp_offline_data_cache';

export interface OfflineCachePayload {
  eventos: Evento[];
  citas: Cita[];
  notas: Nota[];
  config: Record<string, any>;
  lastSync: string | null;
}

/**
 * Save real Agenda MP data into local device storage for offline reading.
 * STRICT RULE: Only stores business data (events, appointments, notes, config).
 * NEVER stores passwords, tokens, API keys or secret credentials.
 */
export function saveOfflineCache(
  data: { eventos: Evento[]; citas: Cita[]; notas: Nota[]; config: any },
  lastSync: string | null
): void {
  try {
    const payload: OfflineCachePayload = {
      eventos: data.eventos || [],
      citas: data.citas || [],
      notas: data.notas || [],
      config: data.config || {},
      lastSync: lastSync || new Date().toISOString(),
    };
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('[MEGAPIXEL Cache] No se pudo guardar en almacenamiento local:', err);
  }
}

/**
 * Retrieve cached real data when device is offline.
 */
export function getOfflineCache(): OfflineCachePayload | null {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Service Layer Client API with Real Server-Side Authentication
 */
export const AgendaMpService = {
  /**
   * Get currently stored session token
   */
  getSessionToken(): string | null {
    return localStorage.getItem('mp_session_token');
  },

  /**
   * Set session token in storage
   */
  setSessionToken(token: string | null): void {
    if (token) {
      localStorage.setItem('mp_session_token', token);
    } else {
      localStorage.removeItem('mp_session_token');
    }
  },

  /**
   * Generate authorization headers for API calls
   */
  getAuthHeaders(): Record<string, string> {
    const token = this.getSessionToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  },

  /**
   * Authenticate user with server-side passcode
   */
  async login(userId: 'juan_david' | 'alicia', passcode: string): Promise<{ ok: boolean; user?: any; token?: string; error?: string; isDefaultKey?: boolean }> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, passcode }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.token) {
        this.setSessionToken(data.token);
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err.message || 'Error de conexión con el servidor.' };
    }
  },

  /**
   * Verify server-side session status
   */
  async checkSession(): Promise<{ authenticated: boolean; user: any | null; isDefaultKey?: boolean }> {
    try {
      const headers = this.getAuthHeaders();
      const res = await fetch('/api/auth/session', { headers });
      if (!res.ok) {
        return { authenticated: false, user: null };
      }
      const data = await res.json();
      if (!data.authenticated) {
        this.setSessionToken(null);
      }
      return data;
    } catch {
      return { authenticated: false, user: null };
    }
  },

  /**
   * Logout from server
   */
  async logout(): Promise<void> {
    try {
      const headers = this.getAuthHeaders();
      await fetch('/api/auth/logout', { method: 'POST', headers });
    } finally {
      this.setSessionToken(null);
    }
  },

  /**
   * Check connection status with proxy (Protected by server-side auth)
   */
  async getStatus(): Promise<ServerStatusResponse> {
    const headers = this.getAuthHeaders();
    const res = await fetch('/api/agendamp/status', { headers });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `Error en el servidor local: ${res.status}`);
    }
    return res.json();
  },

  /**
   * Fetch live data from Agenda MP via proxy (view=agenda and view=config)
   */
  async fetchLiveAgenda(forceRefresh = false): Promise<{ ok: boolean; data: AgendaDataResponse | null; lastSync: string | null; stale?: boolean; warning?: string }> {
    const headers = this.getAuthHeaders();
    const res = await fetch(`/api/agendamp/data${forceRefresh ? '?force=true' : ''}`, { headers });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      return {
        ok: false,
        data: null,
        lastSync: json.lastSync || null,
        warning: json.error || 'No fue posible obtener los datos de Agenda MP.'
      };
    }
    const transformed = transformRawAgendaData(json.data);
    return {
      ok: true,
      data: transformed,
      lastSync: json.lastSync,
      stale: json.stale,
      warning: json.warning
    };
  },

  /**
   * Fetch event detail (view=evento) (Protected by server-side auth)
   */
  async fetchEventoDetalle(id: string, eventoName?: string): Promise<any> {
    const headers = this.getAuthHeaders();
    const params = new URLSearchParams();
    if (id) params.set('id', id);
    if (eventoName) params.set('evento', eventoName);
    const res = await fetch(`/api/agendamp/evento?${params.toString()}`, { headers });
    return res.json();
  },

  /**
   * Fetch team list (view=team) (Protected by server-side auth)
   */
  async fetchTeam(): Promise<any> {
    const headers = this.getAuthHeaders();
    const res = await fetch('/api/agendamp/team', { headers });
    return res.json();
  },

  /**
   * Fetch drive folder contents (view=drive-folder) (Protected by server-side auth)
   */
  async fetchDriveFolder(folderId: string): Promise<{ ok: boolean; data?: DriveFolderResponse; error?: string }> {
    try {
      const headers = this.getAuthHeaders();
      const res = await fetch(`/api/agendamp/drive-folder?folderId=${encodeURIComponent(folderId)}`, {
        headers,
        cache: 'no-store',
      });

      let json: any = null;
      try {
        json = await res.json();
      } catch {
        return {
          ok: false,
          error: `Error al interpretar la respuesta del servidor (HTTP ${res.status}): la respuesta no es un formato JSON válido.`
        };
      }

      if (!res.ok || json.ok === false) {
        return {
          ok: false,
          error: json?.error || `Error HTTP ${res.status} al consultar la carpeta en Google Drive.`
        };
      }

      return json;
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Error de conexión al consultar Google Drive.'
      };
    }
  },

  /**
   * Configure script URL and token safely (Protected by server-side auth)
   */
  async configure(scriptUrl: string, authToken: string): Promise<{ ok: boolean; message?: string; error?: string }> {
    const headers = {
      'Content-Type': 'application/json',
      ...this.getAuthHeaders(),
    };
    const res = await fetch('/api/agendamp/configure', {
      method: 'POST',
      headers,
      body: JSON.stringify({ scriptUrl, authToken })
    });
    return res.json();
  },

  /**
   * Disconnect connection (Protected by server-side auth)
   */
  async disconnect(): Promise<void> {
    const headers = this.getAuthHeaders();
    await fetch('/api/agendamp/disconnect', { method: 'POST', headers });
  }
};

/**
 * Isolated Schema Demo Dataset (ONLY activated by explicit user click to test UI before linking).
 * Never shown as real data!
 */
export const DEMO_PREVIEW_DATA: AgendaDataResponse = {
  eventos: [
    {
      id: 'MP-2026-001',
      cliente: 'Mariana & Roberto',
      tipoEvento: 'Boda',
      fechaEvento: '2026-10-24',
      hora: '14:00',
      lugar: 'Hacienda San José, Morelos',
      paquete: 'Full Cinema 4K + Drone + 2 Cámaras',
      formato: 'Video 4K Cinema + Teaser 60s + Álbum Fotográfico',
      etapa: 'En Producción',
      estado: 'Confirmado',
      montoContratado: 48000,
      importePagado: 35000,
      saldoPendiente: 13000,
      telefono: '55 1234 5678',
      email: 'mariana.roberto@gmail.com',
      notasTexto: 'Llevar audio directo a consola para ceremonia y votos. Permiso de dron aprobado.',
      driveFolderUrl: 'https://drive.google.com',
      contratoUrl: 'https://docs.google.com'
    },
    {
      id: 'MP-2026-002',
      cliente: 'Valeria Montes (XV Años)',
      tipoEvento: 'XV Años',
      fechaEvento: '2026-11-07',
      hora: '17:30',
      lugar: 'Salón Bellavista, CDMX',
      paquete: 'Cobertura Audiovisual + Sesión Previa',
      formato: 'Highlight Video + Reel Vertical para TikTok/IG',
      etapa: 'Contratado',
      estado: 'Confirmado',
      montoContratado: 28500,
      importePagado: 15000,
      saldoPendiente: 13500,
      telefono: '55 9876 5432',
      email: 'montes.valeria@outlook.com',
      notasTexto: 'Sesión casual programada para el 30 de octubre en Parque La Mexicana.',
      driveFolderUrl: 'https://drive.google.com'
    },
    {
      id: 'MP-2026-003',
      cliente: 'Cumbre Médica Nacional 2026',
      tipoEvento: 'Evento Corporativo',
      fechaEvento: '2026-11-15',
      hora: '09:00',
      lugar: 'Hotel Marquis Reforma, CDMX',
      paquete: 'Circuito Cerrado + Streaming Full HD + Cápsula Resumen',
      formato: 'Streaming 1080p60 + Master 4K',
      etapa: 'Cotización',
      estado: 'Pendiente',
      montoContratado: 65000,
      importePagado: 0,
      saldoPendiente: 65000,
      telefono: '55 4433 2211',
      email: 'eventos@cumbremedica.org',
      notasTexto: 'Pendiente confirmación de ancho de banda ethernet simétrico en el hotel.'
    },
    {
      id: 'MP-2026-004',
      cliente: 'Fernanda & Carlos',
      tipoEvento: 'Boda',
      fechaEvento: '2026-11-28',
      hora: '15:00',
      lugar: 'Jardín de las Rosas, Cuernavaca',
      paquete: 'Paquete Esmeralda (Foto y Video)',
      formato: 'Documental Largo + Highlights',
      etapa: 'En Edición',
      estado: 'Confirmado',
      montoContratado: 38000,
      importePagado: 38000,
      saldoPendiente: 0,
      telefono: '55 7766 5544',
      email: 'fer.carlos.boda@gmail.com',
      notasTexto: 'Totalmente liquidado. Edición al 70%, entrega estimada primera semana de diciembre.'
    },
    {
      id: 'MP-2026-005',
      cliente: 'Colegio Monte Sinaí',
      tipoEvento: 'Graduación',
      fechaEvento: '2026-12-10',
      hora: '11:00',
      lugar: 'Auditorio Principal',
      paquete: 'Fotografía Masiva + Video Memoria',
      formato: '4K + Galería Web Privada',
      etapa: 'Prospecto',
      estado: 'Pendiente',
      montoContratado: null, // Ejemplo de campo ausente
      importePagado: null,
      saldoPendiente: null,
      telefono: '55 3322 1100',
      notasTexto: 'Reunión de comité de padres pendiente para definir presupuesto.'
    }
  ],
  citas: [
    {
      id: 'cita-01',
      clienteNombre: 'Mariana & Roberto',
      fecha: '2026-10-22',
      hora: '17:00',
      motivo: 'Revisión final de cronograma y scouting técnico',
      lugar: 'Videollamada / Estudio MEGAPIXEL',
      realizada: false,
      notas: 'Confirmar lista de familiares directos para tomas clave.'
    },
    {
      id: 'cita-02',
      clienteNombre: 'Valeria Montes (XV Años)',
      fecha: '2026-10-30',
      hora: '16:00',
      motivo: 'Sesión Fotográfica Casual Pre-XV',
      lugar: 'Parque La Mexicana, Santa Fe',
      realizada: false,
      notas: 'Llevar 2 cambios de vestuario y reflector dorado.'
    },
    {
      id: 'cita-03',
      clienteNombre: 'Cumbre Médica Nacional',
      fecha: '2026-11-03',
      hora: '11:30',
      motivo: 'Visita técnica de locación (prueba de audio e internet)',
      lugar: 'Hotel Marquis Reforma, Salón Diamante',
      realizada: false,
      notas: 'Coordinar con ingeniero de audio del recinto.'
    }
  ],
  notas: [
    {
      id: 'n-01',
      clienteNombre: 'Mariana & Roberto',
      fecha: '2026-10-18',
      texto: 'Los novios solicitaron que no haya flashes directos durante la consagración religiosa.',
      categoria: 'Requerimiento Técnico',
      autor: 'Alicia'
    },
    {
      id: 'n-02',
      clienteNombre: 'General',
      fecha: '2026-10-15',
      texto: 'Mantenimiento preventivo a estabilizador Ronin y limpieza de sensores de cámaras A7IV.',
      categoria: 'Equipo',
      autor: 'Juan David'
    }
  ],
  config: {
    nombreNegocio: 'MEGAPIXEL Studio',
    versionScript: '1.0.0-readonly',
    moneda: 'MXN',
    telefonoOficina: '55 1234 0000'
  }
};

/**
 * Recommended Read-Only Google Apps Script template for Juan David.
 * Preserves his existing Google Sheets and requires ZERO changes to existing production data.
 */
export const RECOMMENDED_APPS_SCRIPT_CODE = `/**
 * MEGAPIXEL - API Independiente de Solo Lectura para Agenda MP
 * 
 * Devuelve:
 * {
 *   success: true,
 *   data: {
 *     Datos: [...],
 *     Notas: [...],
 *     Config: {...}
 *   }
 * }
 */

var TOKEN_SECRETO = "COLOCA_AQUI_TU_TOKEN";

function doGet(e) {
  var params = e ? e.parameter : {};
  var token = params.token || "";

  // 1. Verificación de token
  if (!token || token !== TOKEN_SECRETO) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: "Acceso no autorizado: Token inválido."
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // 2. Acción para listar contenido de carpeta de Google Drive (Documentos y Archivos)
  if (params.action === 'listFolder') {
    var folderId = params.folderId || params.id;
    if (!folderId) {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: "Se requiere el identificador de carpeta (folderId)."
      })).setMimeType(ContentService.MimeType.JSON);
    }
    var resultadoDrive = listarContenidoCarpetaDrive(folderId);
    return ContentService.createTextOutput(JSON.stringify(resultadoDrive))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // 3. Lectura segura y no invasiva de Google Sheets
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var datos = leerPestanaComoObjetos(ss, "Datos") || leerPestanaComoObjetos(ss, "datos") || [];
    var notas = leerPestanaComoObjetos(ss, "Notas") || leerPestanaComoObjetos(ss, "notas") || [];
    var config = leerPestanaComoDiccionario(ss, "Config") || leerPestanaComoDiccionario(ss, "config") || {};

    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      data: {
        Datos: datos,
        Notas: notas,
        Config: config
      }
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function leerPestanaComoObjetos(ss, nombrePestana) {
  var sheet = ss.getSheetByName(nombrePestana);
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  var headers = data[0].map(function(h) { return String(h).trim(); });
  var rows = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var obj = {};
    var tieneDatos = false;
    for (var j = 0; j < headers.length; j++) {
      var val = row[j];
      if (val !== "" && val !== null && val !== undefined) {
        tieneDatos = true;
      }
      obj[headers[j]] = val;
    }
    if (tieneDatos) {
      rows.push(obj);
    }
  }
  return rows;
}

function leerPestanaComoDiccionario(ss, nombrePestana) {
  var sheet = ss.getSheetByName(nombrePestana);
  if (!sheet) return {};
  var data = sheet.getDataRange().getValues();
  var config = {};
  for (var i = 0; i < data.length; i++) {
    if (data[i][0]) {
      config[String(data[i][0]).trim()] = data[i][1];
    }
  }
  return config;
}

function listarContenidoCarpetaDrive(folderId) {
  try {
    var folder = DriveApp.getFolderById(folderId);
    var items = [];

    // Subcarpetas
    var subfolders = folder.getFolders();
    while (subfolders.hasNext()) {
      var sf = subfolders.next();
      items.push({
        id: sf.getId(),
        name: sf.getName(),
        isFolder: true,
        mimeType: 'application/vnd.google-apps.folder',
        url: sf.getUrl(),
        lastModified: sf.getLastUpdated().toISOString()
      });
    }

    // Archivos (contratos, Word, PDF, etc.)
    var files = folder.getFiles();
    while (files.hasNext()) {
      var file = files.next();
      items.push({
        id: file.getId(),
        name: file.getName(),
        isFolder: false,
        size: file.getSize(),
        mimeType: file.getMimeType(),
        url: file.getUrl(),
        lastModified: file.getLastUpdated().toISOString()
      });
    }

    return {
      success: true,
      data: {
        folderId: folderId,
        folderName: folder.getName(),
        folderUrl: folder.getUrl(),
        items: items
      }
    };
  } catch (err) {
    return {
      success: false,
      error: "Error al acceder a Google Drive: " + err.toString()
    };
  }
}
`;
