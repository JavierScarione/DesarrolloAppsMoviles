export function getAuthErrorMessage(error: any): string {
  const message = String(error?.message || '').toLowerCase()

  if (
    message.includes('invalid login credentials') ||
    message.includes('invalid credentials')
  ) {
    return 'Email o contraseña incorrectos'
  }

  if (
    message.includes('email not confirmed') ||
    message.includes('email_not_confirmed')
  ) {
    return 'Tu email todavía no fue confirmado'
  }

  if (
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('over_request_rate_limit')
  ) {
    return 'Demasiados intentos. Esperá un momento antes de volver a intentar.'
  }

  if (
    message.includes('password') &&
    (
      message.includes('weak') ||
      message.includes('should contain') ||
      message.includes('at least')
    )
  ) {
    return 'La contraseña no cumple con los requisitos'
  }

  if (
    message.includes('already registered') ||
    message.includes('already exists') ||
    message.includes('user_already_exists')
  ) {
    return 'Si el email es válido, vas a recibir instrucciones para continuar'
  }

  if (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('connection')
  ) {
    return 'No se pudo conectar con el servidor. Revisá tu conexión.'
  }

  return 'Ocurrió un error. Intentá nuevamente.'
}