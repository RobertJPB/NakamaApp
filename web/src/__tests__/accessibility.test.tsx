import { render } from '@testing-library/react'
import { axe } from 'vitest-axe'
import * as matchers from 'vitest-axe/matchers'
import { expect, test, describe } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CompartirTierListModal } from '../features/tierlist/components/CompartirTierListModal'

expect.extend(matchers)

describe('Accesibilidad: CompartirTierListModal', () => {
  test('no debe tener violaciones de accesibilidad', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CompartirTierListModal isOpen={true} onClose={() => {}} imageSrc="" />
        </MemoryRouter>
      </QueryClientProvider>
    )
    const results = await axe(container)
    // @ts-expect-error type missing
    expect(results).toHaveNoViolations()
  })
})
