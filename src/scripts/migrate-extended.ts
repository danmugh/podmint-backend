import { readFileSync } from 'fs';
import { join } from 'path';

import { db } from '../config/database';

async function migrateExtended() {
  try {
    console.log('🔄 Running extended database migration...');
    
    const sql = readFileSync(
      join(__dirname, '../database/002_extended_schema.sql'),
      'utf8'
    );
    
    await db.query(sql);
    console.log('✅ Extended migration completed successfully');
    
  } catch (error) {
    console.error('❌ Extended migration failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

if (require.main === module) {
  migrateExtended();
}