'use strict';
// Finds the skills and MCP servers that `claude -p` sees for agents (for permissions and for the `cli.js tools` command).
const fs = require('fs');
const path = require('path');
const os = require('os');

function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }
function skillName(file, dir) {
  try { const m = fs.readFileSync(file, 'utf8').slice(0, 1500).match(/^name:\s*["']?([^\n"']+)/m); if (m) return m[1].trim(); } catch (e) {}
  return path.basename(dir);
}
function skillsIn(dir, where, out) {
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  ents.forEach(e => {
    if (!(e.isDirectory() || e.isSymbolicLink()) || e.name.startsWith('_') || e.name.startsWith('.')) return;
    const d = path.join(dir, e.name), f = path.join(d, 'SKILL.md');
    if (fs.existsSync(f)) out.push({ name: skillName(f, d), where });
  });
}
function pluginSkills(base, out) {
  let seen = 0;
  (function walk(d, depth) {
    if (depth > 7 || seen++ > 4000) return;
    let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    ents.forEach(e => {
      if (!e.isDirectory() || e.name === 'node_modules' || e.name === '.git') return;
      const p = path.join(d, e.name);
      if (e.name === 'skills') skillsIn(p, 'plugin', out); else walk(p, depth + 1);
    });
  })(base, 0);
}

function discover(root) {
  const home = os.homedir(), skills = [], mcp = [];
  skillsIn(path.join(home, '.claude', 'skills'), 'yours (~/.claude/skills)', skills);
  skillsIn(path.join(root, '.claude', 'skills'), 'project (.claude/skills)', skills);
  skillsIn(path.join(root, 'skills'), 'project (skills/)', skills);
  pluginSkills(path.join(home, '.claude', 'plugins'), skills);
  const addMcp = (obj, where) => Object.keys(obj || {}).forEach(n => { if (!mcp.find(m => m.name === n)) mcp.push({ name: n, where }); });
  const pj = readJson(path.join(root, '.mcp.json')); if (pj) addMcp(pj.mcpServers, 'project (.mcp.json)');
  const cj = readJson(path.join(home, '.claude.json'));
  if (cj) { addMcp(cj.mcpServers, 'yours (user)'); addMcp(cj.projects && cj.projects[root] && cj.projects[root].mcpServers, 'project (local)'); }
  const seen = new Set(), uniq = skills.filter(s => (seen.has(s.name) ? false : (seen.add(s.name), true)));
  return { skills: uniq, mcp };
}

// permissions for --allowedTools
const BASE = 'Bash,Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Skill';
// Google Drive connector (claude.ai connector): safe tools only. share_file, trash_file, update_file are NOT allowed in unattended runs.
const DRIVE_SAFE = ['search_files', 'list_recent_files', 'get_file_metadata', 'read_file_content', 'download_file_content', 'create_file', 'copy_file', 'list_file_revisions', 'get_file_permissions', 'list_shared_drives', 'get_shared_drive_metadata'];
const DRIVE_TOOLS = ['mcp__claude_ai_Google_Drive__', 'mcp__Google_Drive__'].flatMap(p => DRIVE_SAFE.map(t => p + t));
// HeyGen remote MCP (owner, 2026-12-05): ONLY these tools are allowed in unattended runs. NOT allowed: cancel_subscription, delete_*, publish_*, social posts, voice or avatar cloning, digital twins, batch jobs.
const HEYGEN_SAFE = ['find_skill', 'get_account_info', 'list_avatar_groups', 'list_avatar_looks', 'get_avatar_look', 'list_voices', 'list_voice_languages', 'create_video_from_avatar', 'get_video', 'list_videos', 'lookup_videos'];
const HEYGEN_TOOLS = HEYGEN_SAFE.map(t => 'mcp__heygen__' + t);
function allowed(root, extra) {
  const base = (process.env.OFFICE_ALLOWED_TOOLS || BASE).split(',').map(s => s.trim()).filter(Boolean);
  const mcp = discover(root).mcp.filter(m => m.name !== 'heygen').map(m => 'mcp__' + m.name.replace(/[^A-Za-z0-9_-]/g, '_'));
  return [...new Set([...base, ...mcp, ...DRIVE_TOOLS, ...HEYGEN_TOOLS, ...(extra || [])])];
}
module.exports = { discover, allowed, BASE, DRIVE_SAFE };
