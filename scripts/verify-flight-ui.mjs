import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const { chromium } = await import(pathToFileURL(resolve(process.env.FLIGHT_PLAYWRIGHT_ENTRY)).href);
const origin = "http://127.0.0.1:5173";
const routes = [
  ["/", ".observatory-scene", "agora"],
  ["/nex", ".nex-stage-assembly", "nex"],
  ["/hoje", ".trajectory-desk", "hoje"],
  ["/planejamento", ".planning-table", "planejamento"],
  ["/missoes", ".mission-command-deck", "missoes"],
  ["/projetos", ".portfolio-command", "projetos"],
  ["/calendario", ".calendar-chart-column", "calendario"],
  ["/inbox", ".inbox-processing-desk", "inbox"],
  ["/foco", ".concentration-chamber", "foco"],
  ["/financas", ".finance-vault", "financas"],
  ["/life-rpg", ".evolution-atlas", "life"],
  ["/rotinas", ".rhythm-station", "rotinas"],
  ["/estudos", ".academic-observatory", "estudos"],
  ["/insights", ".analysis-station", "insights"],
  ["/revisao", ".review-recalibration", "revisao"],
  ["/metas", '[data-context-atlas="horizon"]', "metas"],
  ["/saude", '[data-context-atlas="wellbeing"]', "saude"],
  ["/conhecimento", '[data-context-atlas="knowledge"]', "conhecimento"],
  ["/biblioteca", '[data-context-atlas="archive"]', "biblioteca"],
  ["/historico", '[data-context-atlas="history"]', "historico"],
  ["/tutorial", ".flight-manual", "tutorial"],
];
const variants = [
  { name: "desktop", width: 1440, height: 1000, theme: "dark" },
  { name: "mobile", width: 390, height: 844, theme: "dark" },
  { name: "light", width: 1280, height: 900, theme: "light" },
];
const out = "flight-ui-evidence";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];
const failures = [];
try {
  for (const variant of variants) {
    const context = await browser.newContext({
      viewport: { width: variant.width, height: variant.height },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      colorScheme: variant.theme,
      serviceWorkers: "block",
    });
    await context.addInitScript(({ theme }) => {
      localStorage.setItem("nexos-theme-mode", theme);
      localStorage.setItem("nexos-atmosphere", "paused");
      localStorage.setItem("nexos-atlas-sidebar", "open");
      localStorage.setItem("nexos-atlas-mobile-dock", "open");
    }, variant);
    // Demo-only: never contact Supabase, Google, fonts, or external providers.
    await context.route("**/*", (route) => {
      const url = route.request().url();
      return url.startsWith(origin + "/") ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    let errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const selected = variant.name === "light" ? routes.filter(([path]) => ["/", "/nex", "/projetos", "/financas", "/foco"].includes(path)) : routes;
    for (const [path, selector, label] of selected) {
      errors = [];
      try {
        await page.goto(origin + path, { waitUntil: "domcontentloaded" });
        await page.locator(selector).first().waitFor({ state: "visible", timeout: 18000 });
        await page.locator("main.page-content h1").first().waitFor({ state: "visible", timeout: 5000 });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => window.scrollTo(0,0));
        await page.screenshot({ path: out + "/" + variant.name + "-" + label + ".jpg", type: "jpeg", quality: 82, animations: "disabled" });
        const geometry = await page.locator("main.page-content").evaluate((main) => {
          const rect = main.getBoundingClientRect();
          return { width: Math.round(rect.width), scrollWidth: main.scrollWidth, clientWidth: main.clientWidth, viewport: innerWidth, title: main.querySelector("h1")?.textContent?.trim() };
        });
        assert.ok(geometry.width > 0, "main width");
        assert.equal(await page.locator("html").getAttribute("data-theme"), variant.theme);
        assert.deepEqual(errors, [], "uncaught page errors");
        results.push({ variant: variant.name, path, ...geometry, overflow: Math.max(0, geometry.scrollWidth - geometry.clientWidth), status: "rendered" });
      } catch (error) {
        failures.push({ variant: variant.name, path, error: String(error), pageErrors: errors });
        await page.screenshot({ path: out + "/failure-" + variant.name + "-" + label + ".jpg", type: "jpeg", quality: 80 }).catch(() => {});
      }
    }
    if(variant.name === "desktop") {
      try {
        await page.goto(origin + "/", { waitUntil:"domcontentloaded" });
        await page.locator(".atlas-sidebar").waitFor({state:"visible"});
        await page.locator(".orbit-nav").getByRole("button",{name:"Finanças",exact:true}).click();
        await page.locator(".finance-vault").waitFor({state:"visible"});
        assert.ok(page.url().endsWith("/financas"));
        await page.getByRole("button",{name:"ORB, central de inteligência"}).click();
        await page.locator(".nex-stage-assembly").waitFor({state:"visible"});
        assert.ok(page.url().endsWith("/nex"));
        await page.locator(".nex-command-bay").waitFor({state:"visible"});
        const orbitField=page.locator(".orbit-immersive");
        assert.equal(await orbitField.locator(".orbit-hud-bank").count(),0);
        const fieldBounds=await orbitField.locator(".nex-workspace").boundingBox();
        const nucleusBounds=await orbitField.locator(".nex-stage-assembly .orbit-optical-core").boundingBox();
        assert.ok(fieldBounds&&nucleusBounds);
        assert.ok(Math.abs((fieldBounds.x+fieldBounds.width/2)-(nucleusBounds.x+nucleusBounds.width/2))<3,"ORB nucleus must be centered in the available workspace");
        assert.equal(await orbitField.locator(".orbit-field-reading").count(),4);
        await orbitField.getByRole("button",{name:"Telemetria",exact:true}).click();
        await orbitField.locator("#orb-hud-telemetry").waitFor({state:"visible"});
        await orbitField.getByRole("button",{name:"Recolher telemetria"}).click();
        assert.equal(await orbitField.locator(".orbit-hud-bank").count(),0);
        await orbitField.getByRole("button",{name:"Diagnóstico",exact:true}).click();
        await orbitField.locator("#orb-hud-diagnostics").waitFor({state:"visible"});
        await orbitField.getByRole("button",{name:"Recolher diagnóstico"}).click();
        assert.equal(await orbitField.locator(".orbit-hud-bank").count(),0);
        await page.getByRole("button",{name:"Conversa",exact:true}).click();
        await page.locator("#nex-input").waitFor({state:"visible"});
        await page.getByRole("button",{name:"Comando",exact:true}).click();
        await page.locator(".nex-stage-assembly").waitFor({state:"visible"});
        await page.locator(".nex-command-bay").getByRole("button",{name:"Agenda",exact:true}).click();
        await page.locator(".nex-messages .nex-message--assistant").first().waitFor({state:"visible"});
        await page.locator("#nex-input").fill("Central Google");
        await page.locator("#nex-input").press("Control+Enter");
        await page.locator('a[href="https://mail.google.com/mail/u/0/"]').first().waitFor({state:"visible"});
        await page.locator('a[href="https://drive.google.com/drive/my-drive"]').first().waitFor({state:"visible"});
        await page.locator("#nex-input").fill("Preparar sequência: Criar projeto: Projeto de teste | Criar documento Google: Notas");
        await page.locator("#nex-input").press("Control+Enter");
        const workflow=page.getByRole("region",{name:"Sequência de operações"});
        await workflow.waitFor({state:"visible"});
        assert.equal(await workflow.getByRole("button",{name:"Revisar proposta",exact:true}).count(),2);
        assert.equal(await workflow.getByRole("button",{name:"Confirmar operação",exact:true}).count(),0);
        results.push({variant:"desktop",path:"navigation",status:"rendered",overflow:0});

        // Atlas: day selection must remain connected to the original calendar inspector.
        await page.goto(origin+"/calendario",{waitUntil:"domcontentloaded"});
        const atlas=page.locator(".orbit-week-atlas");
        await atlas.waitFor({state:"visible"});
        assert.equal(await atlas.locator(".orbit-heat-cell").count(),21);
        const heat=atlas.locator(".orbit-heat-cell").first();
        const date=(await heat.getAttribute("aria-label")).split(",")[0];
        await heat.click();
        assert.equal(await heat.getAttribute("aria-pressed"),"true");
        assert.equal(new URL(page.url()).searchParams.get("date"),date);
        await atlas.getByRole("button",{name:/Ver dia inteiro/}).click();
        assert.equal(await heat.getAttribute("aria-pressed"),"false");
        await page.locator(".calendar-day-inspector").waitFor({state:"visible"});
        results.push({variant:"desktop",path:"calendar-atlas-selection",status:"rendered",overflow:0});

        // The explicit demo build uses separate local-only collections. No remote writes.
        await page.goto(origin+"/estudos",{waitUntil:"domcontentloaded"});
        const recall=page.locator(".recall-studio");
        await recall.getByRole("button",{name:"Criar",exact:true}).click();
        await recall.getByLabel("Disciplina",{exact:true}).fill("Teste local");
        await recall.getByLabel("Pergunta",{exact:true}).fill("Qual é a pergunta?");
        await recall.getByLabel("Resposta",{exact:true}).fill("Esta é a resposta.");
        await recall.getByRole("button",{name:"Salvar cartão",exact:true}).click();
        await recall.getByRole("button",{name:"Revisar",exact:true}).click();
        await recall.getByRole("button",{name:"Revelar resposta",exact:true}).click();
        await recall.getByText("Esta é a resposta.",{exact:true}).waitFor();
        await recall.getByRole("button",{name:"Bom",exact:true}).click();
        await recall.getByText(/Nenhum cartão disponível/).waitFor();
        await page.reload({waitUntil:"domcontentloaded"});
        await recall.getByRole("button",{name:"Acervo",exact:true}).click();
        await recall.getByText(/1 revisões/).waitFor();
        results.push({variant:"desktop",path:"recall-local-review",status:"rendered",overflow:0});

        await page.goto(origin+"/conhecimento",{waitUntil:"domcontentloaded"});
        const knowledge=page.locator(".knowledge-studio");
        await knowledge.getByRole("button",{name:"Nova nota",exact:true}).click();
        await knowledge.getByLabel("Título",{exact:true}).fill("Fonte de teste");
        await knowledge.getByLabel("Conteúdo",{exact:true}).fill("Conteúdo local");
        await knowledge.getByLabel("Referência HTTPS opcional",{exact:true}).fill("https://example.org/");
        await knowledge.getByRole("button",{name:"Salvar nota",exact:true}).click();
        await knowledge.getByRole("heading",{name:"Fonte de teste",exact:true}).waitFor();
        await knowledge.getByRole("button",{name:"Nova nota",exact:true}).click();
        await knowledge.getByLabel("Título",{exact:true}).fill("Nota conectada");
        await knowledge.getByRole("checkbox",{name:"Fonte de teste",exact:true}).check();
        await knowledge.getByRole("button",{name:"Salvar nota",exact:true}).click();
        await knowledge.locator(".knowledge-relations").getByRole("button",{name:"Fonte de teste",exact:true}).click();
        await knowledge.locator(".knowledge-relations").getByRole("button",{name:"Nota conectada",exact:true}).waitFor();
        await page.goto(origin+"/biblioteca",{waitUntil:"domcontentloaded"});
        await knowledge.getByRole("button",{name:/Fonte de teste/}).first().waitFor();
        assert.equal(await knowledge.locator(".knowledge-list").getByRole("button",{name:/Nota conectada/}).count(),0);
        results.push({variant:"desktop",path:"knowledge-local-backlinks",status:"rendered",overflow:0});

      } catch(error) { failures.push({variant:"desktop",path:"navigation",error:String(error)}); }
    }
    await context.close();
  }
  // Normal motion: verify the actual route animation contract, no scroll-through or stale shell.
  const animated = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:"no-preference",serviceWorkers:"block"});
  try {
    await animated.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());
    const page=await animated.newPage();
    await page.goto(origin+"/",{waitUntil:"domcontentloaded"});
    await page.locator(".observatory-scene").waitFor({state:"visible"});
    assert.equal(await page.locator(".page-content > .page-stack").evaluate(el=>getComputedStyle(el).animationName),"orbit-page-arrive");
    await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:"instant"}));
    await page.getByRole("button",{name:"ORB, central de inteligência"}).click();
    await page.locator(".nex-stage-assembly").waitFor({state:"visible"});
    assert.ok(page.url().endsWith("/nex"));
    assert.ok(await page.evaluate(()=>scrollY)<5,"station navigation returns directly to top");
    const rotor=page.locator(".orbit-immersive .orbit-live-rotor");
    await page.waitForFunction(()=>document.querySelector(".orbit-immersive .orbit-optical-core")?.getAttribute("data-motion")==="running");
    assert.equal(await rotor.evaluate(el=>getComputedStyle(el).animationPlayState),"running");
    await page.getByRole("button",{name:"Pausar movimento holográfico"}).click();
    assert.equal(await rotor.evaluate(el=>getComputedStyle(el).animationPlayState),"paused");
    await page.getByRole("button",{name:"Retomar movimento holográfico"}).click();
    await page.waitForFunction(()=>document.querySelector(".orbit-immersive .orbit-optical-core")?.getAttribute("data-motion")==="running");
    await page.screenshot({path:out+"/motion-nex.jpg",type:"jpeg",quality:85,animations:"allow"});
    await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await rotor.evaluate(el=>getComputedStyle(el).animationName),"none");
    await page.emulateMedia({reducedMotion:"no-preference"});
    assert.ok((await page.locator('link[rel="icon"]').getAttribute("href")).endsWith("/nexos-favicon.svg"));
    const manifest=await (await page.request.get(origin+"/manifest.webmanifest")).json();
    assert.equal(manifest.icons[0].src,"/nexos-app-icon.svg");
    for(const asset of ["/nexos-favicon.svg","/nexos-app-icon.svg","/apple-touch-light.png","/apple-touch-dark.png"])assert.ok((await page.request.get(origin+asset)).ok(),asset);
    await page.emulateMedia({colorScheme:"light"});
    await page.waitForFunction(()=>document.querySelector('link[rel="apple-touch-icon"]').href.endsWith("/apple-touch-light.png"));
    await page.waitForFunction(()=>document.documentElement.dataset.theme==="light");
    assert.equal(await page.locator("html").getAttribute("data-theme-mode"),"system");
    await page.emulateMedia({colorScheme:"dark"});
    await page.waitForFunction(()=>document.querySelector('link[rel="apple-touch-icon"]').href.endsWith("/apple-touch-dark.png"));
    await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");
    await page.getByRole("button",{name:"Atualizar Orbit",exact:true}).click();
    const settings=page.getByRole("dialog",{name:"Ajustes do Orbit"});
    await settings.getByRole("link",{name:"Versões"}).waitFor({state:"visible"});
    await settings.getByRole("button",{name:"Aparência",exact:true}).click();
    await settings.getByRole("button",{name:"Clara",exact:true}).click();
    await settings.getByRole("button",{name:"Atualizações",exact:true}).click();
    await settings.getByRole("link",{name:"Versões"}).waitFor({state:"visible"});
    await settings.getByRole("button",{name:"Aparência",exact:true}).click();
    await settings.getByRole("switch",{name:"Movimento holográfico do ORB"}).click();
    assert.equal(await settings.getByRole("switch",{name:"Movimento holográfico do ORB"}).getAttribute("aria-checked"),"false");
    await settings.getByRole("switch",{name:"Movimento holográfico do ORB"}).click();
    await page.screenshot({path:out+"/orbit-settings.jpg",type:"jpeg",quality:85,animations:"disabled"});
    await settings.getByRole("button",{name:"Concluído"}).click();
    await page.waitForFunction(()=>document.documentElement.dataset.themeMode==="light");
    await page.emulateMedia({colorScheme:"dark"});
    assert.equal(await page.locator("html").getAttribute("data-theme"),"light");
    results.push({variant:"adaptive-theme",path:"system/manual",status:"rendered",overflow:0});
    results.push({variant:"normal-motion",path:"navigation",status:"rendered",overflow:0});
  } catch(error) { failures.push({variant:"normal-motion",path:"navigation",error:String(error)}); }
  finally { await animated.close(); }
} finally {
  await browser.close();
  await writeFile(out + "/report.json", JSON.stringify({ results, failures }, null, 2));
}
console.log(JSON.stringify({ rendered: results.length, failures, overflow: results.filter(r => r.overflow > 2) }, null, 2));
assert.equal(failures.length, 0, "All representative screens must render");
