import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
export function createStore(file){
 if(file!==':memory:')mkdirSync(dirname(file),{recursive:true,mode:0o700});
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, login TEXT NOT NULL, name TEXT NOT NULL, avatar TEXT NOT NULL, created_at INTEGER NOT NULL, last_login_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, token_hash TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS oauth_attempts (state_hash TEXT PRIMARY KEY, github_verifier TEXT NOT NULL, challenge TEXT NOT NULL, flow TEXT NOT NULL, expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS handoffs (code_hash TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, challenge TEXT NOT NULL, expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS api_tokens (token_hash TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS saved (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, repo TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(user_id,repo));
 CREATE INDEX IF NOT EXISTS session_user_idx ON sessions(user_id);
 CREATE INDEX IF NOT EXISTS oauth_expiry_idx ON oauth_attempts(expires_at);
 CREATE INDEX IF NOT EXISTS session_expiry_idx ON sessions(expires_at);
 CREATE INDEX IF NOT EXISTS handoff_expiry_idx ON handoffs(expires_at);
 CREATE INDEX IF NOT EXISTS api_tokens_expiry_idx ON api_tokens(expires_at);`);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const all=(sql,...args)=>db.prepare(sql).all(...args);
 return {db,
  clean(now){for(const table of ['oauth_attempts','handoffs','api_tokens','sessions'])run('DELETE FROM '+table+' WHERE expires_at <= ?',now)},
  user(profile,now){run('INSERT INTO users VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login,name=excluded.name,avatar=excluded.avatar,last_login_at=excluded.last_login_at',profile.id,profile.login,profile.name,profile.avatar,now,now)},
  session(id,userId,tokenHash,expires,now){run('INSERT INTO sessions VALUES (?,?,?,?,?)',id,userId,tokenHash,expires,now)},
  findSession(tokenHash,now){return get('SELECT * FROM sessions WHERE token_hash=? AND expires_at>?',tokenHash,now)},
  attempt(stateHash,verifier,challenge,flow,expires){run('INSERT INTO oauth_attempts VALUES (?,?,?,?,?)',stateHash,verifier,challenge,flow,expires)},
  consumeAttempt(stateHash,now){return get('DELETE FROM oauth_attempts WHERE state_hash=? AND expires_at>? RETURNING *',stateHash,now)},
  handoff(codeHash,sessionId,challenge,expires){run('INSERT INTO handoffs VALUES (?,?,?,?)',codeHash,sessionId,challenge,expires)},
  exchange(codeHash,challenge,tokenHash,expires,now){
   db.exec('BEGIN IMMEDIATE');try{
    const row=get('DELETE FROM handoffs WHERE code_hash=? AND challenge=? AND expires_at>? AND session_id IN (SELECT id FROM sessions WHERE expires_at>?) RETURNING session_id',codeHash,challenge,now,now);
    if(!row){db.exec('ROLLBACK');return false}
    run('INSERT INTO api_tokens VALUES (?,?,?)',tokenHash,row.session_id,expires);db.exec('COMMIT');return true;
   }catch(e){db.exec('ROLLBACK');throw e}
  },
  authenticate(tokenHash,now){return get('SELECT users.id,users.login,users.name,users.avatar,sessions.id AS session_id FROM api_tokens JOIN sessions ON api_tokens.session_id=sessions.id JOIN users ON sessions.user_id=users.id WHERE api_tokens.token_hash=? AND api_tokens.expires_at>? AND sessions.expires_at>?',tokenHash,now,now)},
  listSaved(id){return all('SELECT repo FROM saved WHERE user_id=? ORDER BY created_at DESC,repo',id).map(r=>r.repo)},
  save(id,repo,now){run('INSERT OR IGNORE INTO saved VALUES (?,?,?)',id,repo,now)},
  unsave(id,repo){run('DELETE FROM saved WHERE user_id=? AND repo=?',id,repo)},
  logout(sessionId){run('DELETE FROM sessions WHERE id=?',sessionId)},
  close(){db.close()}
 };
}
