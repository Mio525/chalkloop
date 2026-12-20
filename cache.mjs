import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "index.html",
  "loop.svg",
  "triangle.pdf",
  "courtyard.png",
  ...readdirSync("dist/assets").map((x) => "assets/" + x),
];
const hash = createHash("sha256");
for (const file of files) hash.update(read("dist/" + file));
const id = hash.digest("hex").slice(0, 16);
write(
  "dist/sw.js",
  `const prefix='chalkloop:'+self.registration.scope+':',key=prefix+'${id}'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
const path=new URL(e.request.url).pathname
const root=new URL(self.registration.scope).pathname
const request=path===root||path===root+'index.html'?'index.html':e.request
e.respondWith(caches.open(key).then(async c=>await c.match(request,{ignoreVary:true})||fetch(e.request)))
})`,
);
// Also ship a complete copy that runs from local storage or a USB drive.
const html = read("dist/index.html", "utf8")
  .replace(
    /<script [^>]*src="\.\/([^"]+)"[^>]*><\/script>/,
    (_, p) =>
      '<script type="module">' +
      read("dist/" + p, "utf8")
        .replaceAll(
          "./courtyard.png",
          "data:image/png;base64," +
            read("dist/courtyard.png").toString("base64"),
        )
        .replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/,
    (_, p) => "<style>" + read("dist/" + p, "utf8") + "</style>",
  )
  .replace('<link rel="icon" href="./loop.svg">', "");
if (html.includes("./assets/"))
  throw Error("External dependency in standalone copy");
write(
  "dist/Chalkloop.html",
  html +
    "\n<!--\n" +
    read("public/THIRD-PARTY.txt", "utf8").replaceAll("-->", "-- >") +
    "\n-->",
);
