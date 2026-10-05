import { execSync } from 'child_process'
try {
  const result = execSync('rg "\\bany\\b" api/src -c').toString()
  console.log(result)
} catch(e) {
  console.log("no ripgrep")
}
