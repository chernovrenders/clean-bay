// The Update button: in the installed app it brings the new files from the game's own page, in the browser it renews the saved copy.
export const VERSION = '25';
const HOME = 'https://chernovrenders.github.io/clean-bay/',
  C = () => window.Capacitor,
  native = () => !!C()?.isNativePlatform?.() && !!C()?.nativePromise,
  web = () => /github\.io$/.test(location.hostname);
export const canUpdate = () => native() || web();
const call = (m, o = {}) => C().nativePromise('CapacitorUpdater', m, o);
// tells the app that this version started well, otherwise it goes back to the previous one
export const started = () => {
  if (native()) call('notifyAppReady').catch(() => 0);
};
export async function look() {
  const r = await fetch(HOME + 'version.json?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
export async function update(say, before) {
  say('Checking…');
  let j;
  try {
    j = await look();
  } catch {
    return say('No internet. Try again later');
  }
  if (+j.v <= +VERSION) return say('You have the newest version');
  if (native()) {
    try {
      say(`Downloading version ${j.v}…`);
      const b = await call('download', { url: HOME + j.zip, version: j.v, checksum: j.sum });
      say('Installing…');
      before();
      await call('set', { id: b.id });
    } catch (e) {
      console.error('update', e);
      say('Could not download. Try again');
    }
    return;
  }
  try {
    say(`Downloading version ${j.v}…`);
    const r = await navigator.serviceWorker.getRegistration();
    await new Promise((ok, no) => {
      const t = setTimeout(no, 90000);
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          clearTimeout(t);
          ok();
        },
        { once: true },
      );
      r.update().then(() => {
        if (!r.installing && !r.waiting && r.active) setTimeout(ok, 1500);
      }, no);
    });
    before();
    location.reload();
  } catch {
    say('Could not download. Try again');
  }
}
