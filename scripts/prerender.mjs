// Runs after both Vite builds (see "build" in package.json). Writes complete
// HTML for every page, sitemap.xml, llms.txt and 404.html into dist/.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.env.NODE_ENV = "production";
const root = fileURLToPath(new URL("..", import.meta.url));
const dist = path.join(root, "dist");
const read = (file) => readFile(path.join(dist, file), "utf8");
const { renderSite } = await import(
  pathToFileURL(path.join(root, "node_modules/.portfolio-ssr/entry-server.js"))
);

// Collect a page's files in the order Vite loads them, because CSS order matters.
const manifest = JSON.parse(await read(".vite/manifest.json"));
function pageAssets(entry) {
  const styles = new Set();
  const scripts = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (chunk.isEntry || scripts.has(`/${chunk.file}`)) return;
    scripts.add(`/${chunk.file}`);
    chunk.imports?.forEach(visit);
    chunk.css?.forEach((file) => styles.add(`/${file}`));
  };
  visit(entry);
  return { styles: [...styles], scripts: [...scripts] };
}

const projects = JSON.parse(await read("projects.json"));
const output = await renderSite(await read("index.html"), projects, {
  home: pageAssets("src/App.tsx"),
  projects: pageAssets("src/ProjectsPage.tsx"),
});
for (const { file, content } of output) {
  const target = path.join(dist, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}
await rm(path.join(dist, ".vite"), { recursive: true });

// The site only requests WebP files. Leave the large originals out of dist/
// unless projects.json names them; public/ is never touched.
const images = path.join(dist, "images");
const files = (await readdir(images, { recursive: true })).map(String);
const available = new Set(files);
const used = new Set(projects.flatMap((project) => project.images));
const originals = files.filter(
  (file) =>
    /\.(?:png|jpe?g)$/i.test(file) &&
    available.has(file.replace(/\.[^.]+$/, ".webp")) &&
    !used.has(`/images/${file.replaceAll("\\", "/")}`),
);
await Promise.all(originals.map((file) => rm(path.join(images, file))));
console.log(
  `Prerendered ${output.length} files; left out ${originals.length} original images.`,
);
