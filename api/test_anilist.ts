async function run() {
  const query = `
    query ($search: String) {
      Media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        id
        title {
          romaji
        }
        characters(page: 1, perPage: 30, sort: [ROLE, RELEVANCE, ID]) {
          edges {
            role
            node {
              id
              name {
                full
              }
              image {
                large
              }
            }
          }
        }
      }
    }
  `
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      query,
      variables: { search: 'jujutsu kaisen' }
    })
  })
  
  const data = await res.json()
  if (data.errors) {
    console.error('Errors:', data.errors)
    return
  }
  
  const anime = data.data.Media
  console.log('Anime:', anime.title.romaji)
  const characters = anime.characters.edges.map((e: any) => e.node.name.full)
  console.log('Characters count:', characters.length)
  console.log(characters.slice(0, 10))
}
run().catch(console.error)
