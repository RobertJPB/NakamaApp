async function run() {
  const topAnimeId = '42765'
  const res = await fetch(
    `https://kitsu.io/api/edge/castings?filter[media_id]=${topAnimeId}&filter[media_type]=Anime&filter[is_character]=true&include=character`
  )
  const data = await res.json()
  console.log(data.data.length, data.included?.length)
  if (data.included) {
    console.log(data.included.map((c: any) => c.attributes?.canonicalName))
  }
}
run().catch(console.error)
