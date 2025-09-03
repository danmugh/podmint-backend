import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from '../config/database';

async function migrate() {
  try {
    console.log('🔄 Running database migration...');
    
    const sql = readFileSync(
      join(__dirname, '../database/001_initial.sql'),
      'utf8'
    );
    
    await db.query(sql);
    console.log('✅ Migration completed successfully');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

migrate();