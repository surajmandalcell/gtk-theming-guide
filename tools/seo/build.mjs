// Writes the static chapter pages, sitemap.xml, llms.txt and llms-full.txt from
// the markdown files. index.html is both the home page and the page template.
//   npm ci && npm run build    write the files
//   npm run check              fail when a file is out of date
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const ROOT = new URL('../../', import.meta.url);
const SITE = 'https://gtkthemingguide.surajmandal.in/';
const REPO = 'https://github.com/surajmandalcell/gtk-theming-guide';
const NAME = 'Gtk Theming Guide';
const SUMMARY =
  'A beginner guide to making your own GTK 3 theme and icon theme on Linux, with GTK CSS selectors, theme file locations, GTK Inspector and theme testing.';
const LICENSE = 'https://www.gnu.org/licenses/gpl-3.0.html';
const IMAGE = {
  file: '_media/home_img_header.png',
  alt: 'Two Linux penguin logos, one on a light background and one on a dark background',
};
const AUTHOR = { '@type': 'Person', name: 'Suraj Mandal', url: 'https://github.com/surajmandalcell' };

// One entry for the home page and one for each link in _sidebar.md.
const PAGES = [
  { md: 'index', type: 'TechArticle', label: NAME, title: 'Gtk Theming Guide: how to create your own GTK theme', description: SUMMARY },
  {
    md: 'getting_started',
    type: 'TechArticle',
    title: 'Getting Started with GTK theming: tools, basics and theme location',
    description:
      'Enable GTK Inspector, learn what a GTK theme is and how it uses CSS, and find the folders where GTK 3 looks for gtk.css and installed themes.',
  },
  {
    md: 'creating_gtk_themes',
    type: 'TechArticle',
    title: 'Creating GTK 3 themes: gtk.css, selectors, colors and testing',
    description:
      'Study the Ambiance GTK 3 theme, then use @import, GTK CSS selectors, pseudo-classes and @define-color in gtk.css, and test the theme with previewer tools.',
  },
  {
    md: 'faq_gtk_themes',
    type: 'FAQPage',
    title: 'GTK theme FAQ: CSS selectors, class names and notebook tab borders',
    description:
      'How to find the CSS selector and class names of a GTK widget with GTK Inspector, and how to add borders to GTK 3 notebook tabs.',
    contributor: { '@type': 'Person', name: 'Hiren', url: 'https://github.com/Hiren-Mehta' },
  },
  {
    md: 'creating_icon_theme',
    type: 'TechArticle',
    title: 'Creating an icon theme for Linux: folders, index.theme and cursors',
    description:
      'Where Linux icon themes are stored, how their folders and index.theme file are structured, which permissions to set, and how cursor themes work.',
  },
  {
    md: 'further_reading',
    type: 'WebPage',
    title: 'Further reading: icon theme and icon naming specifications',
    description:
      'Links to the freedesktop.org icon theme and icon naming specifications, the Tango icon library and guidelines, and a GUI reading guide.',
  },
  {
    md: 'CREDITS',
    type: 'WebPage',
    title: 'Credits: who made the Gtk Theming Guide',
    description: 'Suraj Mandal created the docs, content and site of the Gtk Theming Guide. The site is built with Docsify.',
  },
];

// Commands listed in llms.txt. The build fails if the guide no longer has them.
const COMMANDS = [
  ['getting_started', 'gsettings set org.gtk.Settings.Debug enable-inspector-keybinding true', 'turn on the GTK Inspector shortcut (Control-Shift-I or Control-Shift-D)'],
  ['getting_started', 'GTK_DEBUG=interactive your-app', 'start one app with GTK Inspector open'],
  ['getting_started', 'sudo apt-get install libgtk-3-dev', "fix the error `No such schema 'org.gtk.Settings.Debug'`"],
  ['creating_icon_theme', 'chown -R root:root ./THEME_NAME', 'set the owner of an icon theme in /usr/share/icons'],
  ['creating_icon_theme', 'find ./THEME_NAME -type d -exec chmod 755 {} \\;', 'set the folder permissions of an icon theme'],
  ['creating_icon_theme', 'find ./THEME_NAME -type f -exec chmod 644 {} \\;', 'set the file permissions of an icon theme'],
];

