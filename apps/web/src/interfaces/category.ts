export interface Category {
  id: string
  name: string
  slug: string
  color: string
  owner: {
    id: string
    name: string | null
    avatarUrl: string | null
  }
  createdAt: string
}
