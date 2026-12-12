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
}

interface ApiArtworksResponse {
  data: ApiArtwork[]
}

function buildArtworksUrl(query: string): string {
  const params = new URLSearchParams({
    type: 'Painting',
    has_image: '1',
    limit: String(FETCH_LIMIT),
    fields: 'id,title,creators,creation_date,images',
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

function toArtwork(item: ApiArtwork): Artwork | null {
  const imageUrl = item.images?.web?.url
  if (!imageUrl) return null
  const title = item.title?.trim() || 'Untitled'
  const artist = artistName(item.creators)
  return {
    id: item.id,
    title,
    artist,
    year: item.creation_date?.trim() ?? '',
    imageUrl,
    alt: `${title} by ${artist}`,
  }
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
