export type EtapaEvento =
  | 'Prospecto'
  | 'Cotización'
  | 'Contratado'
  | 'En Producción'
  | 'En Edición'
  | 'Entregado'
  | 'Cerrado';

export type EstadoEvento = 'Confirmado' | 'Pendiente' | 'Cancelado';

export type TipoEvento =
  | 'Boda'
  | 'XV Años'
  | 'Evento Corporativo'
  | 'Graduación'
  | 'Bautizo / Primera Comunión'
  | 'Sesión Fotográfica'
  | 'Video Promocional / Comercial'
  | 'Otro';

export interface Evento {
  id: string;
  cliente: string;
  tipoEvento: TipoEvento | string;
  fechaEvento: string; // YYYY-MM-DD
  hora?: string;
  lugar?: string;
  paquete?: string;
  formato?: string; // Ej: 4K Cinema, Dron, Multicámara, Highlight
  etapa: EtapaEvento;
  estado: EstadoEvento;
  montoContratado: number | null; // null si no está registrado
  importePagado: number | null; // null si no está registrado
  saldoPendiente: number | null; // null si no está registrado
  telefono?: string;
  email?: string;
  notasTexto?: string;
  driveFolderUrl?: string;
  contratoUrl?: string;
  fechaCreacion?: string;
  _raw?: Record<string, any>;
}

export interface Cita {
  id: string;
  clienteNombre: string;
  fecha: string; // YYYY-MM-DD
  hora: string;
  motivo: string; // Reunión inicial, firma, scouting, entrega
  lugar?: string;
  realizada: boolean;
  notas?: string;
  _raw?: Record<string, any>;
}

export interface Nota {
  id: string;
  clienteNombre: string;
  fecha: string;
  texto: string;
  categoria?: string;
  autor?: string;
  _raw?: Record<string, any>;
}

export interface ConfigAgendaMP {
  nombreNegocio?: string;
  versionScript?: string;
  moneda?: string;
  telefonoOficina?: string;
  [key: string]: any;
}

export interface AgendaDataResponse {
  eventos: Evento[];
  citas: Cita[];
  notas: Nota[];
  config: ConfigAgendaMP;
  team?: any[];
  rawDatos?: any[];
  rawNotas?: any[];
  rawConfig?: any;
  rawCount?: {
    datos?: number;
    notas?: number;
    config?: number;
    agenda?: number;
    team?: number;
  };
  detectedHeaders?: string[];
  rawPayload?: any;
}

export type ConnectionState = 'connected' | 'disconnected' | 'pending';

export interface ServerStatusResponse {
  configured: boolean;
  status: ConnectionState;
  maskedUrl: string;
  hasToken: boolean;
  lastSync: string | null;
  lastError: string | null;
  authorizedUsers: {
    id: string;
    name: string;
    role: string;
  }[];
  systemTime: string;
}

export interface AppUser {
  id: 'juan_david' | 'alicia';
  name: string;
  role: string;
  email?: string;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  user: AppUser | null;
  isDefaultKey?: boolean;
}

export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  size?: number; // bytes
  sizeFormatted?: string;
  url: string;
  iconUrl?: string;
  lastModified?: string;
}

export interface DriveFolderResponse {
  folderId: string;
  folderName: string;
  folderUrl: string;
  items: DriveItem[];
  parentFolderId?: string | null;
}

