const S = require('../js/silabas.js');
// [palavra, nº de sílabas gramaticais, sílaba tônica (1 = primeira)]
const W = [
['casa',2,1],['café',2,2],['coração',3,3],['saúde',3,2],['saída',3,2],['rainha',3,2],['ruim',2,2],['cair',2,2],['juiz',2,2],['país',2,2],
['pais',1,1],['raiz',2,2],['ainda',3,2],['muito',2,1],['cuidado',3,2],['poeta',3,2],['piano',3,2],['história',4,2],['praia',2,1],['joia',2,1],
['meio',2,1],['quando',2,1],['guerra',2,1],['água',2,1],['linguiça',3,2],['aquele',3,2],['Uruguai',3,3],['iguais',2,2],['chuva',2,1],['filho',2,1],
['banho',2,1],['carro',2,1],['pássaro',3,1],['psicologia',5,4],['ritmo',2,1],['advogado',4,3],['pneu',1,1],['digno',2,1],['amor',2,2],['feliz',2,2],
['papel',2,2],['jardim',2,2],['atum',2,2],['jovens',2,1],['também',2,2],['homem',2,1],['órfão',2,1],['mãe',1,1],['pão',1,1],['leões',2,2],
['lâmpada',3,1],['saudade',3,2],['Deus',1,1],['louvor',2,2],['adoração',4,4],['glória',3,1],['espírito',4,2],['Jesus',2,2],['Senhor',2,2],['oração',3,3],
['contribuinte',5,4],['egoísmo',4,3],['caiu',2,2],['voo',2,1],['leem',2,1],['ideia',3,2],['herói',2,2],['chapéu',2,2],['bíblia',3,1],['atleta',3,2],
['compreender',4,4],['enxaguou',3,3],['quais',1,1],['tranquilo',3,2],['Raul',2,2],['moinho',3,2],['Paulo',2,1],['ruins',2,2],['fé',1,1],['louvai',2,2],
['sair',2,2],['saiu',2,2],['teatro',3,2],['mágoa',3,1],['série',3,1],['item',2,1],['coelho',3,2],['baú',2,2],['Piauí',3,3],['faísca',3,2],
['ninguém',2,2],['obrigado',4,3],['abstrato',3,2],['subir',2,2],['adoro',3,2],['louvor',2,2],['perdão',2,2],['milagre',3,2],['caminho',3,2],['vitória',4,2]
];
// versos com contagem poética conhecida (escansão clássica)
const V = [
['Minha terra tem palmeiras',7],['Onde canta o sabiá',7],['As aves que aqui gorjeiam',7],['Não gorjeiam como lá',7],['Nosso céu tem mais estrelas',7],
['Não permita Deus que eu morra',7],['Sem que eu volte para lá',7],['As armas e os barões assinalados',10],['Que da ocidental praia lusitana',10],['Por mares nunca dantes navegados',10],
['De tudo, ao meu amor serei atento',10],['Antes, e com tal zelo, e sempre, e tanto',10],['Que mesmo em face do maior encanto',10],['Dele se encante mais meu pensamento',10],
['Ouviram do Ipiranga as margens plácidas',10],['De um povo heroico o brado retumbante',10],['Ora (direis) ouvir estrelas! Certo',10],['Quero vivê-lo em cada vão momento',10],
['E rir meu riso e derramar meu pranto',10],['Eu quero amar, amar perdidamente',10],
['Se eu morresse amanhã, viria ao menos',10],['Fechar meus olhos minha triste irmã',10],['Amor é fogo que arde sem se ver',10],['É ferida que dói e não se sente',10],['É um contentamento descontente',10],['É dor que desatina sem doer',10],
['Eu sou o arroz, eu sou o feijão',9]
];
let ok=0, tot=0, fails=[];
for (const [w,n,s] of W){ const r=S.silabar(w); tot++; const good = r.syl.length===n && r.stress+1===s; if(good) ok++; else fails.push(w+': '+r.syl.join('-')+' tônica '+(r.stress+1)+' (esperado '+n+'/'+s+')'); }
let okv=0;
for (const [l,n] of V){ const r=S.analisarVerso(l); tot++; if(r.poet===n){ok++;okv++;} else fails.push('"'+l+'": '+r.poet+' ['+r.silabas.map(x=>x.ton?x.t.toUpperCase():x.t).join('-')+'] (esperado '+n+')'); }
// rimas
const R=[['amor','flor',1],['coração','perdão',1],['luz','Jesus',1],['papel','céu',1],['vida','linda',2],['beijo','desejo',2],['bem','também',1],['paz','mais',2],['casa','brasa',1],['massa','casa',2]];
for (const [a,b,k] of R){ tot++; const x=S.rimaPalavra(a), y=S.rimaPalavra(b); const got = x.perfeita===y.perfeita?1:(x.toante===y.toante?2:0); if(got===k) ok++; else fails.push('rima '+a+'/'+b+': '+got+' esperado '+k+' '+JSON.stringify([x,y])); }
console.log('palavras '+(W.length-fails.filter(f=>!f.startsWith('"')&&!f.startsWith('rima')).length)+'/'+W.length+' · versos '+okv+'/'+V.length+' · total '+ok+'/'+tot+' = '+(100*ok/tot).toFixed(1)+'%');
fails.forEach(f=>console.log('  ✗ '+f));
if (process.argv[2]==='--strict' && ok<tot) process.exit(1);