const path = file => fileURLToPath(new URL(file, ROOT));
const read = file => readFileSync(path(file), 'utf8').replace(/\r\n/g, '\n');
const fail = message => {
  console.error(message);
  process.exit(1);
};
const escape = text =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isHome = page => page.md === 'index';
const fileOf = page => (isHome(page) ? 'index.html' : `${page.md}.html`);
const hrefOf = page => (isHome(page) ? './' : fileOf(page));
const urlOf = page => SITE + (isHome(page) ? '' : fileOf(page));

function pngSize(file) {
  const png = readFileSync(path(file));
  if (png.toString('latin1', 1, 4) !== 'PNG') fail(`${file} is not a PNG image`);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

// The same heading ids that docsify makes.
function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[\u2000-\u206F\u2E00-\u2E7F\\'!"#$%&()*+,./:;<=>?@[\]^`{|}~]/g, '')
    .replace(/\s/g, '-')
    .replace(/^(\d)/, '_$1');
}

function render(markdown) {
  const seen = {};
  let localImages = 0;

  return new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        let id = slugify(text.replace(/\{docsify-ignore(-all)?\}/, ''));
        seen[id] = (seen[id] ?? -1) + 1;
        if (seen[id]) id += `-${seen[id]}`;
        const html = this.parser.parseInline(tokens).replace(/\s*\{docsify-ignore(-all)?\}/, '');
        return `<h${depth} id="${id}"><a href="#${id}" class="anchor"><span>${html}</span></a></h${depth}>\n`;
      },
      code({ text, lang = 'markup' }) {
        return `<pre data-lang="${escape(lang)}" class="language-${escape(lang)}"><code class="lang-${escape(lang)} language-${escape(lang)}">${escape(text)}</code></pre>\n`;
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        const page = PAGES.find(p => href === `${p.md}.md`);
        if (page) return `<a href="${hrefOf(page)}">${text}</a>`;
        if (!/^(https?:|mailto:)/.test(href)) fail(`No page for the link ${href}`);
        return `<a href="${escape(href)}" target="_blank" rel="noopener">${text}</a>`;
      },
      image({ href, text }) {
        if (/^https?:/.test(href)) return `<img src="${escape(href)}" alt="${escape(text)}">`;
        const { width, height } = pngSize(href);
        const hint = localImages++ ? 'loading="lazy"' : 'fetchpriority="high"';
        return `<img src="${escape(href)}" data-origin="${escape(href)}" alt="${escape(text)}" width="${width}" height="${height}" ${hint}>`;
      },
    },
  }).parse(markdown);
}

const toText = html =>
  html
    .replace(/<ol>[^]*?<\/ol>/g, list => {
      let step = 0;
      return list.replace(/<li>/g, () => `${++step}. `);
    })
    .replace(/<li>/g, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{2,}/g, '\n')
    .trim();

function questions(markdown) {
  return markdown
    .split(/^### /m)
    .slice(1)
    .map(part => {
      const end = part.indexOf('\n');
      return {
        '@type': 'Question',
        name: part.slice(0, end).trim(),
        acceptedAnswer: { '@type': 'Answer', text: toText(render(part.slice(end))) },
      };
    });
}

function jsonLd(page) {
  const url = urlOf(page);
  const website = { '@type': 'WebSite', '@id': `${SITE}#website`, name: NAME, url: SITE, description: SUMMARY, inLanguage: 'en', publisher: AUTHOR };
  const article = {
    '@type': page.type,
    '@id': `${url}#page`,
    url,
    ...(page.type === 'TechArticle' && { headline: page.title, mainEntityOfPage: url }),
    name: page.title,
    description: page.description,
    inLanguage: 'en',
    image: SITE + IMAGE.file,
    author: AUTHOR,
    ...(page.contributor && { contributor: page.contributor }),
    license: LICENSE,
    isPartOf: { '@id': `${SITE}#website` },
    ...(page.type === 'FAQPage' && { mainEntity: questions(read(`${page.md}.md`)) }),
  };
  const crumbs = [PAGES[0], ...(isHome(page) ? [] : [page])];
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.label, item: urlOf(p) })),
  };
  const graph = { '@context': 'https://schema.org', '@graph': [website, article, breadcrumb] };
  return JSON.stringify(graph, null, 2).replace(/</g, '\\u003c');
}

