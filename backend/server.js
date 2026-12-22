const fs = require('fs');
const path = require('path');
const app = require('./app');
const db = require('./db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const schemaPath = path.join(__dirname, 'db', 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await db.query(sql);
    console.log('Database connected and tables ready.');
  } catch (err) {
    console.error('Database connection failed:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
