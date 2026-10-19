/**
 * Test helpers para instanciar mocks y entidades tipadas en pruebas unitarias.
 * Evita el uso de 'as never' o 'as any' y asegura chequeo de tipos sobre los miembros definidos.
 */

export function createMock<T>(overrides: Partial<T> = {}): T {
  return overrides as T
}

export function mockEntity<T>(fields: Partial<T>): T {
  return fields as T
}
