const lock = require("../../package-lock.json");
const names = ["playwright", "@playwright/test", "playwright-core"];
const versions = names.map((name) => lock.packages?.[`node_modules/${name}`]?.version);
const version = versions[0];
if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version) || !versions.every((value) => value === version)) {
  console.error("VRT requires matching stable Playwright versions in package-lock.json: " + names.map((name, i) => name + "=" + versions[i]).join(", "));
  process.exit(1);
}
console.log(version);