function head(page) {
  const { width, height } = pngSize(IMAGE.file);
  const title = escape(page.title);
  const description = escape(page.description);
  const url = urlOf(page);
  const image = SITE + IMAGE.file;
  return `<title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <link rel="alternate" type="text/markdown" href="${SITE}${page.md}.md">
    <meta property="og:site_name" content="${NAME}">
    <meta property="og:type" content="${isHome(page) ? 'website' : 'article'}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:width" content="${width}">
    <meta property="og:image:height" content="${height}">
    <meta property="og:image:alt" content="${IMAGE.alt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">
    <meta name="twitter:image:alt" content="${IMAGE.alt}">
    <script type="application/ld+json">
${jsonLd(page)}
    </script>`;
}

// The same markup that docsify renders, so the page looks the same before and
// after docsify starts. The inline style cancels the theme's "Loading..." style.
function content(page) {
  return `<div id="app" data-page="${isHome(page) ? '' : page.md}" style="--theme-color:#EE6C62;display:contents;font:inherit;text-align:inherit">
<main>
<aside class="sidebar">
<h1 class="app-name"><a class="app-name-link" href="./">${NAME}</a></h1>
<div class="sidebar-nav">
${render(read('_sidebar.md')).trim().replace(/<li><p>(.*)<\/p>\n<\/li>/g, '<li>$1</li>')}
</div>
</aside>
<section class="content">
<article id="main" class="markdown-section">
${render(read(`${page.md}.md`)).trim()}
</article>
</section>
</main>
</div>`;
}

function fill(template, name, value) {
  const start = `<!-- static:${name} -->`;
  const end = `<!-- /static:${name} -->`;
  const from = template.indexOf(start);
  const to = template.indexOf(end);
  if (from < 0 || to < from) fail(`index.html has no ${start} ... ${end} block`);
  return `${template.slice(0, from + start.length)}\n    ${value}\n    ${template.slice(to)}`;
}

function llmsTxt() {
  const link = page => `- [${page.title}](${SITE}${page.md}.md): ${page.description}`;
  const commands = COMMANDS.map(([md, command, use]) => {
    if (!read(`${md}.md`).includes(command)) fail(`${md}.md no longer has the command: ${command}`);
    return `- \`${command}\`: ${use}`;
  });
  return `# ${NAME}

> ${SUMMARY}

The guide covers GTK 3 and is written in English by Suraj Mandal and contributors. It is licensed under GPL-3.0. Each page below is the markdown source; the web page has the same name with .html.

## Guide

${PAGES.filter(p => p.type !== 'WebPage').map(link).join('\n')}

## Main commands

${commands.join('\n')}

## Where a GTK 3 theme goes

- \`~/.themes/NAME/gtk-3.0/gtk.css\`: a theme for one user
- \`/usr/share/themes/NAME/gtk-3.0/gtk.css\`: a theme for all users
- \`~/.config/gtk-3.0/gtk.css\`: CSS that one user adds on top of the theme

## Optional

- [Full guide in one file](${SITE}llms-full.txt)
${PAGES.filter(p => p.type === 'WebPage').map(link).join('\n')}
- [Source on GitHub](${REPO})
`;
}

const sidebar = [...read('_sidebar.md').matchAll(/\[([^\]]+)\]\(([^)]+)\.md\)/g)];
for (const [, label, md] of sidebar) {
  const page = PAGES.find(p => p.md === md);
  if (!page) fail(`_sidebar.md links to ${md}.md, but tools/seo/build.mjs has no entry for it`);
  page.label = label;
}
const unlisted = PAGES.find(p => !p.label);
if (unlisted) fail(`${unlisted.md}.md is not linked in _sidebar.md`);

const template = read('index.html');
const output = Object.fromEntries(
  PAGES.map(page => [fileOf(page), fill(fill(template, 'head', head(page)), 'content', content(page))]),
);
output['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map(page => `  <url><loc>${urlOf(page)}</loc></url>`).join('\n')}
</urlset>
`;
output['llms.txt'] = llmsTxt();
output['llms-full.txt'] =
  PAGES.map(page => `<!-- Source: ${urlOf(page)} -->\n\n${read(`${page.md}.md`).trim()}\n`).join('\n');

if (process.argv.includes('--check')) {
  const stale = Object.keys(output).filter(file => !existsSync(path(file)) || read(file) !== output[file]);
  if (stale.length) {
    fail(`Out of date: ${stale.join(', ')}\nRun: npm ci --prefix tools/seo && npm run build --prefix tools/seo`);
  }
  console.log(`${Object.keys(output).length} files are up to date`);
} else {
  for (const [file, text] of Object.entries(output)) writeFileSync(path(file), text);
  console.log(`Wrote ${Object.keys(output).join(', ')}`);
}
