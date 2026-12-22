const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const params = new URLSearchParams(location.search);
const id = params.get("id") ?? "";
const lang = params.get("lang") === "es" || (!params.has("lang") && navigator.language.startsWith("es")) ? "es" : "en";
document.documentElement.lang = lang;
const es = lang === "es";
const t = es ? {
  eyebrow:"Receta compartida",loading:"Cargando receta…",unavailable:"Esta receta ya no está disponible.",error:"No se pudo cargar la receta. Inténtalo de nuevo.",
  invalid:"El enlace de la receta no es válido.",limited:"Demasiadas consultas. Espera un minuto y vuelve a intentarlo.",allergy:"Advertencia de alérgenos",detected:"Indicados por los ingredientes:",possible:"Puede contener:",
  none:"No se detectaron alérgenos de la lista. Esto no significa que esté libre de alérgenos.",unknown:"No hay información de alérgenos disponible.",
  check:"Revisa todas las etiquetas y evita el contacto cruzado con utensilios. Si tienes dudas sobre una alergia, no prepares ni consumas la bebida.",
  ingredients:"Ingredientes · 1 porción",preparation:"Preparación",garnish:"Toque final",tools:"Utensilios",source:"Fuente",adapted:"Adaptada de:",technique:"Técnica basada en otra receta:",openSource:"Ver fuente",openLicense:"Ver licencia",download:"Obtén Mixly en Android",
  safety:"Solo para personas con edad legal para beber. Consume con moderación y nunca manejes después de beber. Las verificaciones automáticas no garantizan seguridad.",
  names:{EGG:"Huevo",MILK:"Leche",TREE_NUTS:"Frutos de cáscara",PEANUT:"Cacahuate",WHEAT:"Trigo",SOY:"Soya",SESAME:"Ajonjolí",FISH:"Pescado",CRUSTACEAN_SHELLFISH:"Crustáceos",MOLLUSCS:"Moluscos",SULFITES:"Sulfitos",GLUTEN_CEREALS:"Cereales con gluten"},
} : {
  eyebrow:"Shared recipe",loading:"Loading recipe…",unavailable:"This recipe is no longer available.",error:"Could not load the recipe. Please try again.",
  invalid:"Invalid recipe link.",limited:"Too many requests. Wait a minute and try again.",allergy:"Allergen advisory",detected:"Indicated by ingredients:",possible:"May contain:",
  none:"No listed allergens detected. This does not mean allergen-free.",unknown:"Allergen information is unavailable.",
  check:"Check all product labels and avoid cross-contact with utensils. If you are unsure about an allergy, do not prepare or consume the drink.",
  ingredients:"Ingredients · 1 serving",preparation:"Preparation",garnish:"Final touch",tools:"Tools",source:"Source",adapted:"Adapted from:",technique:"Technique based on another recipe:",openSource:"View source",openLicense:"View license",download:"Get Mixly on Android",
  safety:"Only for people of legal drinking age. Drink in moderation and never drink and drive. Automated checks cannot guarantee safety.",
  names:{EGG:"Egg",MILK:"Milk",TREE_NUTS:"Tree nuts",PEANUT:"Peanut",WHEAT:"Wheat",SOY:"Soy",SESAME:"Sesame",FISH:"Fish",CRUSTACEAN_SHELLFISH:"Crustacean shellfish",MOLLUSCS:"Molluscs",SULFITES:"Sulfites",GLUTEN_CEREALS:"Gluten-containing cereals"},
};
const el = key => document.getElementById(key);
const put = (key,text) => { el(key).textContent = text; };
function list(key,values) {
  const nodes = values.map(value => { const li=document.createElement("li"); li.textContent=value; return li; });
  el(key).replaceChildren(...nodes);
}
// Links come from the server, so only known reference sites become links.
function safeLink(value,hosts,label) {
  let url; try { url=new URL(value); } catch { return null; }
  if(url.protocol!=="https:" || url.username || url.password || url.port || !hosts.includes(url.hostname)) return null;
  const a=document.createElement("a"); a.href=url.href; a.rel="noreferrer noopener"; a.target="_blank"; a.textContent=label; return a;
}
function showSource(c) {
  if(!c?.title) return;
  const byline=[c.authors,c.note,c.publisher,c.license].filter(Boolean).join(" · ");
  put("source",`${c.relation==="TECHNIQUE"?t.technique:t.adapted} ${c.title}${byline?" · "+byline:""}`);
  const links=[safeLink(c.url,["iba-world.com","media.decentespresso.com","www.wineenthusiast.com","www.baileys.com","whiskymag.com"],t.openSource),
    safeLink(c.licenseUrl,["creativecommons.org"],t.openLicense)].filter(Boolean);
  el("source-links").replaceChildren(...links.flatMap((a,i)=>i?[" · ",a]:[a]));
  el("source-section").hidden=false;
}
const valid = uuid.test(id) && params.getAll("id").length===1 && params.getAll("lang").length<=1 &&
  (!params.has("lang") || ["en","es"].includes(params.get("lang"))) &&
  [...params.keys()].every(k=>k==="id"||k==="lang");
