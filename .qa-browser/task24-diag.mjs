import { chromium } from '/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs';
const EXEC='/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const b=await chromium.launch({executablePath:EXEC,args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:320,height:700},deviceScaleFactor:1});
const p=await ctx.newPage();
await p.goto('http://localhost:3001/',{waitUntil:'networkidle',timeout:45000});
if(await p.$('#paper-cover')){try{await p.waitForSelector('#paper-cover button:not([disabled])',{timeout:8000});(await p.$('#paper-cover button:not([disabled])'))?.click();}catch{}await p.waitForTimeout(2000);}
const r=await p.evaluate(()=>{
  const pre=[...document.querySelectorAll('pre')].find(x=>x.textContent.includes('test_verifier_negative'));
  const code=pre.querySelector('code');
  const cs=getComputedStyle(pre), cc=getComputedStyle(code);
  const out={preSW:pre.scrollWidth,preCW:pre.clientWidth,
    preWS:cs.whiteSpace,preOW:cs.overflowWrap,preWB:cs.wordBreak,
    codeWS:cc.whiteSpace,codeOW:cc.overflowWrap,codeWB:cc.wordBreak};
  // experiment on code
  code.style.overflowWrap='anywhere'; out.codeAnywhereSW=pre.scrollWidth;
  code.style.wordBreak='break-all'; out.codeBreakAllSW=pre.scrollWidth;
  return out;
});
console.log(JSON.stringify(r,null,2));
await b.close();
