import {useState, useMemo, useCallback, useEffect, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ReactFlow, ReactFlowProvider, Background, ConnectionMode, SelectionMode, useNodesState, useEdgesState, useReactFlow, useViewport} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './estilo.css';
import {html} from './html.js';
import {api} from './api.js';
import {aberto, travar} from './cofre.js';
import {Tile} from './icones.js';
import {Obj, Zona} from './pecas.js';
import {Linha} from './linhas.js';
import {Inspetor, MenuAdd, Segmentado} from './inspetor.js';
import {Entrada} from './entrada.js';
import {DONO, NOVO, CORES, COR_ACH, PRETO, encaixes, falta, total, markdown} from './tipos.js';

const nodeTypes={obj:Obj,zona:Zona}, edgeTypes={linha:Linha}, FIT={padding:.1,duration:0};
// só o que importa vai pro banco: nada de seleção, medida ou estado de tela
const limpa = (nodes,edges) => ({
  nodes: nodes.map(n=>({id:n.id,type:n.type,position:{x:Math.round(n.position.x),y:Math.round(n.position.y)},data:n.data,...(n.type==='zona'?{width:Math.round(n.width),height:Math.round(n.height),zIndex:-1}:{})})),
  edges: edges.map(e=>({id:e.id,source:e.source,target:e.target,type:'linha',data:e.data||{}})) });
const hora = t => new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).replace(',',' às');

function Zoom(){ const {zoomIn,zoomOut,fitView}=useReactFlow(), {zoom}=useViewport();
  return html`<div class="zoom vidro"><button aria-label="Diminuir" onClick=${()=>zoomOut({duration:200})}>−</button><span>${Math.round(zoom*100)}%</span><button aria-label="Aumentar" onClick=${()=>zoomIn({duration:200})}>+</button><button title="Ver tudo" onClick=${()=>fitView({...FIT,duration:400})}>⤢</button></div>`; }

