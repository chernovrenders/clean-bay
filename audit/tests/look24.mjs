import fs from 'fs';const old=process.argv[4]==='o';const {start,b}=await import(old?'./lib11o.mjs':'./lib11.mjs');
const [map='town',car='3']=process.argv.slice(2);const T={town:[[-22,30,-1.57],[10,-28,1.57],[40,5,0],[60,30,0]]};
const {p,shot,go}=await start(map,+car,{tag:(old?'old_':'v24_')+map+'a',w:1100,h:506,touch:true});await go(30);
await shot('1');for(const [i,[x,z,h]] of (T[map]||T.town).entries()){await p.evaluate(([x,z,h])=>{const q=__q(x,z);put(q.x,q.z,q.h);__g.snap();0},[x,z,h]);await go(20);await shot('p'+i)}
await b.close();
