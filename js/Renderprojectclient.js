// Escapes text so quotes/&/<> coming from Sanity content can't break the HTML we inject.
function escapeHtml(text) {
  if (!text) return ''
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Turns one uploaded media item into an <img> or <video> tag, or '' if the slot is empty.
function mediaTag(mediaItem, extraClass) {
  if (!mediaItem || !mediaItem.asset) return ''
  const {url, mimeType} = mediaItem.asset
  const isVideo = mimeType && mimeType.startsWith('video/')

  if (isVideo) {
    return `<video class="${extraClass}" src="${url}" autoplay muted loop playsinline></video>`
  }
  return `<img class="${extraClass}" src="${url}" alt="">`
}

// Renders a desktop+mobile media pair; both are in the markup and a CSS media query picks which shows.
function renderMediaSlot(desktopItem, mobileItem) {
  if (!desktopItem) return ''
  const desktopTag = mediaTag(desktopItem, 'media-desktop')
  const mobileTag = mobileItem ? mediaTag(mobileItem, 'media-mobile') : ''
  return desktopTag + mobileTag
}

// Full-bleed layouts were merged into wide. Sanity content was migrated, but
// this keeps any block that still carries an old name rendering correctly.
const LAYOUT_ALIASES = {'full-bleed': 'wide', '2-full-bleed': '2-wide'}
const LAYOUTS = ['wide', 'small', '2-wide', '2-small']

// Renders one content block into a div carrying its layout type as a class name.
function renderContentBlock(block) {
  const slot1 = renderMediaSlot(block.image1, block.mobileImage1)
  const slot2 = renderMediaSlot(block.image2, block.mobileImage2)
  const aliased = LAYOUT_ALIASES[block.type] || block.type
  const fallback = block.image2 ? '2-wide' : 'wide' // layout left unset in Sanity
  const layout = LAYOUTS.includes(aliased) ? aliased : fallback

  return `
    <div class="content-block content-block--${layout}">
      ${slot1}
      ${slot2}
    </div>`
}

// Renders the optional hero image above the info section, styled like a wide content block; '' if unset.
function renderHeroImage(project) {
  if (!project.heroImage || !project.heroImage.asset) return ''
  return `
    <div class="content-block content-block--wide">
      ${mediaTag(project.heroImage, '')}
    </div>`
}

// Renders the top info section: underlined title, then description/client-credit-year/tags.
function renderProjectInfo(project) {
  const tagsHtml = (project.tags || [])
    .map(tag => `<p>#${escapeHtml(tag)}</p>`)
    .join('')

  return `
    <div class="project-info">
      <h1 class="project-title">${escapeHtml(project.webTitle)}</h1>
      <div class="project-info-row">
        <div class="project-description">${escapeHtml(project.description)}</div>
        <div class="project-meta">
          <p>For: ${escapeHtml(project.client)}</p>
          <p>${escapeHtml(project.credit)}</p>
          <p>Year: ${escapeHtml(project.year)}</p>
        </div>
        <div class="project-tags">${tagsHtml}</div>
      </div>
    </div>`
}

// Builds the full project HTML: optional hero image, info section, then every content block.
export function buildProjectHTML(project) {
  const blocksHtml = (project.content || []).map(renderContentBlock).join('\n')
  return renderHeroImage(project) + renderProjectInfo(project) + blocksHtml
}

// Renders the prev/next/home footer nav, styled like the header buttons.
export function buildProjectFooterHTML(prevProject, nextProject) {
  const prevSlug = prevProject.slug ? prevProject.slug.current : ''
  const nextSlug = nextProject.slug ? nextProject.slug.current : ''

  return `
    <div class="project-footer">
      <a class="header-text project-footer-prev" href="/project/${encodeURIComponent(prevSlug)}">← ${escapeHtml(prevProject.webTitle)}</a>
      <a class="header-text project-footer-home" href="/work">return home</a>
      <a class="header-text project-footer-next" href="/project/${encodeURIComponent(nextSlug)}">${escapeHtml(nextProject.webTitle)} →</a>
    </div>`
}