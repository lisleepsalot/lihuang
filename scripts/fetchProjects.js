const {createClient} = require('@sanity/client')
const fs = require('fs')
const path = require('path')

const OUTPUT_FILE = path.join(__dirname, '..', 'projects.json') // repo root, where the pages fetch it from
const PROJECT_PAGES_DIR = path.join(__dirname, '..', 'project') // served as /project/<slug>
const PROJECT_TEMPLATE = path.join(__dirname, 'project-template.html')
const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/i // anything else would make a broken or unsafe file name

// Connects to your Sanity project. useCdn:false reads straight from the API —
// the CDN can lag a minute behind a publish, and the sync workflow runs right after one.
const client = createClient({
  projectId: '91e2aldw',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: false,
})

// GROQ query: grabs every Project document, and for every media slot,
// expands the uploaded file's reference into a real, usable URL + its file type.
const PROJECTS_QUERY = `*[_type == "project"]{
  ...,
  coverImage{asset->{url, mimeType}},
  heroImage{asset->{url, mimeType}},
  content[]{
    ...,
    image1{asset->{url, mimeType}},
    mobileImage1{asset->{url, mimeType}},
    image2{asset->{url, mimeType}},
    mobileImage2{asset->{url, mimeType}}
  }
}`

// Fetches all projects from Sanity and returns them as a plain JS array.
async function fetchProjects() {
  return client.fetch(PROJECTS_QUERY)
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// GitHub Pages can only serve /project/<slug> if a real file exists there, so
// each project gets a copy of the template. The page itself still renders from
// projects.json at runtime; the file mainly gives it a URL and a proper title.
// Old pages are cleared first so renamed or deleted projects don't linger.
// index.html is kept: it forwards old /project?slug= links.
function writeProjectPages(projects) {
  const template = fs.readFileSync(PROJECT_TEMPLATE, 'utf8')
  fs.mkdirSync(PROJECT_PAGES_DIR, {recursive: true})

  for (const file of fs.readdirSync(PROJECT_PAGES_DIR)) {
    if (file.endsWith('.html') && file !== 'index.html') {
      fs.unlinkSync(path.join(PROJECT_PAGES_DIR, file))
    }
  }

  let count = 0
  for (const project of projects) {
    const slug = project.slug && project.slug.current
    if (!slug) continue
    if (!SAFE_SLUG.test(slug)) {
      console.warn(`Skipping page for "${project.webTitle}": slug "${slug}" isn't letters/numbers/dashes`)
      continue
    }

    const title = project.webTitle ? `${escapeHtml(project.webTitle)} — Li Huang` : 'Li Huang'
    fs.writeFileSync(path.join(PROJECT_PAGES_DIR, `${slug}.html`), template.replace('{{TITLE}}', title))
    count++
  }
  console.log(`Wrote ${count} project page(s) to project/`)
}

// Runs the fetch, then saves the result to a local JSON file so your
// render scripts can read project data straight off disk, no internet call needed.
async function main() {
  const projects = await fetchProjects()
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(projects, null, 2))
  console.log(`Saved ${projects.length} project(s) to projects.json`)
  writeProjectPages(projects)
}

main()