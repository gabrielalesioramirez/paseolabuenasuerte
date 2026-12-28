// Cierre de sesión del panel por inactividad. La última actividad se guarda en el navegador,
// así cuenta para todas las pestañas y también si se cerró el navegador y se vuelve más tarde.
export const LIMITE_INACTIVIDAD = 20 * 60_000;
const CLAVE = "lbs-admin-actividad";

export const marcarActividad = () => localStorage.setItem(CLAVE, String(Date.now()));
export const ultimaActividad = () => Number(localStorage.getItem(CLAVE)) || 0;
