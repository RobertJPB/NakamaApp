async function run() {
  const text = 'Yuji Itadori is a boy with tremendous physical strength.'
  const res = await fetch(`https://lingva.ml/api/v1/en/es/${encodeURIComponent(text)}`)
  console.log(res.status)
  if (res.ok) {
    const data = await res.json()
    console.log(data)
  }
}
run().catch(console.error)
