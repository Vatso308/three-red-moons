// Always asks for the newest build number first, so a browser never mixes old saved files with new ones.
const get = async () => (await fetch('data/build.json?t=' + Date.now(), { cache: 'no-store' })).json();
const { build } = await get(), css = document.querySelector('link[rel=stylesheet]');
if (!css.href.endsWith('?v=' + build)) css.href = 'css/style.css?v=' + build;
document.querySelector('#built').textContent = `Updated ${new Date(build * 1000).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.`;
await import(`./app.js?v=${build}`);
// A tab left open picks up an update the next time the player moves to another page.
let asked = Date.now(), old = false;
const look = async () => { if (old || Date.now() - asked < 30000) return; asked = Date.now(); try { old = (await get()).build !== build; } catch { /* offline */ } };
addEventListener('visibilitychange', look); addEventListener('focus', look);
addEventListener('hashchange', async () => { await look(); if (old) location.reload(); });
