import { generateRecurrences } from '../services/recurrences/generate-recurrences.ts'
import { createJob } from './create-job.ts'

export function startRecurrencesJob() {
  return createJob({
    name: 'RecurrencesJob',
    fn: async () => {
      await generateRecurrences()
    },
    schedule: {
      production: '*/5 * * * *',
      development: '*/5 * * * *',
    },
  })
}
