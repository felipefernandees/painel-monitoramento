import {useState} from 'react';
import {html} from './html.js';
import {api} from './api.js';
import {criar, derivar, destravar} from './cofre.js';

export function Entrada({estado, entrou}){
  const primeiro = !estado.configurado;
  const [codigo,setCodigo]=useState(new URLSearchParams(location.hash.slice(1)).get('codigo')||''), [s1,setS1]=useState(''), [s2,setS2]=useState(''), [err,setErr]=useState(''), [indo,setIndo]=useState(false);
  const envia = async e => { e.preventDefault(); setErr('');
    if(primeiro && s1.length<12) return setErr('Use pelo menos 12 caracteres.');
    if(primeiro && s1!==s2) return setErr('As duas senhas estão diferentes.');
    setIndo(true);
    try{
      if(primeiro){ const {chave,corpo}=await criar(s1); await api.post('criar',{codigo:codigo.trim(),...corpo}); await destravar(chave,corpo.priv_cifra); history.replaceState(null,'','/'); }
      else { const {auth,chave}=await derivar(s1,estado.salt,estado.iter); await api.post('login',{auth}); const k=await api.get('chave'); await destravar(chave,k.priv_cifra); }
      entrou();
    }catch(x){ setErr(x.message); setIndo(false); } };
  return html`<div class="entrada"><form onSubmit=${envia}>
    <img src="/logos/logo.svg" alt=""/><h1>Monitoramento</h1>
    <p>${primeiro? 'Crie a senha do painel. Ela também abre o cofre e não tem como recuperar, então anote num lugar seguro.' : 'Sua senha entra no painel e abre o cofre por 24 horas.'}</p>
    ${primeiro && html`<input placeholder="Código de primeiro acesso" value=${codigo} onInput=${e=>setCodigo(e.target.value)} autocomplete="off"/>`}
    <input type="password" placeholder="Senha" value=${s1} onInput=${e=>setS1(e.target.value)} autocomplete=${primeiro?'new-password':'current-password'} autoFocus/>
    ${primeiro && html`<input type="password" placeholder="Repita a senha" value=${s2} onInput=${e=>setS2(e.target.value)} autocomplete="new-password"/>`}
    ${err && html`<div class="err" role="alert">${err}</div>`}
    <button class="bt" disabled=${indo||!s1}>${indo?'Abrindo...':primeiro?'Criar acesso':'Entrar'}</button>
  </form></div>`; }
