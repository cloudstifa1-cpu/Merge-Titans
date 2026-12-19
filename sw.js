// Merge Titans offline cache: the game works with no signal once it's been opened.
// Page is fetched fresh when online (so updates arrive), cached copy used when offline.
const C='mt-v5',FILES=['./','index.html','manifest.json','icon.png','art/arena/red-tide-portrait.jpg','art/arena/brinehorn.jpg','art/arena/pixie-glade.jpg','art/arena/black-velvet.jpg','art/arena/doctor-helix.jpg','art/arena/sister-marrow.jpg','art/arena/grim-hallow.jpg','art/arena/lord-crowne.jpg','fonts/orbitron-latin-700-normal.woff2','fonts/orbitron-latin-900-normal.woff2','fonts/unifrakturmaguntia-latin-400-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))));self.clients.claim();});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));});
