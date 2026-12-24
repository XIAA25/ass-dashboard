import { apiBlob } from './client'

/** The whole database as one file. */
export function fetchBackup(): Promise<Blob> {
  return apiBlob('/admin/backup')
}