function Mapa({inicial, sair}){
  const [nodes,setNodes,onNodesChange]=useNodesState(inicial.dados.nodes), [edges,setEdges,onEdgesChange]=useEdgesState(inicial.dados.edges), [achados,setAchados]=useState(inicial.dados.achados||[]);
  const [uso,setUso]=useState(inicial.uso), [em,setEm]=useState(inicial.em), [creds,setCreds]=useState([]), [livre,setLivre]=useState(false);
  const [sel,setSel]=useState(null), [filtro,setFiltro]=useState('tudo'), [menu,setMenu]=useState(false), [topo,setTopo]=useState(false), [ach,setAch]=useState(false), [grupo,setGrupo]=useState(null), [girando,setGirando]=useState(false), [aviso,setAviso]=useState('');
  const [escuro,setEscuro]=useState(()=>localStorage.getItem('mon-tema')==='escuro');
  useEffect(()=>{ document.documentElement.dataset.tema=escuro?'escuro':'claro'; localStorage.setItem('mon-tema',escuro?'escuro':'claro'); },[escuro]);
  const [hosp,setHosp]=useState(()=>localStorage.getItem('mon-hosp')!=='nao');
  useEffect(()=>localStorage.setItem('mon-hosp',hosp?'sim':'nao'),[hosp]);
  // pergunta dentro da tela: a janela nativa do navegador nem sempre abre, e aí apagar não fazia nada
  const [perg,setPerg]=useState(null), pergunta=useCallback(t=>new Promise(r=>setPerg({t,r})),[]), responde=v=>{ perg?.r(v); setPerg(null); };
  const rf=useReactFlow(), versao=useRef(inicial.versao), salvo=useRef(JSON.stringify({...limpa(inicial.dados.nodes,inicial.dados.edges),achados:inicial.dados.achados||[]})), atual=useRef(salvo.current), passado=useRef([]), pendente=useRef(null), gravando=useRef(false);
  const avisa=useCallback(t=>{ setAviso(t); clearTimeout(avisa.t); avisa.t=setTimeout(()=>setAviso(''),2600); },[]);

  /* ---------- salvar sozinho e receber o que o Claude mudou ---------- */
  const aplica=useCallback(m=>{ if(m.uso) setUso(m.uso); if(m.em) setEm(m.em); if(!m.dados) return; versao.current=m.versao; const a=m.dados.achados||[];
    salvo.current=atual.current=JSON.stringify({...limpa(m.dados.nodes,m.dados.edges),achados:a}); setNodes(m.dados.nodes); setEdges(m.dados.edges); setAchados(a); },[]);
  const expirou=useCallback(e=>{ if(e.status===401) sair(); return e.status===401; },[sair]);
  const busca=useCallback(async()=>{ if(gravando.current||atual.current!==salvo.current) return; try{ const m=await api.get('mapa?v='+versao.current); if(atual.current===salvo.current) aplica(m); return true; }catch(e){ expirou(e); } },[aplica]);
  useEffect(()=>{ const s=JSON.stringify({...limpa(nodes,edges),achados}); atual.current=s; if(s===salvo.current) return;
    const grava=async()=>{ if(gravando.current){ t=setTimeout(grava,400); return; } gravando.current=true;
      try{ const r=await api.put('mapa',{versao:versao.current,dados:JSON.parse(s)}); versao.current=r.versao; salvo.current=s; setEm(Date.now()); }
      catch(e){ if(e.status===409){ aplica(await api.get('mapa')); avisa('O mapa mudou em outro lugar. Carreguei a versão nova.'); } else if(!expirou(e)) { avisa('Não consegui salvar. Tento de novo em instantes.'); t=setTimeout(grava,8000); } }
      gravando.current=false; };
    let t=setTimeout(grava,900); return ()=>clearTimeout(t); },[nodes,edges,achados]);
  useEffect(()=>{ const t=setInterval(busca,45000), v=()=>document.visibilityState==='visible'&&busca(); document.addEventListener('visibilitychange',v); return ()=>{ clearInterval(t); document.removeEventListener('visibilitychange',v); }; },[busca]);
  useEffect(()=>{ const f=e=>{ if(atual.current!==salvo.current) e.preventDefault(); }; addEventListener('beforeunload',f); return ()=>removeEventListener('beforeunload',f); },[]);

  /* ---------- cofre ---------- */
  const recarrega=useCallback(()=>api.get('credenciais').then(setCreds).catch(expirou),[]);
  useEffect(()=>{ recarrega(); aberto().then(p=>setLivre(!!p)); },[]);
  const cofre={livre,setLivre,creds,recarrega};

  /* ---------- desfazer ---------- */
  const marca=useCallback(()=>{ passado.current.push(atual.current); if(passado.current.length>60) passado.current.shift(); },[]);
  const desfaz=useCallback(()=>{ const s=passado.current.pop(); if(!s) return avisa('Nada pra desfazer'); const d=JSON.parse(s); setNodes(d.nodes); setEdges(d.edges); setAchados(d.achados); setSel(null); avisa('Desfeito'); },[]);
  useEffect(()=>{ const k=e=>{ const campo=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if(e.key==='Escape'){ setPerg(p=>{ p?.r(false); return null; }); setSel(null); setGrupo(null); setMenu(false); setTopo(false); setNodes(ns=>ns.some(n=>n.selected)?ns.map(n=>n.selected?{...n,selected:false}:n):ns); }
      if((e.metaKey||e.ctrlKey)&&e.key==='z'&&!campo){ e.preventDefault(); desfaz(); } };
    addEventListener('keydown',k); addEventListener('mon:marca',marca); return ()=>{ removeEventListener('keydown',k); removeEventListener('mon:marca',marca); }; },[]);

  /* ---------- o que aparece ---------- */
  const comUso=useMemo(()=>{ const u=Object.fromEntries((uso||[]).map(x=>[x.peca,[x.medida,+x.usado,+x.limite,x.unidade,hora(x.conferido_em)]])); return nodes.map(n=>u[n.id]?{...n,data:{...n.data,q:u[n.id]}}:n); },[nodes,uso]);
  const foco=comUso.find(n=>n.id===sel), ferr=foco?.data.tipo==='ferramenta'?foco:null;
  const viz=useMemo(()=>{ if(!sel) return grupo; const s=new Set([sel]); edges.forEach(e=>{ if(e.source===sel) s.add(e.target); if(e.target===sel) s.add(e.source); }); encaixes(ferr,nodes).forEach(m=>s.add(m.id)); return s; },[sel,grupo,edges,nodes]);
  const vNodes=useMemo(()=>{ const pretos=comUso.filter(n=>n.type==='zona'&&n.data.cor===PRETO);
    const sobre=n=>pretos.some(z=>{ const x=n.position.x+(n.measured?.width||110)/2, y=n.position.y+(n.measured?.height||90)/2; return x>z.position.x&&x<z.position.x+z.width&&y>z.position.y&&y<z.position.y+z.height; });
    return comUso.map(n=>{ if(n.type==='zona') return {...n,draggable:!!n.selected,className:viz?'apagado':''};
    return {...n,className:((viz? !viz.has(n.id) : filtro!=='tudo'&&!n.data.g.includes(filtro))?'apagado':'')+(sobre(n)?' sobre-preto':'')}; }); },[comUso,viz,filtro]);
  const vEdges=useMemo(()=>{ const g=Object.fromEntries(nodes.map(n=>[n.id,n.data.g||[]])), toca=e=>sel? e.source===sel||e.target===sel : !!grupo&&grupo.has(e.source)&&grupo.has(e.target);
    return [...edges.filter(e=>e.data?.host? hosp||(sel&&toca(e)) : !e.data?.foco||toca(e)),
      ...encaixes(ferr,nodes).filter(m=>!edges.some(e=>(e.source===sel&&e.target===m.id)||(e.target===sel&&e.source===m.id))).map(m=>({id:'m-'+m.id,source:sel,target:m.id,type:'linha',selectable:false,deletable:false,data:{enc:true}}))]
      .map(e=>{ const ativa=toca(e), fora=!viz&&filtro!=='tudo'&&!(g[e.source]?.includes(filtro)&&g[e.target]?.includes(filtro)), ap=(!!viz&&!ativa)||fora;
        return {...e,className:ap?'apagado':'',data:{...e.data,ativa,rev:ativa&&e.target===sel,apagada:ap},zIndex:ativa?5:0}; }); },[edges,nodes,sel,viz,grupo,filtro,hosp]);

  /* ---------- ações ---------- */
  const marcaUm=id=>setNodes(ns=>ns.map(n=>(n.selected||false)===(n.id===id)?n:{...n,selected:n.id===id}));
  const centra=(x,y,w,h,z,dx)=>rf.setCenter(x+w/2+dx/z,y+h/2,{zoom:z,duration:450});
  const selecionar=useCallback(id=>{ marcaUm(id); setSel(id); setGrupo(null); setMenu(false); const n=rf.getInternalNode(id); if(n){ const p=n.internals.positionAbsolute; centra(p.x,p.y,n.measured?.width||232,n.measured?.height||90,Math.max(rf.getZoom(),.8),170); } },[rf]);
  const enquadra=ids=>{ const b=ids.map(i=>rf.getInternalNode(i)).filter(Boolean).map(n=>[n.internals.positionAbsolute.x,n.internals.positionAbsolute.y,n.measured?.width||232,n.measured?.height||90]); if(!b.length) return;
    const x=Math.min(...b.map(r=>r[0])), y=Math.min(...b.map(r=>r[1])), w=Math.max(...b.map(r=>r[0]+r[2]))-x, h=Math.max(...b.map(r=>r[1]+r[3]))-y; centra(x,y,w,h,Math.min((innerWidth-480)/w,(innerHeight-260)/h,1.1),-180); };
  const novo=useCallback((tipo,pos)=>{ marca(); const id='p'+Date.now().toString(36), c=pos||rf.screenToFlowPosition({x:innerWidth/2-116,y:innerHeight/2-60});
    setNodes(ns=>[...ns.map(n=>n.selected?{...n,selected:false}:n),{id,type:'obj',position:c,selected:true,data:{n:NOVO[tipo],tipo,g:filtro!=='tudo'?[filtro]:[],status:tipo==='ferramenta'?'teste':'no ar',faz:[],desc:''}}]); setSel(id); setGrupo(null); setMenu(false); },[rf,filtro]);
  const bloco=()=>{ marca(); const id='z'+Date.now().toString(36), c=pendente.current||rf.screenToFlowPosition({x:innerWidth/2-260,y:innerHeight/2-170}), [cor,tx]=CORES[0];
    setNodes(ns=>[{id,type:'zona',position:c,width:520,height:340,zIndex:-1,selected:true,data:{t:'Bloco novo',sub:'',cor,tx}},...ns.map(n=>n.selected?{...n,selected:false}:n)]); setSel(null); setMenu(false); pendente.current=null; };
  const muda=useCallback((id,x)=>setNodes(ns=>ns.map(n=>n.id===id?{...n,data:{...n.data,...x}}:n)),[]);
  const antesDeApagar=useCallback(async({nodes:ns,edges:es})=>{ const p=ns.filter(n=>n.type==='obj'); if(p.length>1&&!await pergunta('Apagar '+p.length+' peças do mapa?')) return false;
    const com=p.filter(n=>creds.some(c=>c.peca===n.id)); if(com.length&&!await pergunta(com[0].data.n+' tem credencial no cofre. Apagar a peça mesmo assim? A credencial continua guardada.')) return false;
    if(ns.length||es.length) { marca(); avisa('Apagado. Pra voltar, ⌘Z'); } return true; },[creds]);
  const exporta=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([markdown(comUso,edges,achados)],{type:'text/markdown'})); a.download='ecossistema.md'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); avisa('Arquivo exportado, sem credenciais'); };
  const abertos=achados.filter(a=>!a.feito), faltam=nodes.filter(n=>falta(n.data).length);

  return html`<div style=${{height:'100%'}} onDoubleClick=${e=>{ if(e.target.classList.contains('react-flow__pane')){ pendente.current=rf.screenToFlowPosition({x:e.clientX-116,y:e.clientY-40}); setMenu(true);} }}>
    <div class="palco">
    <${ReactFlow} nodes=${vNodes} edges=${vEdges} onNodesChange=${onNodesChange} onEdgesChange=${c=>onEdgesChange(c.filter(x=>!String(x.id).startsWith('m-')))} onConnect=${p=>{ if(p.source===p.target) return; marca(); setEdges(es=>[...es,{id:'e'+Date.now().toString(36),source:p.source,target:p.target,type:'linha',data:rf.getNode(p.target)?.data.tipo==='hospedagem'&&rf.getNode(p.source)?.data.tipo==='sistema'?{r:'hospeda',host:true}:{r:''}}]); }}
      nodeTypes=${nodeTypes} edgeTypes=${edgeTypes} connectionMode=${ConnectionMode.Loose} elevateNodesOnSelect=${false} elevateEdgesOnSelect=${false}
      selectionKeyCode="Shift" multiSelectionKeyCode="Shift" selectionMode=${SelectionMode.Partial} selectNodesOnDrag=${false}
      onSelectionStart=${()=>{ setSel(null); setGrupo(null); setMenu(false); }} onNodeDragStart=${marca} onBeforeDelete=${antesDeApagar} onNodesDelete=${ns=>{ if(ns.some(n=>n.id===sel)) setSel(null); }}
      onNodeClick=${(e,n)=>{ setGrupo(null); setMenu(false); setTopo(false); if(e.shiftKey||n.type==='zona') return setSel(null); setSel(n.id); }}
      onPaneClick=${()=>{ setSel(null); setGrupo(null); setMenu(false); setTopo(false); pendente.current=null; }}
      fitView fitViewOptions=${FIT} minZoom=${.1} maxZoom=${2.5} zoomOnDoubleClick=${false} deleteKeyCode=${['Backspace','Delete']}
      connectionLineStyle=${{stroke:'#007aff',strokeWidth:1.75}} proOptions=${{hideAttribution:true}} panOnScroll=${true} zoomOnPinch=${true}>
      <${Background} variant="dots" gap=${24} size=${1.1} color=${escuro?'#2c2c2e':'#cfcfd4'}/>
    </${ReactFlow}></div>
    <button class="topo vidro" onClick=${()=>setTopo(t=>!t)} aria-expanded=${topo}><img src=${escuro?'/logos/logo-escuro.svg':'/logos/logo.svg'} alt=""/>Monitoramento</button>
    ${topo && html`<div class="menu-topo vidro"><p>Mapa salvo em ${hora(em)}. Tudo que você mexe salva sozinho.</p><button onClick=${()=>setEscuro(e=>!e)}>${escuro?'Fundo claro':'Fundo preto'}</button><button onClick=${()=>setHosp(h=>!h)}>${hosp?'Esconder':'Mostrar'} linhas da hospedagem</button><button onClick=${desfaz}>Desfazer (⌘Z)</button>${livre && html`<button onClick=${()=>{ travar(); setLivre(false); setTopo(false); avisa('Cofre travado'); }}>Travar o cofre agora</button>`}<button onClick=${async()=>{ await travar(); await api.post('sair').catch(()=>{}); sair(); }}>Sair</button></div>`}
    <div class="seg vidro"><${Segmentado} val=${filtro} set=${f=>{setFiltro(f);setSel(null);setGrupo(null);}} op=${[['tudo','Tudo'],...Object.entries(DONO).map(([k,o])=>[k,o.t,o.cor])]}/></div>
    <${Zoom}/>
    <${MenuAdd} vis=${menu} nodes=${nodes} onTipo=${t=>{ novo(t,pendente.current); pendente.current=null; }} onBloco=${bloco} onExistente=${selecionar}/>
    <div class=${'achados vidro'+(ach?' vis':'')} aria-hidden=${!ach}>
      <div class="soma"><b>US$ ${total(nodes,'USD')} <i>+ R$ ${total(nodes,'BRL')}</i></b><span>por mês, no que<br/>já tem custo</span></div>
      <h3>O que dá pra melhorar</h3><div class="sub">Clique num item pra ver no mapa as peças envolvidas.</div>
      ${abertos.map(a=>html`<div key=${a.n} class=${'ach'+(grupo?.nome===a.n?' on':'')} onClick=${()=>{ setSel(null); marcaUm(null); if(grupo?.nome===a.n) return setGrupo(null); const g=new Set(a.ids); g.nome=a.n; setGrupo(g); enquadra(a.ids); }}><em style=${{color:COR_ACH[a.t]}}>${a.t}</em><div class="t">${a.n}</div><p>${a.x}</p>${grupo?.nome===a.n && html`<button class="fim" onClick=${e=>{ e.stopPropagation(); marca(); setAchados(l=>l.map(x=>x.n===a.n?{...x,feito:true}:x)); setGrupo(null); avisa('Marcado como resolvido'); }}>Marcar como resolvido</button>`}</div>`)}
      ${faltam.length>0 && html`<h3 style=${{marginTop:22}}>O que falta preencher</h3><div class="sub">${faltam.length} peças sem plano ou custo.</div>
      ${faltam.map(n=>html`<div class="falt" key=${n.id} onClick=${()=>selecionar(n.id)}><${Tile} ic=${n.data.ic} tipo=${n.data.tipo} s=${20}/>${n.data.n}<em>${falta(n.data).join(', ')}</em></div>`)}`}
    </div>
    <div class="doca vidro">
      <button class="prim" onClick=${()=>{ pendente.current=null; setMenu(m=>!m); }}>＋ Adicionar</button><div class="sep"></div>
      <button class="ic" onClick=${()=>{ setAch(a=>!a); setGrupo(null); }}>◎ O que melhorar · ${abertos.length}</button>
      <button class="ic" onClick=${exporta}>⇩ Exportar para IA</button>
      <button class="ic" onClick=${async()=>{ setGirando(true); const ok=await busca(); await recarrega(); setTimeout(()=>setGirando(false),800); avisa(ok?'Tudo atualizado':'Salvando suas mudanças primeiro'); }}><span class=${girando?'gira':''} style=${{display:'inline-block'}}>↻</span> Atualizar</button>
    </div>
    ${perg && html`<div class="veu" onClick=${()=>responde(false)}><div class="perg" role="alertdialog" onClick=${e=>e.stopPropagation()}><p>${perg.t}</p><div><button autoFocus onClick=${()=>responde(false)}>Cancelar</button><button class="sim" onClick=${()=>responde(true)}>Apagar</button></div></div></div>`}
    ${aviso && html`<div class="aviso" role="status">${aviso}</div>`}
    <${Inspetor} node=${foco} nodes=${comUso.filter(n=>n.type==='obj')} edges=${edges} muda=${muda} mudaEdge=${(id,r)=>setEdges(es=>es.map(e=>e.id===id?{...e,data:{...e.data,r}}:e))} apagaEdge=${id=>{ marca(); setEdges(es=>es.filter(e=>e.id!==id)); }} apaga=${id=>rf.deleteElements({nodes:[{id}]})} selecionar=${selecionar} fechar=${()=>{ setSel(null); marcaUm(null); }} cofre=${cofre} avisa=${avisa}/>
  </div>`;
}

