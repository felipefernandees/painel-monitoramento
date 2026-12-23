// Cofre: tudo é cifrado e decifrado aqui, no navegador. O servidor só guarda texto embaralhado.
// A senha gera duas chaves separadas: uma prova quem é (login), a outra abre a chave privada do cofre.
const enc = new TextEncoder(), dec = new TextDecoder();
export const b64 = b => { let s = ''; new Uint8Array(b).forEach(x => s += String.fromCharCode(x)); return btoa(s); };
export const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' }, DIA = 864e5;
export const ITER = 600000;

export async function derivar(senha, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc.encode(senha.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const mestre = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(salt), iterations: iter }, base, 256), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const par = info => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode(info) });
  return { auth: b64(await crypto.subtle.deriveBits(par('monitoramento/login'), mestre, 256)),
    chave: await crypto.subtle.deriveKey(par('monitoramento/cofre'), mestre, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}
export async function criar(senha) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), { auth, chave } = await derivar(senha, salt, ITER);
  const par = await crypto.subtle.generateKey({ ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12)), pk = await crypto.subtle.exportKey('pkcs8', par.privateKey);
  return { chave, corpo: { salt, iter: ITER, auth, pub: b64(await crypto.subtle.exportKey('spki', par.publicKey)), priv_cifra: { iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, pk)) } } };
}
export async function cifrar(pub, obj) {
  const pk = await crypto.subtle.importKey('spki', un64(pub), RSA, false, ['encrypt']);
  const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  return { k: b64(await crypto.subtle.encrypt(RSA, pk, k)), iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(JSON.stringify(obj)))) };
}
export async function decifrar(priv, { k, iv, c }) {
  const aes = await crypto.subtle.importKey('raw', await crypto.subtle.decrypt(RSA, priv, un64(k)), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(iv) }, aes, un64(c))));
}

// A chave aberta fica guardada por 24 h neste navegador, num formato que nem a página consegue ler de volta.
const idb = () => new Promise((ok, ruim) => { const r = indexedDB.open('monitoramento', 1); r.onupgradeneeded = () => r.result.createObjectStore('cofre'); r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error); });
const tx = async (modo, f) => { const d = await idb(); return new Promise((ok, ruim) => { const r = f(d.transaction('cofre', modo).objectStore('cofre')); r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error); }); };
export async function destravar(chave, priv_cifra) {
  const pk = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(priv_cifra.iv) }, chave, un64(priv_cifra.c));
  const priv = await crypto.subtle.importKey('pkcs8', pk, RSA, false, ['decrypt']);
  await tx('readwrite', s => s.put({ priv, ate: Date.now() + DIA }, 'aberto'));
  return priv;
}
export async function aberto() { const a = await tx('readonly', s => s.get('aberto')).catch(() => null); if (a && a.ate > Date.now()) return a.priv; if (a) await travar(); return null; }
export const travar = () => tx('readwrite', s => s.delete('aberto'));
