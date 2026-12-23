import {useState} from 'react';
import {html} from './html.js';
import {api} from './api.js';
import {aberto, derivar, destravar, cifrar, decifrar} from './cofre.js';

export function Credenciais({peca, cofre, avisa}){
  const {livre,setLivre,creds,recarrega}=cofre, lista=creds.filter(c=>c.peca===peca);
  const [senha,setSenha]=useState(''), [err,setErr]=useState(''), [novo,setNovo]=useState(null), [vista,setVista]=useState(null), [indo,setIndo]=useState(false);
  const tenta = async f => { setErr(''); setIndo(true); try{ await f(); }catch(x){ setErr(x.message||'Não deu certo.'); } setIndo(false); };
  const abre = e => { e.preventDefault(); tenta(async()=>{ const k=await api.get('chave'); const {chave}=await derivar(senha,k.salt,k.iter);
    await destravar(chave,k.priv_cifra).catch(()=>{ throw new Error('Senha errada.'); }); setSenha(''); setLivre(true); }); };
  const le = async c => { const p=await aberto(); if(!p){ setLivre(false); throw new Error('O cofre travou. Digite a senha de novo.'); } return decifrar(p,c.cifra); };
  const copia = (c,campo) => tenta(async()=>{ const v=(await le(c))[campo]; await navigator.clipboard.writeText(v); avisa(campo==='usuario'?'Usuário copiado':'Senha copiada'); });
  const salva = e => { e.preventDefault(); tenta(async()=>{ const {pub}=await api.get('chave');
    await api.post('credenciais',{peca,rotulo:novo.rotulo.trim(),link:novo.link.trim(),cifra:await cifrar(pub,{usuario:novo.usuario,valor:novo.valor})}); setNovo(null); await recarrega(); avisa('Guardada no cofre'); }); };
  const campo = k => ({value:novo[k],onInput:e=>setNovo({...novo,[k]:e.target.value}),autocomplete:'off'});
  if(!livre) return html`<form class="trava" onSubmit=${abre}><b>Cofre travado</b><p>${lista.length===1?'1 credencial guardada aqui.':lista.length+' credenciais guardadas aqui.'} Destrava uma vez e fica aberto por 24 horas neste computador.</p>
    <div class="form-c"><input type="password" placeholder="Sua senha" value=${senha} onInput=${e=>setSenha(e.target.value)} autocomplete="current-password"/>${err && html`<div class="err" role="alert">${err}</div>`}<button class="bt" disabled=${indo||!senha}>${indo?'Abrindo...':'Destravar'}</button></div></form>`;
  return html`<div>
    ${lista.map(c=>html`<div key=${c.id}><div class="cred"><div style=${{minWidth:0}}>${c.rotulo}${c.link && html`<small><a href=${/^https?:/.test(c.link)?c.link:'https://'+c.link} target="_blank" rel="noreferrer">${c.link.replace(/^https?:\/\//,'').slice(0,34)}</a></small>`}</div>
      <div class="ac"><button onClick=${()=>copia(c,'valor')}>Copiar</button><button onClick=${()=>vista?.id===c.id?setVista(null):tenta(async()=>setVista({id:c.id,...await le(c)}))}>${vista?.id===c.id?'Fechar':'Ver'}</button></div></div>
      ${vista?.id===c.id && html`<div class="form-c" style=${{margin:'4px 0 12px'}}>${vista.usuario && html`<div><small class="nota">Usuário</small><div class="aberta cred-t">${vista.usuario}</div></div>`}<div><small class="nota">Valor</small><div class="cred" style=${{border:0,padding:0}}><div class="aberta">${vista.valor}</div></div></div>
        <div class="cred" style=${{border:0,padding:0}}><div class="ac">${vista.usuario && html`<button onClick=${()=>copia(c,'usuario')}>Copiar usuário</button>`}<button class="perigo" onClick=${()=>confirm('Apagar "'+c.rotulo+'" do cofre? Não tem volta.')&&tenta(async()=>{ await api.del('credenciais/'+c.id); setVista(null); await recarrega(); })}>Apagar</button></div></div></div>`}</div>`)}
    ${!lista.length && !novo && html`<div class="nota">Nada guardado nesta peça ainda.</div>`}
    ${err && html`<div class="err" role="alert" style=${{marginTop:10}}>${err}</div>`}
    ${novo? html`<form class="form-c" onSubmit=${salva}><input placeholder="O que é (ex.: Login do painel)" ...${campo('rotulo')} autoFocus/><input placeholder="Usuário ou e-mail (se tiver)" ...${campo('usuario')}/><input type="password" placeholder="Senha ou chave" ...${campo('valor')} autocomplete="new-password"/><input placeholder="Link de onde usa (se tiver)" ...${campo('link')}/>
      <div style=${{display:'flex',gap:7}}><button class="bt" disabled=${indo||!novo.rotulo.trim()||!novo.valor}>Guardar</button><button type="button" class="bt leve" onClick=${()=>setNovo(null)}>Cancelar</button></div></form>`
    : html`<button class="bt leve" style=${{marginTop:14,width:'100%'}} onClick=${()=>setNovo({rotulo:'',usuario:'',valor:'',link:''})}>Guardar credencial</button>`}
    <div class="nota">Cifrada neste computador antes de sair daqui. O valor nunca vai no arquivo exportado.</div></div>`; }
