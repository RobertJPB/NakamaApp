import { render } from '@testing-library/react'
import { axe } from 'vitest-axe'
import * as matchers from 'vitest-axe/matchers'
import { expect, test, describe } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { CompartirTierListModal } from '../features/tierlist/components/CompartirTierListModal'

expect.extend(matchers)

describe('Accesibilidad: CompartirTierListModal', () => {
  test('no debe tener violaciones de accesibilidad', async () => {
    const { container } = render(
      <MemoryRouter>
        <CompartirTierListModal isOpen={true} onClose={() => {}} imageSrc="" />
      </MemoryRouter>
    )
    const results = await axe(container)
    // @ts-expect-error type missing
    expect(results).toHaveNoViolations()
  })
})
