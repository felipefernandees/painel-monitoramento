import {html} from './html.js';
import {siApple, siClaude, siCloudflare, siGithub, siHetzner, siHostinger, siInstagram, siN8n, siObsidian, siResend, siSupabase, siVercel} from 'simple-icons';

export const P = {
  sistema:'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM2 9h20M6 6.5h.01M9 6.5h.01',
  banco:'M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5',
  hospedagem:'M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  servidor:'M4 2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM4 14h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM6 6h.01M6 18h.01',
  automacao:'M13 2 3 14h9l-1 8 10-12h-9l1-8z',
  canal:'M21 11.5a8.4 8.4 0 0 1-9 8.5 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8z',
  ia:'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z',
  maquina:'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 21h8M12 17v4',
  funil:'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  live:'M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
  dolar:'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  envio:'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z',
  chave:'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4',
  grafico:'M12 20V10M18 20V4M6 20v-4',
  caneta:'M12 19l7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5zM2 2l7.6 7.6M11 9a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
  cruz:'M12 4v16M4 12h16',
  envelope:'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3.5 6.5 12 13l8.500-6.500',
  elo:'M10 13a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7l-1.700 1.700M14 11a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7l1.700-1.700',
  copia:'M9 9h11v11H9zM5 15H4V4h11v1', lista:'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  ferramenta:'M14.700 6.300a4 4 0 0 0-5.400 5L3 17.600 6.400 21l6.300-6.300a4 4 0 0 0 5-5.400l-2.600 2.600-2.400-.600-.600-2.400z',
  servico:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  filme:'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5',
  formulario:'M9 2h6a1 1 0 0 1 1 1v2H8V3a1 1 0 0 1 1-1zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M8 12h8M8 16h5',
};
const svgTile = (d,bg,fg='#fff',sw=1.9) => 'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><g transform="translate(17 17) scale(1.25)" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g></svg>`);
const SI = (i,c) => 'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${c}" d="${i.path}"/></svg>`);
const FAV = d=>`https://www.google.com/s2/favicons?domain=${d}&sz=128`;
export const IC = {
  macapple:{img:SI(siApple,'1d1d1f')},
  openbot:{img:'/logos/openbot.png'}, openwebui:{img:FAV('openwebui.com'),bg:'#fff'}, openai:{gl:'/logos/openai.svg',bg:'#fff'},
  notion:{gl:'/logos/notion.svg',bg:'#fff'}, resend:{gl:SI(siResend,'ffffff'),bg:'#000'}, github:{gl:SI(siGithub,'ffffff'),bg:'#1f2328'}, hostinger:{gl:SI(siHostinger,'ffffff'),bg:'#673de6'},
  cakto:{img:FAV('cakto.com.br'),bg:'#fff'}, panda:{img:FAV('pandavideo.com'),bg:'#fff'}, ghl:{img:FAV('gohighlevel.com'),bg:'#fff'}, vidiq:{img:FAV('vidiq.com'),bg:'#fff'}, spedy:{img:FAV('spedy.com.br'),bg:'#fff'},
  n8n:{gl:SI(siN8n,'ffffff'),bg:'#ea4b71'}, zernio:{img:'/logos/zernio.png'}, instagram:{gl:SI(siInstagram,'ffffff'),bg:'linear-gradient(45deg,#feda75,#fa7e1e 30%,#d62976 60%,#4f5bd5)'},
  vercel:{gl:SI(siVercel,'ffffff'),bg:'#000'}, cloudflare:{gl:SI(siCloudflare,'f38020'),bg:'#fff'}, hetzner:{gl:SI(siHetzner,'ffffff'),bg:'#d50c2d'},
  supabase:{gl:SI(siSupabase,'3ecf8e'),bg:'#1c1c1c'}, apple:{gl:SI(siApple,'ffffff'),bg:'#1d1d1f'},
  claude:{gl:SI(siClaude,'ffffff'),bg:'#d97757'}, obsidian:{gl:SI(siObsidian,'ffffff'),bg:'#6c31e3'},
  maestri:{img:'/logos/maestri.png'}, uazapi:{img:'/logos/uazapi.png'}, evolution:{img:'/logos/evolution.png',bg:'#fff',pad:true},
  openrouter:{img:'/logos/openrouter.png'}, higgsfield:{img:'/logos/higgsfield.png'},
  // Ícones desenhados (sem logo): use o nome no campo ic da peça.
  email:{img:svgTile(P.envelope,'#3c48e4')}, funil:{img:svgTile(P.funil,'#c2410c')}, link:{img:svgTile(P.elo,'#1d1d1f')}, lista:{img:svgTile(P.lista,'#10122a','#ccd8fc')},
  live:{img:svgTile(P.live,'#e5484d')}, financeiro:{img:svgTile(P.dolar,'#1f8a4c')}, disparo:{img:svgTile(P.envio,'#3c48e4')}, acesso:{img:svgTile(P.chave,'#10122a','#ccd8fc')},
  metricas:{img:svgTile(P.grafico,'#1d1d1f')}, editor:{img:svgTile(P.caneta,'#ff6a3d')}, saude:{img:svgTile(P.cruz,'#0f8a5f','#fff',3)}, video:{img:svgTile(P.filme,'#111')}, formulario:{img:svgTile(P.formulario,'#5856d6')}, copia:{img:svgTile(P.copia,'#0e7490')},
};
const tipoTile = t => ({img:svgTile(P[t]||P.sistema,'#8e8e93')});
// ic pode ser uma logo conhecida ou 'site:dominio.com', que busca o ícone oficial do site
const logo = (ic,tipo) => ic?.startsWith?.('site:') ? {img:FAV(ic.slice(5)),bg:'#fff'} : IC[ic] || tipoTile(tipo);
export function Tile({ic,tipo,s=30}){ const I = logo(ic,tipo);
  if(I.gl) return html`<div class="tile gl" style=${{width:s,height:s,background:I.bg}}><img src=${I.gl}/></div>`;
  return html`<div class="tile" style=${{width:s,height:s,background:I.bg||'transparent',padding:I.pad?s*.14:0}}><img src=${I.img} style=${I.pad?{objectFit:'contain'}:null}/></div>`; }
export function Bola({ic,tipo}){ const I = logo(ic,tipo);
  if(I.gl) return html`<div class="bola" style=${{background:I.bg}}><img src=${I.gl} style=${{width:'52%',height:'52%'}}/></div>`;
  return html`<div class="bola" style=${{background:I.bg||'#fff'}}><img src=${I.img} style=${{width:'100%',height:'100%',objectFit:'cover'}}/></div>`; }
export const Ico = ({d}) => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d=${d}/></svg>`;

