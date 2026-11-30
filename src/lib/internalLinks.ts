import { useBlogs } from './blogStore'
import { categoryPath } from './categoryPath'
import { useCategories } from './categoryStore'
import { isJobUnavailable } from './jobDeadline'
import { useJobs } from './jobStore'
import { sortByNewest } from './sortByNewest'
import { useUpdates } from './updateStore'

export interface InternalLinkOption {
  label: string
  url: string
}

export interface InternalLinkGroup {
  label: string
  options: InternalLinkOption[]
}

const sitePages: InternalLinkOption[] = [
  { label: 'Home', url: '/' },
  { label: 'All jobs', url: '/jobs/' },
  { label: 'Admissions', url: '/admissions/' },
  { label: 'Results', url: '/results/' },
  { label: 'Guides & articles', url: '/blogs/' },
  { label: 'About us', url: '/about/' },
  { label: 'Contact us', url: '/contact/' },
  { label: 'Privacy policy', url: '/privacy-policy/' },
  { label: 'Disclaimer', url: '/disclaimer/' },
  { label: 'Editorial policy', url: '/editorial-policy/' },
  { label: 'Terms & conditions', url: '/terms/' },
]

// Every public page an admin can link to, grouped for a picker. Only published content is listed
// so links never point at drafts.
export function useInternalLinkGroups(): InternalLinkGroup[] {
  const blogs = useBlogs()
  const jobs = useJobs()
  const updates = useUpdates()
  const categories = useCategories()

  const groups: InternalLinkGroup[] = [
    { label: 'Main pages', options: sitePages },
    { label: 'Job categories', options: categories.map((category) => ({ label: category.name, url: categoryPath(category.slug) })) },
    {
      label: 'Guides & articles',
      options: sortByNewest(blogs.filter((blog) => blog.status === 'Published' && blog.slug)).map((blog) => ({ label: blog.title, url: `/blogs/${blog.slug}/` })),
    },
    {
      label: 'Open jobs',
      options: sortByNewest(jobs.filter((job) => job.slug && !isJobUnavailable(job))).map((job) => ({ label: `${job.title} — ${job.department}`, url: `/jobs/${job.slug}/` })),
    },
    {
      label: 'Admissions & results',
      options: sortByNewest(updates.filter((item) => item.status === 'Published')).map((item) => ({
        label: `${item.kind === 'results' ? 'Result' : 'Admission'}: ${item.title}`,
        url: `/${item.kind}/#update-${encodeURIComponent(item.id)}`,
      })),
    },
  ]
  return groups.filter((group) => group.options.length > 0)
}
