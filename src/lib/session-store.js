import session from 'express-session';
import { db } from '../db.js';

// Хранилище сессий в SQLite на встроенном node:sqlite (без внешних нативных модулей).
class SqliteSessionStore extends session.Store {
  constructor() {
    super();
    this.getStmt = db.prepare('SELECT data FROM sessions WHERE sid = ? AND expires_at > ?');
    this.setStmt = db.prepare(
      'INSERT INTO sessions(sid, data, expires_at) VALUES(?, ?, ?) ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at'
    );
    this.delStmt = db.prepare('DELETE FROM sessions WHERE sid = ?');
    this.pruneStmt = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
    this.pruneTimer = setInterval(() => {
      try { this.pruneStmt.run(Date.now()); } catch { /* ignore */ }
    }, 10 * 60 * 1000);
    this.pruneTimer.unref?.();
  }

  get(sid, cb) {
    try {
      const row = this.getStmt.get(sid, Date.now());
      cb(null, row ? JSON.parse(row.data) : null);
    } catch (err) { cb(err); }
  }

  set(sid, sess, cb) {
    try {
      const maxAge = sess?.cookie?.maxAge ?? 8 * 60 * 60 * 1000;
      this.setStmt.run(sid, JSON.stringify(sess), Date.now() + maxAge);
      cb?.(null);
    } catch (err) { cb?.(err); }
  }

  destroy(sid, cb) {
    try { this.delStmt.run(sid); cb?.(null); }
    catch (err) { cb?.(err); }
  }

  touch(sid, sess, cb) {
    this.set(sid, sess, cb);
  }
}

export function createSessionStore() {
  return new SqliteSessionStore();
}
