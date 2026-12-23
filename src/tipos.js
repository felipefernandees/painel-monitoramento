// Frentes do seu negócio: viram os filtros do topo. Troque os nomes (e as chaves) pelas suas.
export const DONO = {pessoal:{t:'Pessoal',cor:'#007aff'}, empresa:{t:'Empresa',cor:'#5856d6'}, clientes:{t:'Clientes',cor:'#ff9500'}};
export const TIPOS = {sistema:'Sistema',banco:'Banco de dados',hospedagem:'Hospedagem',servidor:'Servidor',automacao:'Automação',canal:'Canal',ia:'IA',maquina:'Máquina',local:'Roda na máquina',servico:'Serviço',ferramenta:'Ferramenta em teste'};
export const NOVO = {sistema:'Sistema novo',banco:'Banco novo',hospedagem:'Hospedagem nova',servidor:'Servidor novo',automacao:'Automação nova',canal:'Canal novo',ia:'IA nova',maquina:'Máquina nova',servico:'Serviço novo',ferramenta:'Ferramenta nova'};
export const ST = {'no ar':['No ar','#34c759'], pausado:['Pausado','#ff9500'], desligado:['Desligado','#8e8e93'], teste:['Em teste','#af52de'], chegando:['Chegando','#007aff'], conferir:['A conferir','#ff9500'], fora:['Fora do ar','#ff3b30']};
export const PRETO = '#1d1d1f';
// cor do bloco e cor do texto dele
export const CORES = [['#007aff','#0062cc'],['#5856d6','#4644b8'],['#af52de','#8e3bb8'],['#ff2d55','#d1193f'],['#ff3b30','#c4271d'],['#ff9f0a','#a86500'],['#ac8e68','#7d6748'],['#34c759','#1f8a3e'],['#30b0c7','#1b7d90'],['#8e8e93','#636366'],['#1d1d1f','#f5f5f7']];
// o que cada peça faz: é isso que mostra onde uma ferramenta nova encaixa
export const FAZ = {agentes:'Roda agentes',conversa:'Conversa com IA',navega:'Usa navegador e computador',rotina:'Roda rotina sozinha',liga:'Liga um sistema no outro',midia:'Gera imagem e vídeo',whats:'Fala no WhatsApp',email:'Lê e responde e-mail',publica:'Publica nas redes',nota:'Guarda conhecimento',dados:'Guarda dados',hospeda:'Põe sistema no ar',venda:'Vende e cobra'};
export const COR_ACH = {Unificar:'#007aff',Limpar:'#34c759',Conferir:'#ff9500',Risco:'#ff3b30'};

export const encaixes = (n, nodes) => { const f = n?.data.faz || []; if (!f.length) return [];
  return nodes.filter(o => o.type === 'obj' && o.id !== n.id && !o.data.vaga).map(o => ({ id: o.id, o, c: (o.data.faz || []).filter(x => f.includes(x)) })).filter(m => m.c.length).sort((a, b) => b.c.length - a.c.length); };
export const falta = d => { if (!d.tipo || d.vaga || d.status === 'desligado' || ['maquina','local','sistema','ferramenta'].includes(d.tipo)) return [];
  const f = []; if (!d.plano) f.push('plano'); if (d.custo == null) f.push('custo'); return f; };
export const hospedeiro = (id, edges, by) => by[edges.find(e => e.source === id && e.data?.host)?.target];
export const dinheiro = d => `${d.moeda === 'BRL' ? 'R$' : 'US$'} ${Number(d.custo).toLocaleString('pt-BR')}`;
export const total = (nodes, moeda) => Math.round(nodes.reduce((s, n) => s + ((n.data.moeda || 'USD') === moeda ? n.data.custo || 0 : 0), 0)).toLocaleString('pt-BR');

export function markdown(nodes, edges, achados) {
  const objs = nodes.filter(n => n.type === 'obj' && !n.data.vaga), by = Object.fromEntries(objs.map(n => [n.id, n])), ponto = s => /[.!?]$/.test(s) ? s : s + '.';
  let md = `# Meu ecossistema (exportado em ${new Date().toISOString().slice(0, 10)})\n\nMapa da infra: o que existe, onde roda, que banco usa e como se liga. Sem credenciais.\n\n`;
  Object.entries(TIPOS).forEach(([t, nome]) => { const os = objs.filter(n => n.data.tipo === t); if (!os.length) return; md += `## ${nome}\n\n`;
    os.forEach(n => { const d = n.data, p = [];
      const bancos = edges.filter(e => e.source === n.id && by[e.target]?.data.tipo === 'banco').map(e => by[e.target].data.n);
      p.push(`Frente: ${d.g.map(x => DONO[x]?.t).filter(Boolean).join(', ') || 'todas'}.`, `Status: ${(ST[d.status] || ST['no ar'])[0]}.`);
      if (d.tec) p.push(`Tecnologia: ${d.tec}.`); if (d.url) p.push(`Endereço: ${d.url}.`);
      const h = hospedeiro(n.id, edges, by); if (h) p.push(`Hospedado em: ${h.data.n}.`); if (d.git) p.push(`Código: ${d.git}.`); if (bancos.length) p.push(`Banco: ${bancos.join(', ')}.`);
      if (d.plano) p.push(`Plano: ${d.plano}${d.custo != null ? ` (${dinheiro(d)}/mês)` : ''}.`); if (d.q) p.push(`Uso: ${d.q[0]}, ${d.q[1]} de ${d.q[2]} ${d.q[3]}.`);
      if (d.faz?.length) p.push(`Faz: ${d.faz.map(f => FAZ[f]).join(', ')}.`); if (d.porque) p.push(`Decisão: ${ponto(d.porque)}`); if (d.alerta) p.push(`Atenção: ${ponto(d.alerta[0])}`);
      md += `- **${d.n}**: ${d.desc ? ponto(d.desc) + ' ' : ''}${p.join(' ')}\n`; }); md += '\n'; });
  md += `## Ligações\n\n`; edges.filter(e => !e.data?.host && by[e.source] && by[e.target]).forEach(e => { md += `- ${by[e.source].data.n} → ${by[e.target].data.n}${e.data?.r ? ` (${e.data.r})` : ''}\n`; });
  const ab = achados.filter(a => !a.feito); if (ab.length) { md += `\n## O que dá pra melhorar\n\n`; ab.forEach(a => { md += `- **${a.t}: ${a.n}.** ${a.x}\n`; }); }
  return md;
}
