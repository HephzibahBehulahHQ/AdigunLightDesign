import {bindCinematicLanding} from "./cinematic-landing.js";
import {landingText,localizeLandingMarkup} from "./landing-i18n.js";
import {localeNames,supportedLocales} from "../i18n.js";
import {companyBrandsMarkup,companyLinksMarkup} from "./company-shell.js";
import { applyRoomLightingLook, roomLightingLooks } from "../domain/room-lighting-looks.js";
import { createStudioMoodProject } from "../domain/studio-mood.js";
import { createLightLabRenderer } from "../light-lab/renderer.js";

const looks = ["violet-club", "cyan-modern", "warm-welcome"].map(id => roomLightingLooks.find(look => look.id === id));
const studioLink = (id, level) => `./?look=${encodeURIComponent(id)}&level=${level}#AdigunStudio`;

function scaleFixtureDimmers(fixtures, level) {
  return fixtures.map(fixture => ({...fixture, properties:{...fixture.properties,
    dimmer:Math.round(fixture.properties.dimmer * level / 100),
  }}));
}

export function createLandingSample(id, level = 100) {
  const look = looks.find(item => item.id === id);
  if (!look) return null;
  const project = createStudioMoodProject();
  const scene = project.scenes[0];
  const applied = applyRoomLightingLook(scene, project.fixtures, roomLightingLooks.indexOf(look), scene.id);
  project.name = look.name;
  project.scenes[0] = applied.scene;
  project.fixtures = Number.isInteger(level) && level >= 0 && level <= 100
    ? scaleFixtureDimmers(applied.fixtures, level) : applied.fixtures;
  return project;
}

