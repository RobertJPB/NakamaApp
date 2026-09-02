async function run() {
  const malId = '40748'
  const jikanRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}/characters`)
  if (jikanRes.ok) {
    const jikanData = (await jikanRes.json()) as any
    const jikanChars = (jikanData.data || [])
      .filter(
        (entry: any) =>
          entry.character?.images?.webp?.image_url ||
          entry.character?.images?.jpg?.image_url
      )
      .slice(0, 40)
    console.log('Jikan characters count:', jikanChars.length)
    console.log(jikanChars.slice(0, 5).map((e: any) => e.character.name))
  } else {
    console.log('Jikan failed:', jikanRes.status)
  }
}
run().catch(console.error)
