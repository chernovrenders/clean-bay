import {run as R,b} from './lib10.mjs';
export {b};
export const start=async(map='town',car=0,o={})=>{const r=await R(o.w||1100,o.h||620,o.tag||'t',!!o.touch,{level:o.level||4,done:1,coins:o.coins??9000,place:map,seen:1,up:{hero:1,truck:+car,jump:o.jump??1,...(o.up||{})}});const {p,go}=r;
await p.evaluate(()=>{__g.S.bins=1;__g.play();0});await go(50);if(await p.evaluate(()=>__g.S.mode==='garage')){await p.evaluate(m=>{__g.openMap();document.querySelector('#map [data-k='+m+']').click();0},map);await go(60)}
await p.evaluate(()=>{window.ev=async(n,f)=>{for(let i=0;i<n;i++){f&&f(i);__g.step(.033);for(let k=0;k<6;k++)await 0}};window.put=(x,z,h,v=0)=>{const S=__g.S;S.x=x;S.z=z;S.h=h;S.v=v;S.y=0;S.vy=0;S.fl=0;S.pg=S.pb=0};0});return r};
