import React from 'react';
import {Handle, Position, NodeResizer, NodeToolbar, useReactFlow, useStore} from '@xyflow/react';
import {html} from './html.js';
import {Tile, Bola, IC} from './icones.js';
import {DONO, TIPOS, ST, FAZ, CORES, PRETO} from './tipos.js';

/* ---------- peças: um formato por tipo ---------- */
const lados = ['t','r','b','l'], POS = {t:Position.Top,r:Position.Right,b:Position.Bottom,l:Position.Left};
export const corBarra = p => p>.95?'#ff3b30':p>.8?'#ff9500':'#34c759';
export function Obj({data:d,selected}){
  const ds = d.g.filter(x=>DONO[x]); const pct = d.q? d.q[1]/d.q[2] : 0;
  const sinal = d.alerta? (d.alerta[1]==='ruim'?'#ff3b30':'#ff9500') : pct>.8? '#ff9500' : null;
  const s = selected?' sel':'', off = ['pausado','desligado','conferir'].includes(d.status);
  const rod = html`<div class="rod">${d.status!=='no ar' && ST[d.status]? ST[d.status][0] : TIPOS[d.tipo]}${d.tec?' · '+d.tec:''}</div>`;
  const barra = d.q && html`<div class="barra"><b style=${{width:Math.min(pct,1)*100+'%',background:corBarra(pct)}}></b></div>`;
  const extras = html`${lados.map(l=>html`<${Handle} key=${l} id=${l} type="source" position=${POS[l]}/>`)}
    ${sinal && html`<span class="sinal" style=${{background:sinal}}></span>`}
    ${ds.length>0 && !['maquina','ia','local','automacao','servico','ferramenta'].includes(d.tipo) && html`<div class="donos">${ds.map(x=>html`<i key=${x} style=${{background:DONO[x].cor}}></i>`)}</div>`}`;
  const cab = (s2=30) => html`<div class="lin"><${Tile} ic=${d.ic} tipo=${d.tipo} s=${s2}/><span class="nome">${d.n}</span></div>`;
  let corpo;
  switch(d.tipo){
    case 'banco': corpo = html`<div class=${'forma cil'+s}>
      <svg viewBox="0 0 216 142" width="216" height="142"><path class="corpo" d="M.5 15 A107.5 14.5 0 0 1 215.5 15 V127 A107.5 14.5 0 0 1 .5 127 Z"/><ellipse class="tampa" cx="108" cy="15" rx="107.5" ry="14.5"/></svg>
      ${cab(28)}<div class="desc">${d.desc}</div>${rod}${barra}</div>`; break;
    case 'servidor': corpo = html`<div class=${'forma rack'+s}>${cab(30)}
      <div class="baia"><i></i><i></i><b></b></div><div class="baia"><i></i><i class=${off?'amb':''}></i><b></b></div>
      <div class="desc">${d.desc}</div>${rod}</div>`; break;
    case 'maquina': corpo = html`<div class=${'forma mq'+s}>${d.forma==='mini'
      ? html`<div class="tampo"><img src=${IC.macapple.img}/></div>`
      : d.forma==='macbook' ? html`<div class="note"><div class="tampa-n"><div class="ecra"><i></i><${Tile} ic=${d.ic} tipo=${d.tipo} s=${38}/></div></div><div class="corpo-n"></div></div>`
      : html`<div class="tela"><div class="vid"><${Tile} ic=${d.ic} tipo=${d.tipo} s=${42}/></div></div><div class="pe"></div><div class="base"></div>`}
      <div class="nome">${d.n}</div><div class="desc">${d.desc}</div>${rod}</div>`; break;
    case 'ia': corpo = html`<div class=${'forma circ'+s}>${d.vaga? html`<div class="bola vaga">+</div>` : html`<${Bola} ic=${d.ic} tipo=${d.tipo}/>`}
      <div class="nome">${d.n}</div><div class="desc" style=${{marginTop:3}}>${d.desc}</div>${barra}</div>`; break;
    case 'hospedagem': corpo = html`<div class=${'forma pilha'+s}>${cab(30)}<div class="desc">${d.desc}</div>${rod}${barra}</div>`; break;
    case 'automacao': corpo = html`<div class=${'forma caps'+s}><${Tile} ic=${d.ic} tipo=${d.tipo} s=${38}/><div style=${{minWidth:0}}><div class="nome">${d.n}</div><div class="desc">${d.desc}</div></div></div>`; break;
    case 'canal': corpo = html`<div class=${'forma balao'+s}>${cab(30)}<div class="desc">${d.desc}</div>${rod}</div>`; break;
    case 'local': corpo = html`<div class=${'forma etq'+s}><${Tile} ic=${d.ic} tipo=${d.tipo} s=${26}/><div><span class="nome">${d.n}</span><small>${d.desc}</small></div></div>`; break;
    case 'servico': corpo = html`<div class=${'forma app'+s}><${Tile} ic=${d.ic} tipo=${d.tipo} s=${58}/><div class="nome">${d.n}</div><div class="desc">${d.desc}</div></div>`; break;
    case 'ferramenta': corpo = d.vaga? html`<div class=${'forma ferr vaga'+s}><b>+</b><div class="nome">${d.n}</div><div class="desc">${d.desc}</div></div>`
      : html`<div class=${'forma ferr'+s}>${cab(34)}<div class="desc">${d.desc}</div><div class="chips">${(d.faz||[]).map(f=>html`<i key=${f}>${FAZ[f]}</i>`)}${!(d.faz||[]).length && html`<i class="vz">marque o que ela faz</i>`}</div></div>`; break;
    default: corpo = html`<div class=${'forma card'+s}>${cab(30)}${d.desc && html`<div class="desc">${d.desc}</div>`}${rod}${barra}</div>`;
  }
  return html`<div class=${off?'off':''} style=${{position:'relative'}}>${extras}${corpo}</div>`;
}


