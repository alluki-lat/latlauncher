// Прогон баланса Wildhex ботами: node balance.mjs arena|siege [матчей] [сложность 0-2] [героев в осаде 1-3]
import { Sim } from '../../games/wildhex/js/sim.js?v=2';
import { HEROES } from '../../games/wildhex/js/data.js?v=2';
const mode=process.argv[2]||'arena', N=+process.argv[3]||3, diff=+(process.argv[4]??1), np=+process.argv[5]||3;
let W=[0,0,0]; const agg=HEROES.map(()=>({n:0,k:0,d:0,a:0,dd:0,dt:0,tot:0,w:0})); let tt=0;
for(let g=0;g<N;g++){
 const ps=[];
 if(mode==='arena'){const A=[0,1,2,3].sort(()=>Math.random()-.5),B=[0,1,2,3].sort(()=>Math.random()-.5);for(let i=0;i<3;i++)ps.push({ty:A[i],tm:0,bot:1},{ty:B[i],tm:1,bot:1})}
 else {const A=[0,1,2,3].sort(()=>Math.random()-.5);for(let i=0;i<np;i++)ps.push({ty:A[i],tm:0,bot:1})}
 const s=new Sim({mode,diff,players:ps}); const t0=Date.now(); let mu=0,log=[];
 while(!s.over&&s.t<(mode==='arena'?1800:2400)){s.step(1/30);mu=Math.max(mu,s.U.length);for(const e of s.ev){if(e.t==='ann')log.push(Math.round(s.t)+':'+e.a+(e.ty??'')+(e.tm??'')+(e.w??''))}s.ev.length=0;for(const u of s.U)if(!isFinite(u.x+u.y+u.z+u.hp)){console.log('NaN',u.k,u.ty,u);process.exit(1)}}
 console.log(mode,'t',Math.round(s.t),'win',s.gs.end,'wave',s.gs.w,'maxU',mu,'ms',Date.now()-t0,mode==='arena'?s.gs.k:'tree '+Math.round(s.tree.hp)+' pads '+s.gs.pads);
 console.log('  ',log.filter(x=>!/wave|clear/.test(x)||/5$/.test(x)).join(' '));
 for(const h of s.H){const a=agg[h.ty];a.n++;a.k+=h.kl;a.d+=h.de;a.a+=h.as;a.dd+=h.dd;a.dt+=h.dt;a.tot+=h.tot;if(mode==='arena'&&s.gs.end===h.tm)a.w++}
}
HEROES.forEach((h,i)=>{const a=agg[i];if(a.n)console.log(h.n.padEnd(8),'n',a.n,'win',(a.w/a.n).toFixed(2),'K/D/A',(a.k/a.n).toFixed(1),(a.d/a.n).toFixed(1),(a.a/a.n).toFixed(1),'dmg',Math.round(a.dd/a.n),'taken',Math.round(a.dt/a.n),'souls',Math.round(a.tot/a.n))});
