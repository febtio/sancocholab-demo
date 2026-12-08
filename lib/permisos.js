// Roles y permisos de SancochoLab.
// Cada rol tiene una lista explícita de capacidades. El admin tiene todas.

export const ROLES = {
  admin: {
    nombre: 'Administración',
    descripcion: 'Gestiona usuarios y roles; puede hacer todo lo demás.',
  },
  coordinacion: {
    nombre: 'Coordinación',
    descripcion: 'Aprueba presupuestos de ollas, publica proyectos, fotos y la agenda, atiende mensajes.',
  },
  tesoreria: {
    nombre: 'Tesorería',
    descripcion: 'Revisa y aprueba facturas, cierra las ollas y ve los reportes de gastos.',
  },
  responsable: {
    nombre: 'Responsable de olla',
    descripcion: 'Crea ollas, arma el presupuesto, sube facturas y fotos de sus ollas.',
  },
  miembro: {
    nombre: 'Miembro',
    descripcion: 'Sube y edita sus propios proyectos, fotos y videos.',
  },
};

const BASE_MIEMBRO = ['proyectos.propios', 'medios.subir'];

const CAPACIDADES = {
  miembro: [...BASE_MIEMBRO],
  responsable: [...BASE_MIEMBRO, 'ollas.crear', 'ollas.propias'],
  tesoreria: [...BASE_MIEMBRO, 'ollas.ver_todas', 'facturas.revisar', 'ollas.cerrar', 'reportes.ver'],
  coordinacion: [
    ...BASE_MIEMBRO,
    'ollas.crear',
    'ollas.ver_todas',
    'presupuestos.aprobar',
    'proyectos.revisar',
    'medios.revisar',
    'mensajes.ver',
    'reportes.ver',
    'agenda.gestionar',
  ],
  admin: ['*'],
};

export function puede(usuario, capacidad) {
  if (!usuario || !usuario.activo) return false;
  const caps = CAPACIDADES[usuario.rol] || [];
  return caps.includes('*') || caps.includes(capacidad);
}

export function capacidadesDe(rol) {
  if (rol === 'admin') {
    return [...new Set(Object.values(CAPACIDADES).flat().filter((c) => c !== '*')), 'usuarios.gestionar'];
  }
  return CAPACIDADES[rol] || [];
}

// ¿Puede este usuario ver/editar esta olla?
export function puedeVerOlla(usuario, olla) {
  if (!usuario) return false;
  return puede(usuario, 'ollas.ver_todas') || olla.responsable_id === usuario.id;
}

export function puedeEditarOlla(usuario, olla) {
  if (!usuario) return false;
  if (usuario.rol === 'admin' || usuario.rol === 'coordinacion') return true;
  return olla.responsable_id === usuario.id && puede(usuario, 'ollas.propias');
}

export function puedeEditarProyecto(usuario, proyecto) {
  if (!usuario) return false;
  return puede(usuario, 'proyectos.revisar') || proyecto.autor_id === usuario.id;
}