export function landingMarkup({locale="en",theme="dark"}={}) {
  const languageOptions=supportedLocales.map(id=>'<option value="'+id+'" '+(id===locale?"selected":"")+'>'+localeNames[id]+'</option>').join("");
  return localizeLandingMarkup(`<section id="top" class="marketing-home">
    <header class="marketing-header">
      <div class="product-company-identity"><a class="marketing-brand" href="https://hephzibahbehulah.com/" aria-label="Hephzibah Behulah home"><img src="./assets/corporate/hephzibah-behulah-official.jpg" alt="Hephzibah Behulah" width="48" height="48"><span><b>HEPHZIBAH<br>BEHULAH</b></span></a>${companyBrandsMarkup()}</div>
      <nav class="marketing-nav" aria-label="Explore AdigunLightDesign"><a href="#lighting-lab" data-landing-view="preview">Live preview</a><a href="#studio-demos" data-landing-view="demos">Demos</a><a href="#studio-faq" data-landing-view="help">Help</a></nav>
      <div class="marketing-preferences"><select data-landing-locale aria-label="Language">${languageOptions}</select><button type="button" data-landing-theme aria-label="Theme">${theme==="dark"?"☀":"☾"}</button></div><a class="marketing-cta" href="#AdigunStudio">Open Studio →</a>
    </header>
    <main id="landing-content" class="marketing-main" tabindex="-1">
      <section class="marketing-hero" data-landing-panel="preview" aria-labelledby="landing-title">
        <div class="marketing-copy">
          <p class="marketing-eyebrow">Color and lighting design studio</p>
          <h1 id="landing-title">Build the mood.<br><em>Shape the light.</em></h1>
          <p class="marketing-lede">Explore color, light a room in 3D, and sequence virtual DMX cues before a fixture is ever plugged in.</p>
          <div class="marketing-actions"><a class="marketing-cta marketing-cta-primary" href="#AdigunStudio">Open the studio</a><a class="marketing-link" href="#studio-demos" data-landing-view="demos">Watch the demos</a></div>
        </div>
        <section id="lighting-lab" class="marketing-lab" aria-label="Interactive lighting preview">
          <div class="marketing-lab-bar"><span>AdigunLightDesign · Live 3D</span><span>Virtual lighting</span></div>
          <div class="marketing-viewport"><canvas tabindex="0" aria-label="Interactive 3D lighting study. Drag to orbit, or use the arrow keys."></canvas><p data-preview-fallback hidden>The 3D preview is unavailable in this browser. Open Demos to see the real Studio.</p></div>
          <div class="marketing-lab-controls">
            <div class="marketing-looks" role="group" aria-label="Lighting looks">${looks.map((look,index) => `<button type="button" data-landing-look="${look.id}" aria-pressed="${index === 0}"><span style="--look-color:${look.materialColor}"></span>${look.name}</button>`).join("")}</div>
            <label class="marketing-intensity" for="landing-intensity">Fixture intensity <input id="landing-intensity" type="range" min="0" max="100" value="100" aria-valuetext="100%"><output for="landing-intensity">100%</output></label>
            <div class="marketing-lab-actions"><button type="button" data-landing-tour aria-pressed="false">Play camera tour</button><a data-landing-open href="${studioLink(looks[0].id, 100)}" target="_blank" rel="noopener" aria-label="Edit this lighting look in Studio (new tab)">Edit this look <span class="marketing-new-tab">(new tab)</span></a></div>
          </div>
        </section>
      </section>
      <section id="studio-demos" class="marketing-section" data-landing-panel="demos" hidden aria-labelledby="demo-title">
        <div class="marketing-section-heading"><h2 id="demo-title">Watch the studio work.</h2><p>Captured in AdigunLightDesign using the same previews and timeline you can open in the editor.</p></div>
        <p class="marketing-language-note">Detailed guides and recorded captions remain in English.</p><div class="marketing-demos">
          <article>
            <video controls muted playsinline preload="metadata" src="./demos/lightdesign-native-studio-61230b040b92.mp4" poster="./demos/lightdesign-native-studio-990731cfb205.jpg" aria-label="Complete native Studio workflow"><track kind="captions" srclang="en" label="English" src="./demos/lightdesign-native-studio-d066062f3de7.en.vtt"></video>
            <div><h3>Complete native Studio workflow</h3><p>Edit a fixture, inspect virtual DMX, play cues, save locally and export real project and CSV files.</p><p><a href="./demos/lightdesign-native-studio-61230b040b92.mp4" download>Download film</a> · <a href="./demos/lightdesign-native-studio-990731cfb205.jpg" download>Download poster</a> · <a href="./demos/lightdesign-native-studio-d066062f3de7.en.vtt" download>English captions</a></p></div>
          </article>
          <article>
            <video controls muted playsinline preload="metadata" src="./demos/lighting-tour.webm" aria-label="Studio room camera tour"><track kind="captions" srclang="en" label="English visual captions" src="./demos/lighting-tour.vtt"></video>
            <div><h3>Orbit a lit room</h3><p>Follow the camera tour around a room with real-time virtual lighting and editable fixtures.</p>
            </div>
          </article>
          <article>
            <video controls muted playsinline preload="metadata" src="./demos/cue-playback.webm" aria-label="Studio timeline and cue playback"><track kind="captions" srclang="en" label="English visual captions" src="./demos/cue-playback.vtt"></video>
            <div><h3>Play a cue sequence</h3><p>Watch the timeline advance as virtual fixture values drive the 3D preview.</p>
            </div>
          </article>
        </div>
      </section>
      <div class="marketing-help-panel" data-landing-panel="help" hidden><p class="marketing-language-note">Detailed guides and recorded captions remain in English.</p><section class="marketing-section marketing-workflow" aria-labelledby="workflow-title">
        <div class="marketing-section-heading"><h2 id="workflow-title">From color study to cue sheet.</h2></div>
        <div class="marketing-capabilities">
          <article><h3>Design a palette</h3><p>Extract swatches from an image, explore harmonies, check contrast, and apply colors to a scene.</p></article>
          <article><h3>Build a lighting look</h3><p>Place virtual fixtures, edit materials, and compare lighting looks through an interactive camera.</p></article>
          <article><h3>Take the design with you</h3><p>Download project JSON, palette and cue PDFs, CSV, or an HD preview to share your decisions.</p></article>
        </div>
      </section>
      <section id="studio-faq" class="marketing-section marketing-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">Before you start.</h2>
        <div><details><summary>Do I need an account?</summary><p>Try Studio for four minutes without signing in. Sign in to continue. Local project files and exports stay independent of your account.</p></details><details><summary>Does this control physical fixtures?</summary><p>The studio simulates DMX and light in a virtual room. Physical output is disabled.</p></details><details><summary>Can I work offline?</summary><p>The first online visit caches the Studio. Saved local projects and exports work while your existing Studio access remains valid; sign-in and access checks need a connection.</p></details></div>
      </section>
      </div>
    </main>
    <footer class="marketing-footer"><span class="marketing-footer-identity"><strong>AdigunLightDesign</strong><small>HB Elektroniker</small></span>${companyBrandsMarkup()}${companyLinksMarkup()}</footer>
  </section>`,locale);
}

