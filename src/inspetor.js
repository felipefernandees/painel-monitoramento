import {useState, useRef, useEffect} from 'react';
import {html} from './html.js';
import {Tile, Ico, P} from './icones.js';
import {corBarra} from './pecas.js';
import {Credenciais} from './credenciais.js';
import {DONO, TIPOS, ST, FAZ, encaixes, falta, hospedeiro} from './tipos.js';

export function Segmentado({op,val,set,estilo}){
  const ref=useRef(), [pill,setPill]=useState({});
  const ops=op.map(o=>o[1]).join();
  useEffect(()=>{ const mede=()=>{ const b=ref.current?.querySelector('button.on'); if(b) setPill({left:b.offsetLeft,width:b.offsetWidth}); }; mede(); const o=new ResizeObserver(mede); o.observe(ref.current); return ()=>o.disconnect(); },[val,ops]);
  return html`<div class="trilho" ref=${ref} style=${estilo}><span class="pill" style=${pill}></span>
    ${op.map(([k,t,cor])=>html`<button key=${k} class=${val===k?'on':''} onClick=${()=>set(k)}>${cor&&html`<i style=${{background:cor}}></i>`}${t}</button>`)}</div>`; }

const semHttp = u => (u||'').replace(/^https?:\/\//,'');
export function Inspetor({node,nodes,edges,muda,mudaEdge,apagaEdge,apaga,selecionar,fechar,cofre,avisa}){
  const [aba,setAba]=useState('det'); const d=node?.data;
  useEffect(()=>setAba(d?.tipo==='ferramenta'?'enc':'det'),[node?.id]);
  if(!node) return html`<div class="insp"></div>`;
  const m=(k,v)=>muda(node.id,{[k]:v});
  const by=Object.fromEntries(nodes.map(n=>[n.id,n])), cons=edges.filter(e=>(e.source===node.id||e.target===node.id)&&by[e.source]&&by[e.target]);
  const host=hospedeiro(node.id,edges,by), bancos=cons.filter(e=>!e.data?.host).map(e=>by[e.source===node.id?e.target:e.source]).filter(o=>o.data.tipo==='banco');
  const st=ST[d.status]||ST['no ar'], pct=d.q?d.q[1]/d.q[2]:0, temPlano=!['maquina','local','sistema'].includes(d.tipo);
  const enc=encaixes(node,nodes), ferr=d.tipo==='ferramenta', ncred=cofre.creds.filter(c=>c.peca===node.id).length;
  const marca=f=>m('faz',(d.faz||[]).includes(f)?d.faz.filter(x=>x!==f):[...(d.faz||[]),f]);
  const num=v=>v===''?null:Number(v.replace(',','.'));
  return html`<div class="insp vis">
    <div class="cab"><${Tile} ic=${d.ic} tipo=${d.tipo} s=${48}/>
      <div style=${{flex:1,minWidth:0}}><input class="nm" aria-label="Nome" value=${d.n} onInput=${e=>m('n',e.target.value)}/><div class="tp">${TIPOS[d.tipo]}${d.tec?' · '+d.tec:''}</div></div>
      <button class="x lixo" aria-label="Apagar do mapa" title="Apagar do mapa (Backspace)" onClick=${()=>apaga(node.id)}><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.2h11M6.2 4V2.6h3.6V4M4 4.4l.6 9h6.8l.6-9M6.8 7v3.8M9.2 7v3.8"/></svg></button>
      <button class="x" aria-label="Fechar" onClick=${fechar}>✕</button></div>
    <textarea rows="2" aria-label="Descrição" placeholder="Escreva o que é..." value=${d.desc||''} onInput=${e=>m('desc',e.target.value)}></textarea>
    <div class="abas"><${Segmentado} val=${aba} set=${setAba} op=${[...(ferr?[['enc','Encaixe']]:[]),['det','Detalhes'],['con','Ligações'],['cred','Cofre'+(ncred?' · '+ncred:'')]]} estilo=${{display:'flex'}}/></div>
    <div class="corpo">
    ${aba==='enc' && html`<div>
      ${d.alerta && html`<div class=${'alerta '+d.alerta[1]}>${d.alerta[0]}</div>`}
      <div class="h5">O que ela faz</div><div class="marcas">${Object.entries(FAZ).map(([k,t])=>html`<button key=${k} class=${(d.faz||[]).includes(k)?'on':''} onClick=${()=>marca(k)}>${t}</button>`)}</div>
      <div class="h5">${enc.length? 'Quem já faz isso hoje · '+enc.length : (d.faz||[]).length? 'Ninguém faz isso hoje' : 'Marque acima pra ver onde ela encaixa'}</div>
      ${enc.map(x=>html`<div class="con" key=${x.id} onClick=${()=>selecionar(x.id)}><${Tile} ic=${x.o.data.ic} tipo=${x.o.data.tipo} s=${22}/><span class="n">${x.o.data.n}</span><em>${x.c.length===1?FAZ[x.c[0]]:x.c.length+' em comum'}</em></div>`)}
      ${(d.faz||[]).length>0 && !enc.length && html`<div class="nota">É um espaço vazio na sua estrutura: ela entra sem substituir nada.</div>`}
      <div class="h5">Sua decisão</div>
      <select class="pill-st" value=${d.decisao||'teste'} onChange=${e=>m('decisao',e.target.value)} style=${{background:'rgba(175,82,222,.12)',color:'#7a35a0'}}><option value="teste">Ainda testando</option><option value="soma">Entra junto com o que tem</option><option value="troca">Substitui o que tem</option><option value="nao">Não vou usar</option></select>
      <div class="form-c" style=${{marginTop:10}}><textarea rows="3" placeholder="Por quê? Pra que caso de uso?" value=${d.porque||''} onInput=${e=>m('porque',e.target.value)}></textarea></div>
    </div>`}
    ${aba==='det' && html`<div>
      ${temPlano && html`<div class="custo"><div><div style=${{color:'var(--muted)',fontSize:12}}>Plano</div><input class="pl" placeholder="A conferir" value=${d.plano||''} onInput=${e=>m('plano',e.target.value)}/></div>
        <div><select aria-label="Moeda" value=${d.moeda||'USD'} onChange=${e=>m('moeda',e.target.value)}><option value="USD">US$</option><option value="BRL">R$</option></select><input class="vl" aria-label="Custo por mês" inputMode="decimal" placeholder="?" value=${d.custo??''} onInput=${e=>{ const v=num(e.target.value); if(v===null||!isNaN(v)) m('custo',v); }}/><small style=${{color:'var(--muted)'}}>/mês</small></div></div>`}
      ${d.alerta && html`<div class=${'alerta '+d.alerta[1]}>${d.alerta[0]}</div>`}
      ${d.q && html`<div class="q"><div class="l"><b>${d.q[0]}</b><span>${d.q[1].toLocaleString('pt-BR')} de ${d.q[2].toLocaleString('pt-BR')} ${d.q[3]} · ${Math.round(pct*100)}%</span></div><div class="t"><b style=${{width:Math.min(100,Math.max(pct*100,2))+'%',background:corBarra(pct)}}></b></div></div>`}
      <div class="kv"><span>Status</span><span><select value=${d.status} onChange=${e=>m('status',e.target.value)} class="pill-st" style=${{background:st[1]+'1f',color:st[1]==='#8e8e93'?'#636366':st[1]}}>${Object.entries(ST).map(([k,[t]])=>html`<option key=${k} value=${k}>${t}</option>`)}</select></span></div>
      <div class="kv"><span>Frente</span><span class="donos-ed">${Object.entries(DONO).map(([k,o])=>{ const on=d.g.includes(k); return html`<button key=${k} aria-pressed=${on} style=${on?{background:o.cor+'1f',color:o.cor}:null} onClick=${()=>m('g',on?d.g.filter(x=>x!==k):[...d.g,k])}>${o.t}</button>`; })}</span></div>
      ${d.tipo==='sistema' && html`<div class="kv"><span>Hospedado em</span><span>${host? html`<a onClick=${()=>selecionar(host.id)}>${host.data.n}</a>`:'Não informado'}</span></div>`}
      ${bancos.length>0 && d.tipo!=='banco' && html`<div class="kv"><span>Banco</span><span>${bancos.map(b=>html`<a key=${b.id} onClick=${()=>selecionar(b.id)}>${b.data.n}</a>`)}</span></div>`}
      <div class="kv"><span>Link</span><span style=${{display:'flex',alignItems:'center'}}><input class="campo" placeholder="endereço" value=${d.url||''} onInput=${e=>m('url',e.target.value)}/>${d.url && html`<a href=${'https://'+semHttp(d.url)} target="_blank" rel="noreferrer" style=${{flex:'none',margin:0}}>Abrir</a>`}</span></div>
      ${(d.tipo==='sistema'||d.git) && html`<div class="kv"><span>GitHub</span><span style=${{display:'flex',alignItems:'center'}}><input class="campo" placeholder="sem repositório" value=${d.git||''} onInput=${e=>m('git',e.target.value.replace(/^https?:\/\/github\.com\//,''))}/>${/^[\w.-]+\/[\w.-]+/.test(d.git||'') && html`<a href=${'https://github.com/'+d.git.match(/^[\w.-]+\/[\w.-]+/)[0]} target="_blank" rel="noreferrer" style=${{flex:'none',margin:0}}>Abrir</a>`}</span></div>`}
      <div class="kv"><span>Tecnologia</span><input class="campo" placeholder="opcional" value=${d.tec||''} onInput=${e=>m('tec',e.target.value)}/></div>
      ${(!d.ic||d.ic.startsWith('site:')) && html`<div class="kv"><span>Logo do site</span><input class="campo" placeholder="ex.: openbot.app" value=${d.ic?d.ic.slice(5):''} onInput=${e=>{ const v=semHttp(e.target.value).replace(/\/.*/,'').trim(); m('ic',v?'site:'+v:undefined); }}/></div>`}
      ${d.q?.[4] && html`<div class="nota">Uso lido direto na conta em ${d.q[4]}.</div>`}${falta(d).length>0 && html`<div class="nota">Falta preencher: ${falta(d).join(' e ')}.</div>`}
    </div>`}
    ${aba==='con' && html`<div>${cons.length===0 && html`<div class="nota">Nenhuma ligação ainda. Puxe uma linha das bolinhas azuis da peça.</div>`}
      ${cons.map(e=>{ const sai=e.source===node.id, o=by[sai?e.target:e.source];
        return html`<div class="con" key=${e.id}><span class="seta">${sai?'→':'←'}</span><${Tile} ic=${o.data.ic} tipo=${o.data.tipo} s=${20}/><span class="n" onClick=${()=>selecionar(o.id)}>${o.data.n}</span><input placeholder="o que faz" value=${e.data?.r||''} onInput=${x=>mudaEdge(e.id,x.target.value)}/><button class="tira" aria-label="Tirar ligação" onClick=${()=>apagaEdge(e.id)}>✕</button></div>`; })}</div>`}
    ${aba==='cred' && html`<${Credenciais} key=${node.id} peca=${node.id} cofre=${cofre} avisa=${avisa}/>`}
    </div></div>`;
}

export function MenuAdd({vis,nodes,onTipo,onBloco,onExistente}){
  const [q,setQ]=useState(''); const objs=nodes.filter(n=>n.type==='obj'&&!n.data.vaga&&n.data.n.toLowerCase().includes(q.toLowerCase()));
  const tipos=['ferramenta','servico','sistema','banco','hospedagem','servidor','automacao','canal','ia','maquina'];
  return html`<div class=${'add'+(vis?' vis':'')} aria-hidden=${!vis}>
    <div class="col esq" style=${{maxHeight:470}}><h4>Peças que já existem</h4><input placeholder="Buscar..." value=${q} onInput=${e=>setQ(e.target.value)} tabIndex=${vis?0:-1}/>
      <div class="lista">${objs.map(n=>html`<div class="it" key=${n.id} onClick=${()=>onExistente(n.id)}><${Tile} ic=${n.data.ic} tipo=${n.data.tipo} s=${20}/>${n.data.n}</div>`)}</div></div>
    <div class="col"><h4>Peça nova</h4><div class="tipos">${tipos.map(t=>html`<button class="tipo" key=${t} tabIndex=${vis?0:-1} onClick=${()=>onTipo(t)}><${Ico} d=${P[t]}/>${TIPOS[t].replace(' em teste','')}</button>`)}
      <button class="tipo" style=${{gridColumn:'span 2',height:46,flexDirection:'row'}} tabIndex=${vis?0:-1} onClick=${onBloco}>Bloco de fundo</button></div></div>
  </div>`;
}