/* ---------- bloco de fundo ----------
   Trava: o miolo não responde ao mouse. Primeiro clica no título, aí sim dá pra arrastar e puxar os cantos. */
export function Zona({id,data:d,selected}){
  const so = useStore(s=>{ let k=0; for(const n of s.nodes) if(n.selected) k++; return k===1; });
  const {updateNodeData, deleteElements} = useReactFlow();
  const um = !!selected && so, muda = x => updateNodeData(id,x);
  return html`<${React.Fragment}>
    <${NodeResizer} isVisible=${um} minWidth=${220} minHeight=${140} color=${d.cor} onResizeStart=${()=>dispatchEvent(new Event('mon:marca'))}/>
    <${NodeToolbar} isVisible=${um} position=${Position.Top} align="start" offset=${12}>
      <div class="barra-z vidro nodrag nopan" onKeyDown=${e=>e.stopPropagation()}>
        <input value=${d.t} placeholder="Nome do bloco" onInput=${e=>muda({t:e.target.value})}/>
        <input class="peq" value=${d.sub||''} placeholder="Descrição" onInput=${e=>muda({sub:e.target.value})}/>
        ${CORES.map(([c,tx])=>html`<button key=${c} class=${'cor'+(d.cor===c?' on':'')} style=${{background:c}} title="Cor" onClick=${()=>muda({cor:c,tx})}></button>`)}
        <button class="del" title="Apagar o bloco (as peças ficam)" onClick=${()=>deleteElements({nodes:[{id}]})}>Apagar</button>
      </div></${NodeToolbar}>
    <div class=${'zona'+(selected?' sel':'')} style=${d.cor===PRETO? {background:PRETO,boxShadow:selected?'inset 0 0 0 2px var(--azul)':'none'} : {background:`color-mix(in srgb, ${d.cor} var(--zona), transparent)`,boxShadow:selected?`inset 0 0 0 2px ${d.cor}`:`inset 0 0 0 1px ${d.cor}2e`}}>
      <div class="tit" style=${{color:d.cor===PRETO?'#f5f5f7':`var(--tz, ${d.tx})`,'--zc':d.cor}} title=${selected?'Arraste pra mover':'Clique pra mover ou mudar o tamanho'}><div class="tz">${d.t||'Sem nome'}</div>${d.sub && html`<div class="sz">${d.sub}</div>`}</div>
    </div></${React.Fragment}>`; }
