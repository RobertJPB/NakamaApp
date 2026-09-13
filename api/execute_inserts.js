const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function run() {
  console.log('Connected to DB via Prisma');

  const files = [
    'C:\\Users\\Administrador\\Desktop\\nakamacsv\\Supabase Snippet Untitled query (7).csv',
    'C:\\Users\\Administrador\\Desktop\\nakamacsv\\Supabase Snippet Untitled query (8).csv'
  ];

  for (const f of files) {
    if (!fs.existsSync(f)) {
      console.log('Skipping', f, 'not found');
      continue;
    }
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    let queries = 0;
    for (let line of lines) {
      if (line.trim() === '' || line.startsWith('query') || line.startsWith('\"query\"')) continue;
      
      let q = line.trim();
      if (q.startsWith('\"') && q.endsWith('\"')) {
        q = q.slice(1, -1);
      }
      
      q = q.replace(/\"\"/g, '\"');

      try {
        await prisma.$executeRawUnsafe(q);
        queries++;
      } catch (err) {
        console.error('Error with query:', q.substring(0, 50), err.message);
      }
    }
    console.log('Executed', queries, 'queries from', f);
  }
}

run()
  .then(() => process.exit(0))
  .catch(e => { console.error(e); process.exit(1); });
