import https from 'https'
import fs from 'fs'
import path from 'path'

const downloadFile = (url: string, dest: string) => {
  return new Promise<void>((resolve, reject) => {
    const file = fs.createWriteStream(dest)
    https
      .get(url, (response) => {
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
  // Figura: Hatsune Miku
  await downloadFile(
    'https://images.unsplash.com/photo-1626253038923-a81ea7f0f0f9?w=600&q=80',
    path.join(merchDir, 'categoria_figura.jpg')
  )
  // Ropa: Techwear oscuro
  await downloadFile(
    'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80',
    path.join(merchDir, 'categoria_ropa.jpg')
  )
  console.log('Done downloading better images')
}

run()
