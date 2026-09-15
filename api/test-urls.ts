import {
  REAL_MERCH,
  DEFAULT_MERCH,
} from './src/application/services/merchandising/providers/MerchandisingImages'
import https from 'https'

const testUrl = (url: string): Promise<number> => {
  return new Promise((resolve) => {
    https
      .get(url, (res) => {
        resolve(res.statusCode || 0)
      })
      .on('error', () => resolve(0))
  })
}

async function run() {
  console.log('Testing DEFAULT_MERCH...')
  for (const [key, url] of Object.entries(DEFAULT_MERCH)) {
    const status = await testUrl(url)
    console.log(`- ${key}: ${status} - ${url}`)
  }

  for (const merch of REAL_MERCH) {
    console.log(`\nTesting ${merch.keywords[0]}...`)
    for (const key of ['figura', 'llavero', 'sudadera', 'camiseta']) {
      const url = (merch as any)[key]
      const status = await testUrl(url)
      console.log(`- ${key}: ${status} - ${url}`)
    }
  }
}

run()
