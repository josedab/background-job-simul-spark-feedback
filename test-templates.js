// Simple test to verify template structure
import { JOB_TEMPLATES, getTemplateCategories, createJob } from './src/lib/job-utils.ts'

console.log('Total templates:', JOB_TEMPLATES.length)
console.log('Categories:', getTemplateCategories())
console.log('Sample template:', JOB_TEMPLATES[0])

const testJob = createJob(JOB_TEMPLATES[0], 'Test Job', 'high')
console.log('Created job:', testJob)