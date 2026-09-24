import https from 'https'
import fs from 'fs'
import path from 'path'

const downloadFile = (url: string, dest: string) => {
  return new Promise<void>((resolve, reject) => {
    const file = fs.createWriteStream(dest)
    https
      .get(url, (response) => {
        // Handle redirects (Unsplash source URLs redirect)
        if (response.statusCode === 301 || response.statusCode === 302) {
          https
            .get(response.headers.location!, (res) => {
              res.pipe(file)
              file.on('finish', () => {
                file.close()
                resolve()
              })
            })
            .on('error', reject)
        } else {
          response.pipe(file)
          file.on('finish', () => {
            file.close()
            resolve()
          })
        }
      })
      .on('error', reject)
  })
}

const run = async () => {
  const merchDir = path.resolve(__dirname, '../web/public/merch')
  if (!fs.existsSync(merchDir)) {
    fs.mkdirSync(merchDir, { recursive: true })
  }

  console.log('Downloading category images...')

  // Figura (A cool anime style figure/Nendoroid shot)
  await downloadFile(
    'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=600&q=80',
    path.join(merchDir, 'categoria_figura.jpg')
  )
  console.log('Figura downloaded.')

  // Ropa (A cool streetwear/apparel shot)
  await downloadFile(
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80',
    path.join(merchDir, 'categoria_ropa.jpg')
  )
  console.log('Ropa downloaded.')

  console.log('Done.')
}

run()
