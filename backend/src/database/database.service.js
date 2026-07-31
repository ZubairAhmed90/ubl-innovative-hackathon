const { Injectable } = require('@nestjs/common');
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { seedIfEmpty } = require('./seed');

@Injectable()
class DatabaseService {
  constructor() {
    this.db = null;
  }

  onModuleInit() {
    const dataDir =
      process.env.DATA_DIR && String(process.env.DATA_DIR).trim()
        ? path.resolve(String(process.env.DATA_DIR).trim())
        : path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const dbPath = path.join(dataDir, 'hisaabai.sqlite');
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('busy_timeout = 5000');

    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema not found at ${schemaPath}`);
    }
    const schema = fs.readFileSync(schemaPath, 'utf8');
    this.db.exec(schema);
    this.migrate();
    seedIfEmpty(this.db);
  }

  migrate() {
    const cols = this.db.prepare('PRAGMA table_info(users)').all();
    const names = cols.map((c) => c.name);
    if (!names.includes('search_radius_meters')) {
      this.db.exec(
        'ALTER TABLE users ADD COLUMN search_radius_meters INTEGER NOT NULL DEFAULT 2000'
      );
    }
    if (!names.includes('email')) {
      this.db.exec('ALTER TABLE users ADD COLUMN email TEXT');
    }
  }

  getDb() {
    return this.db;
  }

  query(sql, params = []) {
    return this.db.prepare(sql).all(params);
  }

  get(sql, params = []) {
    return this.db.prepare(sql).get(params);
  }

  run(sql, params = []) {
    return this.db.prepare(sql).run(params);
  }
}

module.exports = { DatabaseService };
