// Static pages are committed alongside the source so GitHub Pages can serve main directly.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(dirname(fileURLToPath(import.meta.url)));

const site = new URL("https://fengyixun666.github.io/");
const projectDir = "content/projects";
const validId = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const read = path => readFileSync(path, "utf8");
const version = path => createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);
const escape = value => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const homeLinks = [
  ["about", "关于我"], ["skills", "专业技能"], ["education", "教育背景"],
  ["honors", "荣誉奖励"], ["experience", "项目经历"]
];

const paths = {
  external: "M6 18 18 6 M7 6h11v11",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  close: "M5 5 19 19M19 5 5 19",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  copy: "M8 8h13v13H8z M4 16H3V3h13v1",
  pause: "M8 5v14 M16 5v14",
  play: "M7 4 20 12 7 20Z",
  github: "M9 22v-3c0-1 .2-1.6.7-2-3.9-.5-6-2.1-6-6a5 5 0 0 1 1.5-3.8C5 6 5 5 5.5 3.7c1.3 0 2.5.5 3.7 1.3a13 13 0 0 1 5.6 0c1.2-.8 2.4-1.3 3.7-1.3.5 1.3.5 2.3.3 3.5a5 5 0 0 1 1.5 3.8c0 3.9-2.1 5.5-6 6 .5.4.7 1 .7 2v3 M9 20c-4 1-4-2-6-3"
};
const icons = Object.fromEntries(Object.entries(paths).map(([name, path]) => [
  name, `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
]));

function template(name, values) {
  return read(`content/${name}.html`).replace(/{{(\w+)}}/g, (_, key) => {
    const result = values[key] ?? icons[key];
    if (result === undefined) throw Error(`Unknown slot ${key} in ${name}`);
    return result;
  });
}

function loadProject(file) {
  const id = file.slice(0, -5);
  const data = JSON.parse(read(`${projectDir}/${file}`));
  if (!validId.test(id)) throw Error(`Invalid project slug: ${id}`);
  for (const field of ["category", "title", "summary"]) {
    if (!data[field]?.trim()) throw Error(`${id}: missing ${field}`);
  }
  const source = `${projectDir}/${id}.html`;
  const detail = existsSync(source) ? read(source).trim() : "";
  const videos = data.videos ?? {};
  if (data.featured && (!detail || !data.featured.poster || data.exploration)) {
    throw Error(`${id}: featured projects need a detail file and poster in the main collection`);
  }
  if (data.featured?.demo && !Object.hasOwn(videos, data.featured.demo)) {
    throw Error(`${id}: the featured demo is missing`);
  }
  for (const [key, video] of Object.entries(videos)) {
    if (!validId.test(key) || !detail.includes(`{{video:${key}}}`) || !video.file || !video.title) {
      throw Error(`${id}: missing video placement, file or title for ${key}`);
    }
    let previous = -1;
    for (const [time, label, end] of video.chapters ?? []) {
      if (!Number.isFinite(time) || time < 0 || time <= previous || !label ||
          (end != null && (!Number.isFinite(end) || end <= time))) {
        throw Error(`${id}: invalid chapter ${label}`);
      }
      previous = time;
    }
  }
  const links = Object.entries(data.links ?? {}).map(([label, href]) => {
    if (new URL(href).protocol !== "https:") throw Error(`${id}: link must use HTTPS`);
    if (label === "GitHub") {
      return `<a class="repo" href="${escape(href)}" aria-label="${escape(data.title)} GitHub">${icons.github} GitHub ${icons.external}</a>`;
    }
    return `<a href="${escape(href)}">${escape(label)} ${icons.external}</a>`;
  });
  const sections = Array.from(detail.matchAll(/<section\b([^>]*)>/g), ([, attrs]) => {
    const anchor = attrs.match(/\bid="([^"]+)"/)?.[1];
    const label = attrs.match(/data-title="([^"]+)"/)?.[1];
    const brief = attrs.match(/data-brief="([^"]+)"/)?.[1];
    if (!anchor || !validId.test(anchor) || !label) throw Error(`${id}: check the section id and data-title`);
    return { anchor, label, brief, extra: attrs.includes("data-extra") };
  });
  return { ...data, id, detail, videos, links, sections, url: `projects/${id}.html`,
    accent: data.accent === "jade" ? "jade" : "blue" };
}

const projects = readdirSync(projectDir).filter(file => file.endsWith(".json")).map(loadProject)
  .sort((a, b) => (a.order ?? 1000) - (b.order ?? 1000) || a.id.localeCompare(b.id));
const featured = projects.filter(p => p.featured);
const details = projects.filter(p => p.detail);

function frame({ path, title, description, content, image, routes }) {
  const home = path === "index.html";
  const root = home ? "./" : "../";
  const homePath = home ? "" : "../index.html";
  const nav = homeLinks.map(([id, name]) =>
    `<a href="${homePath}#${id}"${id === (home ? "about" : "experience") ? ' aria-current="location"' : ""}>${name}</a>`
  ).join("\n        ");
  const files = home ? ["style.css", "chapters.css"] : ["style.css", "study.css", "chapters.css"];
  const styles = files.map(file =>
    `<link rel="stylesheet" href="${root}${file}?v=${version(file)}">`
  ).join("\n  ");
  return `<!doctype html>
<!-- Generated by build.mjs. Edit content/ and rebuild. -->
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="theme-color" content="#ffffff">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:image" content="${site}assets/${escape(image || "portrait.webp")}">
  <meta property="og:url" content="${site}${home ? "" : path}">
  <link rel="icon" href="${root}mark.svg">
  <link rel="canonical" href="${site}${home ? "" : path}">
  ${styles}
  ${routes ? `<script type="application/json" id="project-routes">${JSON.stringify(routes)}</script>\n  ` : ""}<script src="${root}site.js?v=${version("site.js")}" defer></script>
</head>
<body id="top" class="${home ? 'home' : 'detail'}">
  <a class="skip-link" href="#main">跳到主要内容</a>
  <header class="site-header">
    <nav class="wrap nav" aria-label="主导航">
      <a class="brand" href="${homePath}#top"><img src="${root}mark.svg" width="32" height="32" alt="">Yixun Feng</a>
      <div class="nav-links">
        ${nav}
      </div>
      <a class="nav-github" href="https://github.com/fengyixun666">${icons.github} GitHub ${icons.external}</a>
    </nav>
  </header>
${content}
  <footer class="wrap footer"><span>冯一洵 · Yixun Feng</span><a href="#top">回到顶部 ↑</a></footer>
</body>
</html>
`.replace(/[ \t]+$/gm, "");
}

function videoMarkup(id, video, root) {
  const clips = (video.chapters ?? []).map(([time, label, end]) => {
    const clock = Math.floor(time / 60) + ":" + String(Math.floor(time % 60)).padStart(2, "0");
    const until = end == null ? "" : ` data-end="${end}"`;
    return `<button type="button" data-start="${time}"${until}><span>${clock}</span>${escape(label)}</button>`;
  }).join("\n");
  const format = video.format ? escape(video.format) + "-video" : "";
  const src = root + "assets/" + escape(video.file);
  return `<figure class="media-card ${format}"${id ? ` id="${escape(id)}"` : ""}>
      <video controls playsinline preload="none" aria-label="${escape(video.title)}"${video.poster ? ` poster="${root}assets/${escape(video.poster)}"` : ""}>
        <source src="${src}" type="video/mp4">
        <a href="${src}">打开录像</a>
      </video>
      <figcaption><strong>${escape(video.title)}</strong><p>${escape(video.caption ?? "")}</p>
        ${clips ? `<div class="clip-links" role="group" aria-label="跳转播放精选片段" hidden>${clips}</div>` : ""}
      </figcaption>
    </figure>`;
}

function renderCase(p) {
  const sections = p.sections.map(({anchor, label}) => `<a href="#${anchor}">${escape(label)}</a>`);
  const data = (p.metrics ?? []).map(([label, value, note]) =>
    `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd><dd class="metric-detail">${escape(note ?? "")}</dd></div>`
  ).join("\n");
  const tags = (p.tags ?? []).map(tag => `<li>${escape(tag)}</li>`).join("");
  const primary = p.featured?.demo;
  const action = primary ? `<a class="action" href="#${primary}">${icons.play} 看演示</a>` : "";
  const body = p.detail.replace(/{{video:([a-z0-9-]+)}}/g, (_, id) => {
    if (!p.videos[id]) throw Error(`${p.id}: unknown video ${id}`);
    return videoMarkup(id, p.videos[id], "../");
  });
  const content = template("case", {
    id: p.id, headingId: escape(p.headingId ?? p.id + "-title"),
    title: escape(p.title), subtitle: escape(p.subtitle ?? p.category), accent: p.accent,
    summary: escape(p.summary), links: p.links.join("\n"), sections: sections.join("\n"), body,
    question: p.question ? `<p class="question">${escape(p.question)}</p>` : "",
    contribution: p.contribution ? `<div class="ownership"><h2>我的贡献</h2><p>${escape(p.contribution)}</p></div>` : "",
    actions: `<div class="case-actions">${action}${p.links.join("")}</div>`,
    metrics: data ? `<dl class="metrics">${data}</dl>` : "",
    tags: tags ? `<ul class="tags" aria-label="技术栈">${tags}</ul>` : ""
  });
  return frame({ path: p.url, title: p.title + " · 冯一洵", description: p.summary,
    image: p.featured?.poster, content });
}

function featureCard(p) {
  const f = p.featured;
  const poster = "./assets/" + escape(f.poster);
  const preview = f.preview
    ? `<video class="preview" muted playsinline loop preload="none" data-src="./assets/${escape(f.preview)}" poster="${poster}" aria-hidden="true"></video>`
    : `<img src="${poster}" alt="">`;
  const target = f.demo ? `href="${p.url}#${f.demo}" data-demo="${p.id}"` : `href="${p.url}"`;
  const action = f.demo ? "看演示" : "查看项目";
  return `<article class="feature ${p.accent}">
    <a ${target} class="watch" aria-label="${escape(p.title)} · ${action}">
      ${preview}
      <span class="clip-label">${escape(f.label ?? p.category)}</span>
      <span class="watch-cta">${f.demo ? icons.play : icons.arrow} ${action}</span>
    </a>
    <div class="feature-copy">
      <div class="feature-title"><h3><a href="${p.url}">${escape(p.title)}</a></h3>
        ${f.result ? `<strong>${escape(f.result)}</strong>` : ""}
      </div>
      <p>${escape(f.description ?? p.subtitle ?? p.summary)}</p>
      <div class="feature-links">
        <a href="${p.url}">项目详解 ${icons.arrow}</a>
        ${p.links[0] ?? ""}
      </div>
    </div>
  </article>`;
}

function showcase() {
  if (!featured.length) return "";
  const demos = featured.filter(p => p.featured.demo).map(p => {
    const ids = Object.keys(p.videos);
    const choices = ids.map(id => `<button type="button" data-clip="${id}">${escape(p.videos[id].title.split(" · ")[0])}</button>`);
    const films = ids.map(id => `<template data-video="${id}">${videoMarkup("", p.videos[id], "./")}</template>`);
    return `<template id="demo-${p.id}" data-initial="${p.featured.demo}">
      ${ids.length > 1 ? `<div class="choices" role="group" aria-label="切换演示">${choices.join("")}</div>` : ""}
      ${films.join("\n")}
    </template>`;
  }).join("\n");
  return `<section class="highlights" aria-labelledby="featured-heading">
    <header class="section-heading">
      <h2 id="featured-heading">精选项目</h2>
      <button class="motion-switch" type="button" hidden>${icons.pause}${icons.play}<span>暂停预览</span></button>
    </header>
    <div class="feature-grid">${featured.map(featureCard).join("\n")}</div>
    ${demos}
    <dialog class="screening" aria-label="项目演示">
      <div class="viewer-tools"><a class="open-case">项目详解 ${icons.arrow}</a>
        <button type="button" aria-label="关闭演示" autofocus>${icons.close}</button>
      </div>
      <div class="playlist"></div>
      <div class="player" aria-live="polite"></div>
    </dialog>
  </section>`;
}

function projectRow(p) {
  const thumb = p.featured ? `<img src="./assets/${escape(p.featured.poster)}" width="160" height="100" loading="lazy" alt="">` : "";
  const title = p.detail ? `<a href="${p.url}">${escape(p.title)} ${icons.arrow}</a>` : escape(p.title);
  const sections = p.sections.filter(s => !s.extra).map(s =>
    `<a href="${p.url}#${s.anchor}"><strong>${escape(s.label)}</strong><span>${escape(s.brief ?? "")}</span>${icons.arrow}</a>`
  );
  const links = p.detail ? [`<a href="${p.url}">项目详解</a>`] : [...p.links];
  if (p.featured?.demo) links.push(`<a href="${p.url}#${p.featured.demo}" data-demo="${p.id}">播放演示</a>`);
  if (p.detail && p.links.length) links.push(p.links[0]);
  return `<article class="entry" id="${p.id}">
    ${thumb}
    <div class="entry-copy">
      <h4>${title}</h4>
      <p class="entry-meta">${[p.subtitle, p.role].filter(Boolean).map(escape).join(" · ")}</p>
      <p>${escape(sections.length && p.question ? p.question : p.summary)}</p>
      ${sections.length ? `<nav class="entry-sections" aria-label="${escape(p.title)} 工作内容">${sections.join("")}</nav>` : ""}
      ${links.length ? `<div class="entry-links">${links.join("")}</div>` : ""}
    </div>
  </article>`;
}

function catalog() {
  const groups = Map.groupBy(projects.filter(p => !p.exploration), p => p.category);
  const filters = [...groups].map(([category]) =>
    `<button type="button" data-filter="${escape(category)}" aria-pressed="false">${escape(category)}</button>`
  ).join("");
  const lists = [...groups].map(([category, items]) =>
    `<section class="group" data-category="${escape(category)}">
      <h3>${escape(category)}</h3>
      ${items.map(projectRow).join("\n")}
    </section>`
  ).join("\n");
  return `<div class="filters" role="group" aria-label="按项目类别筛选" hidden>
    <button type="button" data-filter="" aria-pressed="true">全部</button>${filters}
  </div>${lists}`;
}

// Route pre-existing résumé fragments to their new detail pages.
const pages = new Map();
const routes = Object.create(null);
for (const p of details) {
  const page = renderCase(p);
  pages.set(p.url, page);
  for (const [, id] of page.matchAll(/\sid="([a-z0-9-]+)"/g)) {
    if (["top", "main"].includes(id)) continue;
    if (routes[id] || homeLinks.some(([anchor]) => anchor === id)) throw Error(`Duplicate anchor ${id}`);
    routes[id] = p.url;
  }
}

const shortcuts = featured.map(p => `<a href="${p.url}">${escape(p.title)} ${icons.arrow}</a>`).join("\n");
const exploratory = projects.filter(p => p.exploration);
const explorations = exploratory.length ? `<section class="section-block" id="explorations">
    <header class="section-heading"><h2>近期探索</h2><span lang="en">Research notes</span></header>
    ${exploratory.map(projectRow).join("\n")}
  </section>` : "";
const home = template("home", { shortcuts, featured: showcase(), profile: read("content/profile.html"), catalog: catalog(), explorations });
pages.set("index.html", frame({
  path: "index.html", title: "冯一洵 · Yixun Feng | 具身智能与机器人学习",
  description: "华中科技大学机械工程硕士生冯一洵的个人主页。展示机器人学习、世界动作模型、仿真评测与真机控制实践。",
  content: home, routes
}));

// Validate every local asset and fragment before writing any page.
if (existsSync("projects")) {
  for (const name of readdirSync("projects")) {
    const path = "projects/" + name;
    if (name.endsWith(".html") && !pages.has(path) && read(path).includes("Generated by build.mjs.")) {
      throw Error(`${path} is no longer generated. Remove it or restore its source.`);
    }
  }
}
for (const [file, html] of pages) {
  if (/{{[^{}]*}}/.test(html)) throw Error(`${file}: unresolved template slot`);
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
  if (new Set(ids).size !== ids.length) throw Error(`${file}: duplicate id`);
  if (file === "index.html") {
    for (const id of ids) {
      if (routes[id] && routes[id] !== `projects/${id}.html`) throw Error(`Conflicting anchor ${id}`);
    }
  }
  for (const [, value] of html.matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
    const url = new URL(value.replaceAll("&amp;", "&"), new URL(file, site));
    if (url.origin !== site.origin) continue;
    const target = decodeURIComponent(url.pathname.slice(1)) || "index.html";
    if (!pages.has(target) && !existsSync(target)) throw Error(`${file}: missing ${target}`);
    if (url.hash && !pages.get(target)?.includes(`id="${url.hash.slice(1)}"`)) {
      throw Error(`${file}: unknown destination ${value}`);
    }
  }
}
for (const [file, html] of pages) {
  if (existsSync(file) && read(file) === html) continue;
  if (process.argv.includes("--check")) throw Error(`${file} needs rebuilding`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
console.log(`Verified ${projects.length} projects · ${featured.length} featured · ${pages.size} HTML pages`);
