async function run() {
  const externalId = '11' // AOT
  const res = await fetch(`https://kitsu.io/api/edge/anime/${externalId}/anime-characters?include=character&page[limit]=40`, {
    headers: { Accept: 'application/vnd.api+json' }
  })
  const data = await res.json()
  console.log('Kitsu raw:', Object.keys(data))
  if (data.data) console.log('Data length:', data.data.length)
  if (data.included) console.log('Included length:', data.included.length)
}
run().catch(console.error)