function App(){
  const [estado,setEstado]=useState(null), [mapa,setMapa]=useState(null), [err,setErr]=useState('');
  const carrega=useCallback(async()=>{ setErr(''); try{ const e=await api.get('estado'); setEstado(e); if(e.logado) setMapa(await api.get('mapa')); }catch(x){ setErr(x.message); } },[]);
  useEffect(()=>{ carrega(); },[]);
  const sair=useCallback(()=>{ setMapa(null); setEstado(e=>({...e,logado:false})); },[]);
  if(err) return html`<div class="entrada"><form onSubmit=${e=>{e.preventDefault();carrega();}}><h1>Sem conexão</h1><p>${err}</p><button class="bt">Tentar de novo</button></form></div>`;
  if(!estado||(estado.logado&&!mapa)) return null;
  if(!estado.logado) return html`<${Entrada} estado=${estado} entrou=${carrega}/>`;
  if(!mapa.dados) return html`<div class="entrada"><form onSubmit=${async e=>{e.preventDefault(); try{ const d=await (await fetch('/exemplo.json')).json(); await api.put('mapa',{versao:0,dados:d}); carrega(); }catch(x){ setErr(x.message); } }}><h1>Mapa vazio</h1><p>Comece pelo mapa de exemplo e troque cada peça pelas suas (ou peça pro Claude montar o seu do zero).</p><button class="bt">Começar com o exemplo</button></form></div>`;
  return html`<${ReactFlowProvider}><${Mapa} inicial=${mapa} sair=${sair}/></${ReactFlowProvider}>`;
}
createRoot(document.getElementById('app')).render(html`<${App}/>`);
