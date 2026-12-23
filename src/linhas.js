import {useInternalNode, EdgeLabelRenderer} from '@xyflow/react';
import {html} from './html.js';

/* ---------- linhas em ângulo reto, cantos arredondados ---------- */
function ret(n){ const p=n.internals.positionAbsolute, w=n.measured?.width||232, h=n.measured?.height||90; return {x:p.x+w/2,y:p.y+h/2,w,h}; }
const borda=(n,d)=>({l:[n.x-n.w/2,n.y],r:[n.x+n.w/2,n.y],t:[n.x,n.y-n.h/2],b:[n.x,n.y+n.h/2]})[d];
function rota(A,B,data){
  if(data.bus!=null){ const X=data.bus, gy=A.y-A.h/2-26, lado = X<B.x?'l':'r', pB=borda(B,lado);
    return [borda(A,'t'),[A.x,gy],[X,gy],[X,pB[1]],pB]; }
  // hospedagem: sai por baixo e segue por corredores (x, y, x, y...) até a conta, sem passar por cima das peças
  if(data.via){ const y0=A.y+A.h/2+(data.sai||18), pts=[borda(A,'b'),[A.x,y0]];
    data.via.forEach((v,i)=>{ const u=pts[pts.length-1]; pts.push(i%2?[u[0],v]:[v,u[1]]); });
    const u=pts[pts.length-1]; if(data.via.length%2){ pts.push([u[0],B.y],borda(B,u[0]<B.x?'l':'r')); } else pts.push([B.x,u[1]],borda(B,u[1]<B.y?'t':'b')); return pts; }
  const dx=B.x-A.x, dy=B.y-A.y, sobY=Math.abs(dy)<(A.h+B.h)/2-10, sobX=Math.abs(dx)<(A.w+B.w)/2-10;
  if(!data.v && !sobX && (sobY||Math.abs(dx)>Math.abs(dy))){ const s=Math.sign(dx), p0=borda(A,s>0?'r':'l'), p3=borda(B,s>0?'l':'r');
    if(Math.abs(p0[1]-p3[1])<3) return [p0,[p3[0],p0[1]]]; const mx=p3[0]-s*44; return [p0,[mx,p0[1]],[mx,p3[1]],p3]; }
  const s=Math.sign(dy)||1, p0=borda(A,s>0?'b':'t'), p3=borda(B,s>0?'t':'b');
  if(Math.abs(p0[0]-p3[0])<3) return [p0,[p0[0],p3[1]]]; const my=(p0[1]+p3[1])/2; return [p0,[p0[0],my],[p3[0],my],p3];
}
function caminho(pts){ let d=`M${pts[0][0]} ${pts[0][1]}`;
  for(let i=1;i<pts.length-1;i++){ const [px,py]=pts[i-1],[cx,cy]=pts[i],[nx,ny]=pts[i+1]; const r=Math.min(12,Math.hypot(cx-px,cy-py)/2,Math.hypot(nx-cx,ny-cy)/2);
    d+=` L${cx-Math.sign(cx-px)*r} ${cy-Math.sign(cy-py)*r} Q${cx} ${cy} ${cx+Math.sign(nx-cx)*r} ${cy+Math.sign(ny-cy)*r}`; }
  const l=pts[pts.length-1]; return d+` L${l[0]} ${l[1]}`; }
function meio(pts,data){
  if(data.bus!=null){ const s=Math.sign(pts[2][0]-pts[1][0]); return [pts[1][0]+s*62,pts[1][1]]; }
  let best=-1,m=pts[0]; for(let i=1;i<pts.length;i++){ const L=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); if(L>best){best=L;m=[(pts[i][0]+pts[i-1][0])/2,(pts[i][1]+pts[i-1][1])/2];} } return m; }
export function Linha({source,target,data={}}){
  const sn=useInternalNode(source), tn=useInternalNode(target); if(!sn||!tn) return null;
  const pts=rota(ret(sn),ret(tn),data), d=caminho(pts), [mx,my]=meio(pts,data), ativa=data.ativa;
  return html`<g>
    <path class=${'linha'+(ativa?' ativa':'')+(data.host?' host':'')+(data.enc?' enc':'')} d=${d} markerEnd=${ativa?'url(#setaA)':'url(#seta)'}/>
    ${ativa && !data.enc && html`<path class=${'onda'+(data.rev?' rev':'')} d=${d} pathLength="100"/>`}
    <path d=${d} fill="none" stroke="transparent" stroke-width="14"/>
    ${data.r && (!(data.host||data.foco)||ativa) && html`<${EdgeLabelRenderer}><div class=${'rot'+(ativa?' ativa':'')+(/_$/.test(data.r)?' mono':'')} style=${{transform:`translate(-50%,-50%) translate(${mx}px,${my}px)`,opacity:data.apagada?.12:1}}>${data.r}</div></${EdgeLabelRenderer}>`}
  </g>`;
}
