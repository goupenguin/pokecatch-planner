// Only the package can designate a pairing server. A URL fragment can carry
// a code, never a server address. The public package has no such server.
(()=>{
  const api=globalThis.browser||globalThis.chrome;
  const m=api?.runtime?.getManifest?.()||{};
  const pattern=/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\/pcp-sync\/v1\/\*$/i;
  const relay=(m.host_permissions||m.permissions||[]).find(u=>pattern.test(u)&&!/[.]invalid\//i.test(u))?.slice(0,-1)||'';
  const repo=v=>typeof v==='string'&&/^(?!example\/)[A-Za-z0-9][A-Za-z0-9-]{0,38}\/(?!\.{1,2}$)[A-Za-z0-9_.-]{1,100}$/i.test(v);
  const code=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{24,80}$/.test(v);
  const token=v=>typeof v==='string'&&/^(github_pat_|ghp_)[A-Za-z0-9_]{20,240}$/.test(v);
  const linked=c=>!!c&&(c.relay?!!relay&&code(c.relay):
    repo(c.repo)&&Number.isSafeInteger(c.repoId)&&c.repoId>0&&token(c.token)&&/^[\p{L}\p{N}_-]{1,24}$/u.test(c.name||''));
  globalThis.PCP_SYNC_TARGETS=Object.freeze({relay,repo,code,token,linked});
})();
