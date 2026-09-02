async function run() {
  const topAnimeId = '42765'
  const res = await fetch(`https://kitsu.io/api/edge/anime/${topAnimeId}/anime-characters`)
  const data = await res.json()
  console.log(data)
}
run().catch(console.error)
