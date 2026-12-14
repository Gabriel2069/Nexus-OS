import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { chromium }=await import(pathToFileURL(resolve(process.env.FLIGHT_PLAYWRIGHT_ENTRY)).href);
const origin="http://127.0.0.1:5173";
const browser=await chromium.launch({headless:true});
try {
 for(const reducedMotion of ["no-preference","reduce"]){
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion,serviceWorkers:"block"});
  await context.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
  await context.addInitScript(()=>{localStorage.setItem("nexos-theme-mode","light");window.__launchStates=[];new MutationObserver(()=>{const boot=document.querySelector(".nexos-boot-screen");if(boot){const state=boot.classList.contains("is-exiting")?"exit":"boot";if(!window.__launchStates.includes(state))window.__launchStates.push(state);}}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});});
  const page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  let unblock;const gate=new Promise(resolve=>{unblock=resolve});
  await page.route("**/assets/*.js",async route=>{await gate;await route.continue()});
  const navigation=page.goto(origin+"/",{waitUntil:"commit"});
  try {
    await navigation;
    await page.locator("#nexos-startup-fallback").waitFor({state:"visible"});
    assert.equal(await page.locator("html").getAttribute("data-theme"),"light");
    assert.equal(await page.locator("#nexos-startup-fallback").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(240, 245, 250)");
  }finally{unblock();}
  await page.locator("#nexus-pin").waitFor({state:"visible",timeout:10000});
  await page.locator(".nexos-boot-screen").waitFor({state:"detached",timeout:5000});
  assert.deepEqual(errors,[]);
  assert.ok((await page.evaluate(()=>window.__launchStates)).includes("boot"),"real AuthGate boot rendered");
  await page.screenshot({path:"flight-ui-evidence/launch-login-"+reducedMotion+".jpg",type:"jpeg",quality:85,animations:"disabled"});
  await context.close();
 }
}finally{await browser.close()}
console.log("Cold startup, saved light theme, real AuthGate without session, and reduced motion verified; external requests blocked.");