export function bindLanding(root,{locale="en",onLocale=()=>{},onTheme=()=>{}}={}) {
  root.querySelector("[data-landing-locale]").onchange=event=>onLocale(event.target.value);
  root.querySelector("[data-landing-theme]").onclick=()=>onTheme();
  const canvas = root.querySelector("canvas");
  const fallback = root.querySelector("[data-preview-fallback]");
  const buttons = [...root.querySelectorAll("[data-landing-look]")];
  const tour = root.querySelector("[data-landing-tour]");
  const open = root.querySelector("[data-landing-open]");
  const intensity = root.querySelector("#landing-intensity");
  const intensityValue = root.querySelector(".marketing-intensity output");
  let saved;
  try {saved=JSON.parse(sessionStorage.getItem("adigunlightdesign/landing-preview")??"null");}catch{saved=null;}
  let selected = looks.some(look=>look.id===saved?.id)?saved.id:looks[0].id;
  if(Number.isInteger(saved?.level)&&saved.level>=0&&saved.level<=100)intensity.value=String(saved.level);
  intensityValue.value=`${intensity.value}%`;
  intensity.setAttribute("aria-valuetext",intensityValue.value);
  for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.landingLook===selected));
  open.href=studioLink(selected,intensity.valueAsNumber);
  function remember(){try{sessionStorage.setItem("adigunlightdesign/landing-preview",JSON.stringify({id:selected,level:intensity.valueAsNumber}));}catch{/* The live exercise still works without browser storage. */}}
  let renderer;
  let baseFixtures;
  let panel = location.hash === "#studio-demos" ? "demos" : location.hash === "#studio-faq" ? "help" : "preview";
  const listeners = new AbortController();
  function selectPanel(next) {
    panel = next;
    for (const section of root.querySelectorAll("[data-landing-panel]")) section.hidden = section.dataset.landingPanel !== panel;
    for (const link of root.querySelectorAll(".marketing-nav [data-landing-view]")) {
      if (link.dataset.landingView === panel) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    root.querySelector(".marketing-main").scrollTop = 0;
    root.querySelectorAll("video").forEach(video => video.pause());
    if (panel === "preview" && location.hash !== "#AdigunStudio") show();
    else stop();
  }
  for (const link of root.querySelectorAll("[data-landing-view]")) link.addEventListener("click", event => {
    event.preventDefault();
    history.replaceState(null, "", link.getAttribute("href"));
    selectPanel(link.dataset.landingView);
  }, {signal:listeners.signal});
  window.addEventListener("hashchange", () => {
    if (location.hash === "#AdigunStudio") return;
    selectPanel(location.hash === "#studio-demos" ? "demos" : location.hash === "#studio-faq" ? "help" : "preview");
  }, {signal:listeners.signal});

  function showTourState(running) {
    tour.textContent=landingText(running ? "Stop camera tour" : "Play camera tour",locale);
    tour.setAttribute("aria-pressed",String(running));
  }

  function stop() {
    renderer?.destroy();
    renderer = null;
    showTourState(false);
  }

  function show() {
    if (renderer || panel !== "preview" || location.hash === "#AdigunStudio") return;
    const { scenes: [scene], fixtures } = createLandingSample(selected);
    baseFixtures = fixtures;
    renderer = createLightLabRenderer(canvas, { accent:scene.materialColor, fixtures:scaleFixtureDimmers(fixtures, intensity.valueAsNumber), ambience:scene.ambience, materials:scene.materials, onTourChange:showTourState });
    fallback.hidden = renderer.supported;
    canvas.hidden = !renderer.supported;
    tour.disabled = !renderer.supported;
    intensity.disabled = !renderer.supported;
  }

  for (const button of buttons) button.onclick = () => {
    if (selected === button.dataset.landingLook) return;
    selected = button.dataset.landingLook;
    for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
    open.href = studioLink(selected, intensity.valueAsNumber);
    stop();
    show();
  };
  intensity.oninput = () => {
    const level = intensity.valueAsNumber;
    intensityValue.value = `${level}%`;
    intensity.setAttribute("aria-valuetext", intensityValue.value);
    open.href = studioLink(selected, level);
    renderer?.setFixtures(scaleFixtureDimmers(baseFixtures, level));
  };
  tour.onclick = () => renderer?.toggleTour();
  selectPanel(panel);
  const cinema=bindCinematicLanding(root,{locale,show,stop,selectPanel,nativeSample:createLandingSample,signal:listeners.signal});
  if(cinema)stop();
  return { show:()=>{if(!cinema||cinema.open())show();}, stop, remember, destroy() { remember(); listeners.abort(); stop(); } };
}
