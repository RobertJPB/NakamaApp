import { translateText } from './src/infrastructure/external/kitsu/KitsuService'

async function run() {
  console.log('Testing translateText...')
  const result = await translateText('Hello world, this is a test of the translation API.')
  console.log('Result:', result)
}
run().catch(console.error)
