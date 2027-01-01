import type { Job } from '../types'

// The stock photo the admin used to add when a job had no image; treated as "no image".
const legacyPlaceholder = 'images.unsplash.com/photo-1522202176988-66273c2fd55f'

// True when the job has its own image; otherwise the designed JobThumbnail is shown.
export function hasOwnThumbnail(job: Pick<Job, 'thumbnailUrl'>) {
  return Boolean(job.thumbnailUrl?.trim()) && !job.thumbnailUrl.includes(legacyPlaceholder)
}