if (location.hash) history.replaceState(null,"",location.pathname+location.search);
put("eyebrow",t.eyebrow); put("status",t.loading); put("allergy-heading",t.allergy);
put("ingredients-heading",t.ingredients); put("preparation-heading",t.preparation);
put("garnish-heading",t.garnish); put("tools-heading",t.tools);
put("source-heading",t.source); put("download",t.download); put("safety-note",t.safety);
put("language-toggle",es?"English":"Español");
el("language-toggle").href = valid ? `recipe.html?id=${encodeURIComponent(id)}&lang=${es?"en":"es"}` : `recipe.html?lang=${es?"en":"es"}`;
async function load() {
  if(!valid){put("status",t.invalid);return;}
  const url=new URL("https://pjdebbqsehhpdsljnhcb.supabase.co/functions/v1/public-recipe");
  url.searchParams.set("id",id);url.searchParams.set("lang",lang);
  try {
    const response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:AbortSignal.timeout(15000)});
    if(response.status===404){put("status",t.unavailable);return;}
    if(response.status===429){put("status",t.limited);return;}
    if(!response.ok)throw Error("Request failed");
    const r=await response.json();
    if(r.id?.toLowerCase()!==id.toLowerCase() || typeof r.name!=="string" || !Array.isArray(r.ingredients) || !Array.isArray(r.steps))throw Error("Invalid response");
    put("name",r.name); document.title=r.name+" · Mixly"; put("description",r.description??"");put("meta",`${r.preparationTimeMinutes} min`);
    const format=new Intl.NumberFormat(lang,{maximumFractionDigits:2});
    list("ingredients",r.ingredients.map(i=>`${i.name}: ${format.format(i.quantity)} ${i.unit}`));
    list("steps",r.steps.map(s=>s.instruction));
    const advice=r.allergenAdvisory;
    const labels=values=>[...new Set(values??[])].map(code=>t.names[code]??(es?"Otro ingrediente":"Other ingredient")).join(", ");
    const found=labels(advice?.detected); const possible=labels(advice?.possible);
    put("allergy-detected",found?`${t.detected} ${found}`:advice?(possible?"":t.none):t.unknown);
    put("allergy-possible",possible?`${t.possible} ${possible}`:"");
    put("allergy-note",t.check);
    if(r.garnish){put("garnish",r.garnish);el("garnish-section").hidden=false;}
    if(r.requiredTools?.length){list("tools",r.requiredTools.map(x=>x.label));el("tools-section").hidden=false;}
    showSource(r.sourceCredit);
    if(r.origin==="AI_GENERATED")put("meta",`${r.preparationTimeMinutes} min · ${es?"Generada con IA":"AI-generated"}`);
    put("status","");el("content").hidden=false;
  }catch{put("status",t.error);}
}
void load();
