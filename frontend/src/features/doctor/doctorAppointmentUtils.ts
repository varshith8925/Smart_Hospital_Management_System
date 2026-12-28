export function getPatientIdIfAvailable(value: unknown): number | null {
  if (typeof value !== 'object' || value === null || !('patientId' in value)) {
    return null
  }
  return typeof value.patientId === 'number' &&
    Number.isSafeInteger(value.patientId) &&
    value.patientId > 0
    ? value.patientId
    : null
}
