// How the truck is driven on a touch screen: several kinds of steering and pedals to choose from, and one menu for everything else.
import { rect, vp, fit } from './view.js';
const $ = (id) => document.getElementById(id),
  cl = (v, a, b) => Math.max(a, Math.min(b, v));
const ARR = (f) =>
  `<svg viewBox="0 0 100 100" ${f ? 'style="scale:-1 1"' : ''}><path d="M61 20Q68 15 68 25V75Q68 85 61 80L27 56Q20 50 27 44Z" fill="#fff" stroke="#0b6d63" stroke-width="5" stroke-linejoin="round"/></svg>`;
const HAS = { s: ['drive', 'stick', 'arrows'], p: ['metal', 'round'] };
export const STEER = {
    drive: 'One stick',
    arrows: 'Arrows + pedals',
    slide: 'Slider',
    stick: 'Stick + pedals',
    finger: 'Finger drag',
    wheel: 'Wheel',
  },
  PEDAL = { metal: 'Pedals', round: 'Buttons', lever: 'Lever' };
const RUB = (n, w) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<rect x="${50 - w / 2}" y="${22 + (i * 72) / n}" width="${w}" height="${(72 / n) * 0.52}" rx="${(72 / n) * 0.26}" fill="#fff" fill-opacity=".34"/>`,
  ).join('');
const PAD = (a, b, h, n) =>
  `<svg viewBox="0 0 100 ${h}" preserveAspectRatio="none"><defs><linearGradient id="g${a.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="chr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9d3dd"/><stop offset=".6" stop-color="#f4f8fb"/><stop offset="1" stop-color="#9fadba"/></linearGradient></defs><rect x="2" y="2" width="96" height="${h - 4}" rx="22" fill="url(#chr)"/><rect x="10" y="10" width="80" height="${h - 20}" rx="16" fill="url(#g${a.slice(1)})"/>${Array.from(
    { length: n },
    (_, i) => {
      const s = (h - 44) / n,
        y = 22 + i * s;
      return `<rect x="22" y="${y + 3}" width="56" height="${s * 0.55}" rx="${s * 0.27}" fill="#0004"/><rect x="22" y="${y}" width="56" height="${s * 0.55}" rx="${s * 0.27}" fill="#fff" fill-opacity=".62"/>`;
    },
  ).join('')}</svg>`;
const UP = (d, c) =>
  `<svg viewBox="0 0 100 100" ${d ? 'style="scale:1 -1"' : ''}><path d="M50 18Q55 18 59 23L82 51Q87 60 77 60H64V76Q64 83 57 83H43Q36 83 36 76V60H23Q13 60 18 51L41 23Q45 18 50 18Z" fill="#fff" stroke="${c}" stroke-width="5" stroke-linejoin="round"/></svg>`;
const CSS = `#wheel{display:none}.s-wheel #wheel{display:block}.s-wheel #hrn{display:none}
#str{position:fixed;left:calc(16px + env(safe-area-inset-left));bottom:calc(16px + env(safe-area-inset-bottom));display:flex;gap:14px;transition:opacity .3s,translate .3s;touch-action:none}.busy #str,.busy #hrn{opacity:0;translate:0 40px;pointer-events:none}.busy #str *{pointer-events:none!important}
.sa{width:clamp(96px,30vmin,150px);aspect-ratio:1;border-radius:34%;background:linear-gradient(#2fd0bd,#12a594);border:6px solid #fff;box-shadow:0 10px 0 #0b6d63,0 16px 18px #0a3a4a44;display:grid;place-items:center;touch-action:none}.sa svg{width:78%}.sa.dn{translate:0 8px;box-shadow:0 2px 0 #0b6d63}
#sld{position:relative;width:clamp(230px,70vmin,340px);height:clamp(84px,25vmin,120px);border-radius:99px;background:#fffaf0;box-shadow:inset 0 5px 0 #0b4a4426,0 8px 0 #0b4a4444;touch-action:none}#sld:before,#sld:after{content:"";position:absolute;top:50%;width:16%;aspect-ratio:1;translate:0 -50%;background:#c6d8d2;clip-path:polygon(70% 8%,70% 92%,12% 50%);left:4%}#sld:after{left:auto;right:4%;scale:-1 1}#sld b,#stk b{position:absolute;left:50%;top:50%;height:88%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff2b8,#ffc21f 48%,#f0a000);border:6px solid #fff;box-shadow:0 7px 0 #d98e00;transform:translateX(var(--x,0px))}
#stk{position:relative;width:clamp(150px,46vmin,220px);aspect-ratio:1;border-radius:50%;background:radial-gradient(#fffaf0d0 55%,#fffaf0);border:7px solid #fff;box-shadow:0 8px 0 #0b4a4444,inset 0 0 0 5px #12a59455;touch-action:none}#stk b{height:52%;background:radial-gradient(circle at 36% 28%,#a4f3e6,#1fbfac 50%,#0f8f80);box-shadow:0 8px 0 #0b6d63;transform:translate(var(--x,0px),var(--y,0px))}
#hrn{position:fixed;left:calc(16px + env(safe-area-inset-left));bottom:calc(34px + clamp(96px,30vmin,150px) + env(safe-area-inset-bottom));width:clamp(56px,16vmin,78px);aspect-ratio:1;border-radius:50%;background:var(--y);border:5px solid #fff;box-shadow:0 6px 0 #d98e00;display:grid;place-items:center;transition:opacity .3s,translate .3s;touch-action:none}#hrn svg{width:62%}#hrn.dn{translate:0 4px;box-shadow:0 2px 0 #d98e00}.s-finger #hrn{bottom:calc(18px + env(safe-area-inset-bottom));width:clamp(72px,21vmin,100px)}.s-stick #hrn{bottom:calc(36px + clamp(150px,46vmin,220px) + env(safe-area-inset-bottom))}
#ped .pd{transition:transform .1s,box-shadow .1s}.p-metal .pd{border:0;background:none!important;box-shadow:none!important;width:clamp(84px,25vmin,124px);place-content:stretch;filter:drop-shadow(0 9px 0 #0b3a4a66);transform-origin:50% 100%;transform:perspective(420px) rotateX(10deg)}.p-metal .pd svg{width:100%;height:100%}.p-metal #gas{height:clamp(140px,44vmin,210px)}.p-metal #brk{height:clamp(96px,29vmin,140px)}.p-metal .pd.dn{transform:perspective(420px) rotateX(34deg);filter:drop-shadow(0 2px 0 #0b3a4a66)}
.p-round .pd{border-radius:50%;border:7px solid #fff;padding:0;aspect-ratio:1;height:auto!important}.p-round #gas{width:clamp(118px,37vmin,176px);background:linear-gradient(#7be886,#38b84a)}.p-round #brk{width:clamp(78px,23vmin,112px);background:linear-gradient(#ff958a,#ee4f40)}.p-round .pd svg{width:clamp(56px,20vmin,110px);max-width:78%;justify-self:center}.p-round #brk svg{width:clamp(44px,14vmin,72px)}
.p-lever #gas,.p-lever #brk{display:none}#thr{display:none}.p-lever #thr{display:block;position:relative;width:clamp(92px,28vmin,134px);height:clamp(190px,60vmin,290px);border-radius:46px;background:linear-gradient(#bff0c4 0 58%,#fffaf0 58% 66%,#ffc9c2 66%);border:7px solid #fff;box-shadow:0 9px 0 #0b4a4444;touch-action:none}#thr b{position:absolute;left:50%;top:62%;width:84%;aspect-ratio:1.25;translate:-50% -50%;border-radius:28px;background:radial-gradient(circle at 36% 24%,#ff9c8c,#e5342b 58%,#b81f18);border:5px solid #fff;box-shadow:0 9px 0 #8d1510;transform:translateY(var(--y,0px))}#thr i{position:absolute;left:50%;translate:-50% 0;width:34%;top:5%;opacity:.8}#thr i+i{top:auto;bottom:3%}#thr i svg{width:100%}
.p-metal #act{right:calc(46px + 2*clamp(84px,25vmin,124px) + env(safe-area-inset-right))}.p-round #act{right:calc(48px + clamp(118px,37vmin,176px) + clamp(78px,23vmin,112px) + env(safe-area-inset-right))}.p-lever #act{right:calc(34px + clamp(92px,28vmin,134px) + env(safe-area-inset-right))}.p-lever #nitro{right:calc(100% + 24px);bottom:calc(clamp(104px,25vmin,148px) + 34px)}.s-finger #act{right:calc(34px + clamp(84px,25vmin,124px) + env(safe-area-inset-right))}.s-finger #nitro{right:0;bottom:calc(100% + 16px)}
.s-finger #gas,.s-finger #thr{display:none!important}.s-finger #brk{display:grid!important}
#mb{top:14px}#mnu{position:fixed;right:calc(14px + env(safe-area-inset-right));top:80px;display:none;grid-template-columns:repeat(4,1fr);gap:8px 10px;background:#fffaf0f2;border-radius:28px;padding:14px;box-shadow:0 9px 0 #0b4a4444;z-index:3}#mnu.on{display:grid}#mnu label{display:grid;justify-items:center;gap:3px;font-size:12px;width:66px;text-align:center;line-height:1.05}#mnu button{position:relative!important;inset:auto!important;right:auto!important;top:auto!important;margin:0!important;width:50px!important;height:50px!important;aspect-ratio:1;border-radius:17px!important;background:#e3f1ec;box-shadow:0 4px 0 #0b4a4433}#mnu button.sel{background:var(--y)}#mnu kbd{display:none}#mnu svg{width:62%}.mini #mnu,.busy #mnu,#hud.hide #mnu{display:none}#tools{display:none}#nb{display:none}
#qk{position:fixed;top:14px;right:calc(62px + env(safe-area-inset-right));display:flex;gap:6px;transition:opacity .3s}#qk .tl{width:42px;border-radius:14px;opacity:.92;box-shadow:0 4px 0 #0b4a4433}.busy #qk{opacity:.35}.busy #qk *{pointer-events:none!important}.mini #say{top:74px!important}.mini #qk,.mini #mtr,.mini #jmp{display:none}
#say{top:106px}#top{flex-direction:column;align-items:center;gap:7px}#mtr{display:flex;gap:8px}.mt{display:flex;align-items:center;gap:6px;background:var(--w);border-radius:99px;padding:3px 10px 3px 6px;box-shadow:0 3px 0 #0b4a4433;font-size:13px}.mt svg{width:20px;height:20px}.mt i{width:clamp(56px,13vmin,92px);height:11px;border-radius:9px;background:linear-gradient(90deg,var(--c,#ff8a1f) var(--k,0%),#dfe3dc 0)}#mt2 i{--c:hsl(var(--h,60) 72% 46%)}.mt b{min-width:31px;text-align:right}.mt.full{animation:beat .6s infinite}.mt.full i{--c:#e5342b}
#shop .gh{flex:0 0 auto;align-self:stretch;width:34px;border-radius:16px;background:#0f8f7d;box-shadow:0 6px 0 #0b4a4455;display:grid;place-items:center;font-style:normal;color:#fff;font-weight:900;font-size:clamp(14px,2.8vmin,18px)}#shop .gh span{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap}#pui{display:none}.photo #pui{display:block}.photo #hud,.photo #qk,.photo #jmp,.photo #fly,.photo #str,.photo #gas,.photo #brk,.photo #nitro,.photo #horn,.photo #act,.photo .ic,.photo #mnu,.photo #ped,.photo #coins,.photo #tools,.photo #lev{display:none!important}#pshot{position:fixed;right:calc(26px + env(safe-area-inset-right));top:50%;translate:0 -50%;width:clamp(70px,19vmin,104px);aspect-ratio:1;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 6px #ffffff66,0 6px 18px #0005;z-index:6}#pshot::after{content:'';position:absolute;inset:9%;border-radius:50%;background:#ff5f5a}#pshot:active::after{inset:15%}#pclose{position:fixed;left:calc(18px + env(safe-area-inset-left));top:calc(16px + env(safe-area-inset-top));width:clamp(46px,12vmin,60px);aspect-ratio:1;border-radius:50%;border:0;background:#fffaf0;color:#173d3a;font-size:24px;font-weight:900;box-shadow:0 4px 0 #0b4a4433;z-index:6}#pfl{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:7}#pfl.on{animation:pfl .5s ease-out}@keyframes pfl{0%{opacity:1}100%{opacity:0}}#pcard{position:fixed;inset:0;display:none;place-items:center;place-content:center;gap:16px;background:#0b2f2c99;z-index:8;touch-action:auto}#pcard.on{display:grid;grid-auto-flow:column}#pcard figure{margin:0;background:#fffdf6;padding:12px 12px 6px;border-radius:10px;box-shadow:0 14px 40px #0007;rotate:-2deg;animation:pcd .45s cubic-bezier(.3,1.5,.5,1)}@keyframes pcd{0%{scale:.6;opacity:0}100%{scale:1;opacity:1}}#pcard img{display:block;max-width:min(72vw,1100px);max-height:68vh;border-radius:4px;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto;pointer-events:auto}#pcard figcaption{font-weight:900;color:#12a594;text-align:center;font-size:20px;padding:6px}#pcard>div{display:grid;gap:14px}#pcard button{width:clamp(56px,15vmin,78px);aspect-ratio:1;border-radius:50%;border:4px solid #fff;display:grid;place-items:center;padding:0}#pcard button svg{width:62%}#pcard #px{position:fixed;right:calc(16px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));width:clamp(46px,12vmin,60px);background:#fffaf0;color:#173d3a;font-size:24px;font-weight:900;z-index:9}#psave{background:#45c95a}#pback{background:#ff8a3c}@media(orientation:portrait){#pcard.on{grid-auto-flow:row}#pcard>div{grid-auto-flow:column;justify-content:center}#pshot{right:auto;left:50%;top:auto;bottom:calc(34px + env(safe-area-inset-bottom));translate:-50% 0}}#fly{display:none;position:fixed;left:calc(40px + 2*clamp(40px,11vmin,60px) + env(safe-area-inset-left));bottom:calc(30px + clamp(104px,31vmin,168px) + env(safe-area-inset-bottom));flex-direction:column;gap:8px;transition:opacity .3s}.hov #fly{display:flex}#fly button{position:relative;width:clamp(44px,12vmin,64px);aspect-ratio:1;border-radius:18px;background:#19b7d8;border:3px solid #fff;box-shadow:0 4px 0 #0c7f9a;display:grid;place-items:center;touch-action:none;padding:0}#fly button{pointer-events:auto}#fly #cwb{display:none;background:#45c95a;box-shadow:0 4px 0 #2a8a3c;order:-1}#fly #cwb.on{display:grid}#fly #cwb svg{width:78%}#fly #cwb b{position:absolute;left:-9px;top:-9px;min-width:24px;height:24px;border-radius:99px;background:#ff5f5a;border:2px solid #fff;color:#fff;font-size:14px;line-height:20px;text-align:center}#fly button.dn{translate:0 4px;box-shadow:0 1px 0 #0c7f9a}#fly svg{width:64%}#fly kbd{position:absolute;right:-7px;top:-8px}.busy #fly{opacity:0;pointer-events:none}.busy #fly *{pointer-events:none!important}.mini #fly{display:none}@media(pointer:coarse){#fly kbd{display:none}}.s-arrows #fly{bottom:calc(32px + clamp(64px,19vmin,104px) + env(safe-area-inset-bottom))}.s-finger #fly{left:calc(42px + clamp(72px,21vmin,100px) + clamp(40px,11vmin,60px) + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom))}#jmp{display:none;position:fixed;left:calc(28px + clamp(40px,11vmin,60px) + env(safe-area-inset-left));bottom:calc(30px + clamp(104px,31vmin,168px) + env(safe-area-inset-bottom));width:clamp(40px,11vmin,60px);aspect-ratio:1;border-radius:50%;background:#8a5cf0;border:3px solid #fff;box-shadow:0 4px 0 #5a2fc0;place-items:center;transition:opacity .3s,translate .3s;opacity:.92;touch-action:none}.jump #jmp{display:grid}#jmp svg{width:66%}#jmp.dn{translate:0 4px;box-shadow:0 1px 0 #5a2fc0}.busy #jmp{opacity:0;translate:0 40px;pointer-events:none}.s-arrows #jmp{bottom:calc(32px + clamp(64px,19vmin,104px) + env(safe-area-inset-bottom))}.s-finger #jmp{left:calc(30px + clamp(72px,21vmin,100px) + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom))}#nitro.low{filter:grayscale(.75);opacity:.7;animation:none!important}#coins{padding-right:18px}
#cpk{position:fixed;inset:0;display:none;z-index:7;background:#0a4c52ee;flex-direction:column;align-items:center;justify-content:safe center;gap:8px;padding:10px;overflow:auto;touch-action:pan-x pan-y}#cpk.on{display:flex}#cpk h3{color:#fff;margin:2px 0;font-size:clamp(17px,5vmin,28px)}#cpk div{display:flex;gap:10px;justify-content:center}#cpk button{width:clamp(96px,27vmin,150px);background:var(--w);border-radius:20px;border:5px solid #0000;padding:7px 4px;display:grid;justify-items:center;gap:4px;font-size:clamp(13px,3.6vmin,19px);box-shadow:0 5px 0 #06363a}#cpk button.on{border-color:var(--y);background:#fff3c8}#cpk button svg{height:clamp(44px,14vmin,84px);width:auto}#cpk #cx{position:absolute;right:16px;top:12px;width:54px;height:54px;border-radius:50%;padding:0;place-items:center;font-size:24px}
/* small and light: the road matters more than the buttons; the finger area is wider than the picture */
#str,#ped,#hrn{opacity:.86}#stk{width:clamp(104px,31vmin,168px);border-width:4px;background:#fffaf066;box-shadow:0 4px 0 #0b4a4430,inset 0 0 0 3px #12a59440}#stk b{height:46%;border-width:4px;box-shadow:0 5px 0 #0b6d63}#str{gap:10px}#str:after{content:"";position:absolute;inset:-26px -30px -16px -16px;z-index:-1}
.sa{width:clamp(64px,19vmin,104px);border-width:4px;box-shadow:0 6px 0 #0b6d63}.sa.dn{translate:0 5px}
#ped{gap:10px}.p-metal .pd{width:clamp(50px,15vmin,82px);filter:drop-shadow(0 5px 0 #0b3a4a55)}.p-metal #gas{height:clamp(88px,27vmin,148px)}.p-metal #brk{height:clamp(62px,19vmin,104px)}.p-round .pd{border-width:4px}.p-round #gas{width:clamp(74px,22vmin,120px)}.p-round #brk{width:clamp(52px,15vmin,82px)}.p-round .pd svg{width:70%}.p-round #brk svg{width:66%}.pd{position:relative}.pd:after{content:"";position:absolute;inset:-14px -5px -16px}#gas:after{right:-16px}#brk:after{left:-14px}
#hrn,.s-stick #hrn{width:clamp(40px,11vmin,60px);border-width:3px;box-shadow:0 4px 0 #d98e00;bottom:calc(30px + clamp(104px,31vmin,168px) + env(safe-area-inset-bottom))}.s-arrows #hrn{bottom:calc(32px + clamp(64px,19vmin,104px) + env(safe-area-inset-bottom))}
#nitro{width:clamp(50px,14vmin,80px);border-width:4px;box-shadow:0 5px 0 #c24a00}#act,.p-metal #act,.p-round #act{width:clamp(68px,19vmin,108px);border-width:5px;box-shadow:0 6px 0 #d98e00}.p-metal #act{right:calc(42px + 2*clamp(50px,15vmin,82px) + env(safe-area-inset-right))}.p-round #act{right:calc(44px + clamp(74px,22vmin,120px) + clamp(52px,15vmin,82px) + env(safe-area-inset-right))}
#mb{width:42px;height:42px;opacity:.9}#mnu{top:64px;gap:7px 6px;padding:10px;border-radius:22px}#mnu label{width:58px;font-size:11px}#mnu button{width:42px!important;height:42px!important;border-radius:14px!important}
@media(max-height:430px){#top{align-items:flex-start;gap:5px}#say{top:88px}#mnu{top:62px;gap:6px 8px;padding:10px}#mb{width:40px;height:40px}#cpk{gap:4px}}/* one stick on the right, everything to press on the left */
.s-drive{--bl:calc(18px + env(safe-area-inset-left));--bb:calc(18px + env(safe-area-inset-bottom));--A:clamp(78px,23vmin,124px);--N:clamp(58px,16vmin,88px);--H:clamp(44px,12vmin,64px)}.s-drive #str{left:auto;right:calc(22px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom))}.s-drive #stk{width:clamp(122px,36vmin,196px)}.s-drive #stk b{height:44%;background:radial-gradient(circle at 36% 28%,#fff2b8,#ffc21f 48%,#f0a000);box-shadow:0 5px 0 #d98e00}.s-drive #str:after{inset:-46px -22px -20px -60px}
.s-drive #gas,.s-drive #brk,.s-drive #thr{display:none!important}.s-drive #ped{left:calc(var(--bl) + var(--A) + 16px);right:auto;bottom:var(--bb);width:var(--N);height:var(--N)}.s-drive #nitro{width:var(--N);right:auto;left:0;bottom:0}.s-drive #act{left:var(--bl)!important;right:auto!important;bottom:var(--bb)!important;width:var(--A)}
.s-drive #hrn{left:var(--bl);width:var(--H);bottom:calc(var(--bb) + var(--A) + 16px)}.s-drive #jmp{left:calc(var(--bl) + var(--A) + 16px + (var(--N) - var(--H))/2);width:var(--H);bottom:calc(var(--bb) + var(--N) + 16px)}.s-drive #fly{left:calc(var(--bl) + var(--H) + 14px);bottom:calc(var(--bb) + var(--A) + 16px)}.s-drive #fly button{width:var(--H)}.s-drive.hov #ped{left:calc(var(--bl) + var(--A) + 16px)}
#sts{position:fixed;inset:0;display:none;place-items:center;background:#0a4c52b0;z-index:8}#sts.on{display:grid}#sts>div{position:relative;background:#fffaf0;border-radius:24px;padding:12px 20px 14px;width:min(94vw,560px);max-height:96vh;overflow:auto;display:grid;gap:9px;touch-action:pan-y}#sts h3{margin:0;font-size:20px;text-align:center}#sts .rw{display:grid;grid-template-columns:86px 1fr;gap:10px;align-items:center;font-size:15px}#sts .sg{display:flex;gap:5px}#sts .sg button{flex:1;background:#e3f1ec;border-radius:13px;padding:8px 2px;font-size:13px;box-shadow:0 3px 0 #0b4a4433}#sts .sg button.on{background:var(--y);box-shadow:0 3px 0 #d98e00}#sts input{appearance:none;-webkit-appearance:none;width:100%;height:16px;border-radius:9px;background:linear-gradient(90deg,#2fd0bd var(--k,50%),#d8e6e0 0);touch-action:none;margin:8px 0}#sts input::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:34px;border-radius:50%;background:#ffc21f;border:4px solid #fff;box-shadow:0 3px 0 #d98e00}#sts .sx{position:absolute;right:12px;top:8px;width:42px;height:42px;border-radius:50%;background:#e3f1ec;font-size:20px}#sts small{opacity:.55;font-size:12px;text-align:center}#sts .lk{display:flex;gap:8px;justify-content:center}#sts .lk button{background:#e3f1ec;border-radius:99px;padding:7px 18px;font-size:13px;box-shadow:0 3px 0 #0b4a4433}#sts .up{justify-self:center;background:#4fce5d;color:#0c3b16;border-radius:99px;padding:8px 34px;font-size:16px;box-shadow:0 4px 0 #2b9a3a}#sts .up.new{animation:beat .8s infinite}#fps{position:fixed;left:50%;bottom:6px;translate:-50% 0;background:#0008;color:#fff;border-radius:8px;padding:2px 8px;font-size:12px;z-index:9;pointer-events:none}
#spb svg{width:62%}#spd{position:fixed;inset:0;display:none;place-items:center;background:#0a4c52b0;z-index:8}#spd.on{display:grid}#spd>div{background:#fffaf0;border-radius:22px;padding:10px 20px 12px;text-align:center;max-width:94vw;max-height:96vh;overflow:auto}#spd h3{margin:0 0 4px;font-size:18px}#spd p{margin:6px 0}#spd table{font-size:clamp(11px,3.3vmin,15px);text-align:left;border-spacing:10px 1px}#spd td+td{font-weight:900;color:#0b6d63}#spd button{margin-top:6px;background:#4fce5d;color:#0c3b16;border-radius:99px;padding:6px 30px}
@media(max-width:560px){#top{align-items:flex-start}#say{top:142px}#qk{gap:4px;right:60px}#qk .tl{width:38px}}`;
const IS = {
  drive:
    '<circle cx="50" cy="48" r="43" fill="#cfe9e3"/><path d="M50 9l9 11H41zM89 48l-11 9V39zM11 48l11-9v18zM50 87l-9-11h18z" fill="#12a594"/><circle cx="54" cy="40" r="19" fill="#ffc21f" stroke="#fff" stroke-width="5"/>',
  arrows:
    '<rect x="4" y="26" width="42" height="42" rx="14" fill="#12a594"/><rect x="54" y="26" width="42" height="42" rx="14" fill="#12a594"/><path d="M31 36v22L15 47zM69 36v22l16-11z" fill="#fff"/>',
  slide:
    '<rect x="4" y="30" width="92" height="36" rx="18" fill="#c6d8d2"/><circle cx="62" cy="48" r="20" fill="#ffc21f" stroke="#fff" stroke-width="5"/>',
  stick:
    '<circle cx="50" cy="48" r="42" fill="#cfe9e3"/><circle cx="62" cy="42" r="22" fill="#12a594" stroke="#fff" stroke-width="5"/>',
  finger:
    '<path d="M14 78Q30 20 74 26" fill="none" stroke="#12a594" stroke-width="8" stroke-dasharray="4 14" stroke-linecap="round"/><path d="M62 26q7-4 10 4l6 18 10 3q7 3 4 11l-6 18q-3 7-11 7H61q-6 0-10-7L41 62q-2-8 7-4l10 5-4-28q0-7 8-9z" fill="#ffd9a8" stroke="#173d3a" stroke-width="4"/>',
  wheel:
    '<circle cx="50" cy="48" r="36" fill="none" stroke="#12a594" stroke-width="13"/><path d="M50 48L18 38M50 48l32-10M50 48v34" stroke="#ffb95a" stroke-width="10"/><circle cx="50" cy="48" r="12" fill="#ffc21f"/>',
  metal:
    '<rect x="8" y="40" width="36" height="46" rx="9" fill="#ff6a5b" stroke="#c9d3dd" stroke-width="6"/><rect x="56" y="10" width="36" height="76" rx="9" fill="#4fce5d" stroke="#c9d3dd" stroke-width="6"/><path d="M66 26h16M66 40h16M66 54h16M66 68h16M18 54h16M18 68h16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
  round:
    '<circle cx="24" cy="64" r="20" fill="#ff6a5b"/><circle cx="68" cy="46" r="30" fill="#4fce5d"/><path d="M68 28l17 21H75v15H61V49H51zM24 76L13 62h22z" fill="#fff"/>',
  lever:
    '<rect x="28" y="4" width="44" height="88" rx="20" fill="#bff0c4"/><path d="M28 60h44v12q0 20-22 20t-22-20z" fill="#ffc9c2"/><rect x="24" y="18" width="52" height="32" rx="14" fill="#e5342b" stroke="#fff" stroke-width="5"/>',
};
export function makeControls(c) {
  const { S, save, keep, sound } = c,
    B = document.body;
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
  const sv = () => (save.ctl ||= { s: 'drive', p: 'metal', v: 3 });
  if (save.ctl && save.ctl.v !== 3) save.ctl = null;
  sv();
  $('wheel').insertAdjacentHTML(
    'beforebegin',
    '<div id="str" class="p"></div><button id="hrn" class="p" aria-label="Horn"></button>',
  );
  $('hrn').innerHTML = $('horn').innerHTML;
  $('brk').insertAdjacentHTML(
    'beforebegin',
    `<div id="thr" class="p"><i>${UP(0, '#2b9a3a')}</i><i>${UP(1, '#cc3d31')}</i><b></b></div>`,
  );
  c.press(
    'hrn',
    () => c.horn(1),
    () => c.horn(0),
  );
  const drag = (e, f, end) => {
    let id = null;
    e.addEventListener('pointerdown', (q) => {
      q.preventDefault();
      q.stopPropagation();
      id = q.pointerId;
      try {
        e.setPointerCapture(id);
      } catch {}
      f(q, 1);
    });
    e.addEventListener('pointermove', (q) => q.pointerId === id && f(q));
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
      e.addEventListener(n, (q) => {
        if (q.pointerId === id) {
          id = null;
          end();
        }
      });
  };
  {
    const t = $('thr'),
      k = t.querySelector('b');
    drag(
      t,
      (q) => {
        const r = rect(t),
          y = cl((q.clientY - r.top - r.height * 0.62) / r.height, -0.42, 0.2);
        k.style.setProperty('--y', y * r.height + 'px');
        S.pg = y < -0.08 ? 1 : 0;
        S.pb = y > 0.06 ? 1 : 0;
      },
      () => {
        S.pg = S.pb = 0;
        k.style.setProperty('--y', '0px');
      },
    );
  }
  function build() {
    const m = sv(),
      e = $('str');
    S.kl = S.kr = S.pg = S.pb = 0;
    S.wheel = false;
    S.pk = 1;
    S.one = m.s === 'drive';
    B.classList.remove(...Object.keys(STEER).map((k) => 's-' + k), ...Object.keys(PEDAL).map((k) => 'p-' + k));
    B.classList.add('s-' + m.s, 'p-' + m.p);
    e.innerHTML = '';
    if (m.s === 'arrows') {
      for (const k of ['kl', 'kr']) {
        const b = document.createElement('button');
        b.className = 'sa';
        b.setAttribute('aria-label', k === 'kl' ? 'Left' : 'Right');
        b.innerHTML = ARR(k === 'kr');
        e.append(b);
      }
      const [a, b] = e.children,
        set = (q) => {
          const r = rect(e),
            l = q.clientX < r.left + r.width / 2;
          S.kl = l ? 1 : 0;
          S.kr = l ? 0 : 1;
          a.classList.toggle('dn', l);
          b.classList.toggle('dn', !l);
        };
      e.ondrag = set;
      e.stop = () => {
        S.kl = S.kr = 0;
        a.classList.remove('dn');
        b.classList.remove('dn');
      };
    }
    // one stick for everything: up goes, sideways goes and turns, down goes back
    if (m.s === 'drive') {
      e.innerHTML = '<div id="stk"><b></b></div>';
      const t = e.firstChild,
        k = t.firstChild;
      let back = false;
      e.ondrag = (q) => {
        const r = rect(t),
          R = r.width * 0.34;
        let x = q.clientX - r.left - r.width / 2,
          y = q.clientY - r.top - r.height / 2;
        const d = Math.hypot(x, y),
          n = Math.min(1, R / (d || 1));
        x *= n;
        y *= n;
        k.style.setProperty('--x', x + 'px');
        k.style.setProperty('--y', y + 'px');
        const g = Math.min(1, d / R),
          a = Math.atan2(x, -y),
          w = Math.abs(a);
        if (g < 0.2) {
          S.pg = S.pb = 0;
          S.wheel = true;
          S.wr = 0;
          return;
        }
        back = back ? w > 1.95 : w > 2.2;
        S.pg = back ? 0 : 1;
        S.pb = back ? 1 : 0;
        S.pk = 0.3 + 0.7 * Math.min(1, (g - 0.2) / 0.65);
        S.wheel = true;
        const u = back ? (Math.PI - w) / 0.95 : w / 1.25;
        S.wr = Math.sign(a) * Math.pow(Math.min(1, Math.max(0, u - 0.07) / 0.93), 1.25) * 1.62;
      };
      e.stop = () => {
        S.wheel = false;
        S.pg = S.pb = 0;
        S.pk = 1;
        back = false;
        k.style.setProperty('--x', '0px');
        k.style.setProperty('--y', '0px');
      };
    }
    if (m.s === 'slide' || m.s === 'stick') {
      e.innerHTML = `<div id="${m.s === 'slide' ? 'sld' : 'stk'}"><b></b></div>`;
      const t = e.firstChild,
        k = t.firstChild;
      e.ondrag = (q) => {
        const r = rect(t),
          R = m.s === 'slide' ? (r.width - r.height) / 2 : r.width * 0.3;
        let x = q.clientX - r.left - r.width / 2,
          y = q.clientY - r.top - r.height / 2;
        if (m.s === 'slide') x = cl(x, -R, R);
        else {
          const d = Math.hypot(x, y),
            n = Math.min(1, R / (d || 1));
          x *= n;
          y *= n;
        }
        k.style.setProperty('--x', x + 'px');
        k.style.setProperty('--y', y + 'px');
        const u = x / R;
        S.wheel = true;
        S.wr = ((Math.sign(u) * Math.max(0, Math.abs(u) - 0.1)) / 0.9) * 1.55;
      };
      e.stop = () => {
        S.wheel = false;
        k.style.setProperty('--x', '0px');
        k.style.setProperty('--y', '0px');
      };
    }
    $('gas').innerHTML = m.p === 'metal' ? PAD('#5fe06e', '#2ba83c', 190, 5) : UP(0, '#2b9a3a');
    $('brk').innerHTML =
      m.p === 'metal' && m.s !== 'finger'
        ? PAD('#ff8377', '#dd3f31', 128, 3)
        : m.p === 'metal'
          ? PAD('#ff8377', '#dd3f31', 128, 3)
          : UP(1, '#cc3d31');
  }
  drag(
    $('str'),
    (q) => $('str').ondrag?.(q),
    () => $('str').stop?.(),
  );
  build();
  // the finger itself shows the way: hold the screen and the truck follows
  {
    const cv = $('c');
    let id = null,
      t0 = 0,
      X = 0,
      Y = 0,
      tm = 0;
    const aim = () => {
      if (S.mode !== 'drive') {
        S.wheel = false;
        S.pg = 0;
        return;
      }
      const u = cl((X - vp.w / 2) / (vp.w * 0.3), -1, 1);
      S.wheel = true;
      S.wr = Math.sign(u) * Math.max(0, Math.abs(u) - 0.06) * 1.5;
      S.pg = 1;
    };
    cv.addEventListener('pointerdown', (q) => {
      if (sv().s !== 'finger' || S.mode !== 'drive' || id !== null) return;
      id = q.pointerId;
      X = q.clientX;
      Y = q.clientY;
      clearTimeout(tm);
      tm = setTimeout(aim, 130);
      t0 = 1;
    });
    addEventListener('pointermove', (q) => {
      if (q.pointerId === id) {
        X = q.clientX;
        if (S.pg) aim();
      }
    });
    const up = (q) => {
      if (q.pointerId === id) {
        id = null;
        clearTimeout(tm);
        S.pg = 0;
        S.wheel = false;
      }
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }
  // ---------- one menu instead of ten buttons
  $('snd').insertAdjacentHTML(
    'beforebegin',
    '<button class="ic p" id="mb" aria-label="Menu"><svg viewBox="0 0 32 32"><path d="M6 9h20M6 16h20M6 23h20" stroke="#173d3a" stroke-width="4.200" stroke-linecap="round"/></svg></button><div id="mnu" class="p"></div>',
  );
  $('mnu').insertAdjacentHTML(
    'beforeend',
    '<button id="set" class="p" aria-label="Settings"><svg viewBox="0 0 32 32"><path d="M4 9h13M25 9h3M4 23h3M15 23h13" stroke="#173d3a" stroke-width="3.600" stroke-linecap="round"/><circle cx="21" cy="9" r="4.200" fill="#ffc21f" stroke="#173d3a" stroke-width="2.600"/><circle cx="11" cy="23" r="4.200" fill="#2fd0bd" stroke="#173d3a" stroke-width="2.600"/></svg></button><button id="ctl" class="p" aria-label="Controls"><svg viewBox="0 0 32 32"><rect x="2" y="9" width="28" height="15" rx="7.500" fill="#173d3a"/><path d="M10 13v7M6.500 16.500h7" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><circle cx="21" cy="18.500" r="2" fill="#ffc21f"/><circle cx="25" cy="14.500" r="2" fill="#4fce5d"/></svg></button>',
  );
  for (const [id, n] of [
    ['home', 'Garage'],
    ['set', 'Settings'],
    ['ctl', 'Steering'],
    ['pho', 'Photo'],
    ['cam', 'Camera'],
    ['nav', 'Guide arrow'],
    ['aid', 'Steering help'],
  ]) {
    const l = document.createElement('label');
    l.append($(id));
    l.append(n);
    $('mnu').append(l);
  }
  for (const id of ['tail', 'lid', 'fara', 'bea']) $('qk').append($(id));
  const shut = () => $('mnu').classList.remove('on');
  let mt = 0;
  $('mb').onclick = () => {
    sound.pop();
    clearTimeout(mt);
    if ($('mnu').classList.toggle('on')) mt = setTimeout(shut, 6000);
  };
  $('mnu').addEventListener('click', (e) => {
    if (e.target.closest('button')) {
      clearTimeout(mt);
      mt = setTimeout(shut, 180);
    }
  });
  $('c').addEventListener('pointerdown', shut);
  B.insertAdjacentHTML('beforeend', '<div id="cpk"></div>');
  const pk = $('cpk'),
    draw = () => {
      const m = sv(),
        row = (L, k) =>
          '<div>' +
          Object.entries(L)
            .filter((q) => HAS[k].includes(q[0]))
            .sort((a, b) => HAS[k].indexOf(a[0]) - HAS[k].indexOf(b[0]))
            .map(
              ([i, n]) =>
                `<button data-${k}="${i}" class="${m[k] === i ? 'on' : ''}"><svg viewBox="0 0 100 96">${IS[i]}</svg>${n}</button>`,
            )
            .join('') +
          '</div>';
      pk.innerHTML =
        '<h3>How to steer</h3>' +
        row(STEER, 's') +
        `<h3>${m.s === 'drive' ? 'Push the stick: the car goes there' : m.s === 'finger' ? 'Drives while your finger is down' : 'Go and reverse'}</h3>` +
        (m.s === 'finger' || m.s === 'drive' ? '' : row(PEDAL, 'p')) +
        '<button id="cx" aria-label="Done">✕</button>';
    };
  const open = () => {
    if (S.mode !== 'drive') return;
    S.mode = 'ask3';
    S.pg = S.pb = 0;
    draw();
    pk.classList.add('on');
  };
  $('ctl').addEventListener('click', open);
  pk.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'cx') {
      pk.classList.remove('on');
      S.mode = 'drive';
      sound.pop();
      return;
    }
    if (b.dataset.s) save.ctl.s = b.dataset.s;
    if (b.dataset.p) save.ctl.p = b.dataset.p;
    keep();
    sound.pop(4);
    build();
    draw();
  });
  fit();
  return { build, open };
}
