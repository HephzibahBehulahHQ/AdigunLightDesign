import test from "node:test";
import assert from "node:assert/strict";
import {landingTranslations,landingText,localizeLandingMarkup} from "../src/ui/landing-i18n.js";
import {landingMarkup,createLandingSample} from "../src/ui/landing.js";

test("four landing locales translate actual common controls while retaining technical project identities",()=>{
 assert.deepEqual(Object.keys(landingTranslations),["en","de","yo","pcm"]);
 const count=landingTranslations.en.length;
 for(const [locale,values]of Object.entries(landingTranslations)){
  assert.equal(values.length,count);assert(values.every(value=>typeof value==="string"&&value.trim()));
  const html=landingMarkup({locale,theme:"light"});
  assert.match(html,new RegExp('value="'+locale+'" selected'));
  assert(html.includes(landingText("Fixture intensity",locale)));
  assert(html.includes(landingText("Do I need an account?",locale)));
  assert.match(html,/data-landing-theme/);
  assert.match(html,/#AdigunStudio/);
  assert.match(html,/data-landing-look="violet-club"/);
 }
 assert.equal(new Set(Object.keys(landingTranslations).map(locale=>landingText("Build the mood.",locale))).size,4);
 assert.equal(landingText("Violet club","yo"),"Violet club");
 assert.match(localizeLandingMarkup('<button id="native-control" aria-label="Theme">Fixture intensity</button>',"de"),/id="native-control" aria-label="Farbschema">Leuchtenintensität/);
});

test("landing preference markup does not replace the real native dimmer model or mutate source fixtures",()=>{
 const base=createLandingSample("violet-club",100),scaled=createLandingSample("violet-club",45),again=createLandingSample("violet-club",100);
 assert.equal(base.fixtures.length,9);assert.equal(scaled.fixtures.length,9);
 assert.deepEqual(scaled.fixtures.map(f=>f.properties.dimmer),base.fixtures.map(f=>Math.round(f.properties.dimmer*.45)));
 assert.deepEqual(again.fixtures.map(f=>f.properties.dimmer),base.fixtures.map(f=>f.properties.dimmer));
});
