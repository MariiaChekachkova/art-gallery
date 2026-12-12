const DEFAULT_API_URL = 'https://openaccess-api.clevelandart.org/api'
const API_URL = import.meta.env.VITE_CMA_API_URL ?? DEFAULT_API_URL

export const ARTWORKS_LIMIT = 20
/** Request extra items so that 20 remain after items without an image are dropped. */
const FETCH_LIMIT = 30

export interface Artwork {
  id: number
  title: string
  artist: string
  year: string
  imageUrl: string
  alt: string
  /** Optional details: set only when the API gives non-empty text. */
  technique?: string
  /** Parts of the measurements text, e.g. "Framed: …", "Unframed: …". */
  dimensions?: string[]
  /** Plain text; may contain line breaks. */
  description?: string
}

interface ApiCreator {
  description: string | null
  role: string | null
}

interface ApiArtwork {
  id: number
  title: string | null
  creators: ApiCreator[] | null
  creation_date: string | null
  images: { web?: { url: string } | null } | null
  technique: string | null
  measurements: string | null
  description: string | null
}

interface ApiArtworksResponse {
  data: ApiArtwork[]
}

function buildArtworksUrl(query: string): string {
  const params = new URLSearchParams({
    type: 'Painting',
    has_image: '1',
    limit: String(FETCH_LIMIT),
    fields: 'id,title,creators,creation_date,images,technique,measurements,description',
  })
  const keyword = query.trim()
  if (keyword) params.set('q', keyword)
  return `${API_URL}/artworks/?${params}`
}

/** "Vincent van Gogh (Dutch, 1853–1890)" → "Vincent van Gogh" */
function artistName(creators: ApiCreator[] | null): string {
  const description = creators?.[0]?.description?.trim()
  if (!description) return 'Unknown artist'
  return description.replace(/\s*\(.*\)\s*$/, '') || description
}

/**
 * Turns an HTML fragment from the API into plain text with line breaks.
 * The HTML is parsed in an inert <template>: scripts and event handlers do not run,
 * and images, styles or frames are not loaded.
 */
export function htmlToText(html: string): string {
  const template = document.createElement('template')
  // Raw line breaks in the source are only wrapping (e.g. from wall labels), not breaks:
  // turn them into spaces, so that only <br> and </p> give line breaks.
  template.innerHTML = html
    .replace(/\r\n?|\n/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p\s*>/gi, '\n\n')
  template.content.querySelectorAll('script, style, noscript').forEach((element) => element.remove())
  return (template.content.textContent ?? '')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function dimensionParts(measurements: string | null): string[] {
  return (measurements ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part !== '')
}

function toArtwork(item: ApiArtwork): Artwork | null {
  const imageUrl = item.images?.web?.url
  if (!imageUrl) return null
  const title = item.title?.trim() || 'Untitled'
  const artist = artistName(item.creators)
  const artwork: Artwork = {
    id: item.id,
    title,
    artist,
    year: item.creation_date?.trim() ?? '',
    imageUrl,
    alt: `${title} by ${artist}`,
  }
  const technique = item.technique?.trim()
  if (technique) artwork.technique = technique
  const dimensions = dimensionParts(item.measurements)
  if (dimensions.length > 0) artwork.dimensions = dimensions
  const description = item.description ? htmlToText(item.description) : ''
  if (description) artwork.description = description
  return artwork
}

export async function fetchArtworks(signal?: AbortSignal, query = ''): Promise<Artwork[]> {
  const response = await fetch(buildArtworksUrl(query), { signal })
  if (!response.ok) {
    throw new Error(`Artworks API request failed with status ${response.status}`)
  }
  const body = (await response.json()) as ApiArtworksResponse
  return body.data
    .map(toArtwork)
    .filter((artwork): artwork is Artwork => artwork !== null)
    .slice(0, ARTWORKS_LIMIT)
}
