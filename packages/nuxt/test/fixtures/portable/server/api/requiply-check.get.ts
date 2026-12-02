import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler((event) => {
  const requiply = useRequiplyServer(event)
  return { reports: typeof requiply.reports.revenue === 'function', sameClient: requiply === useRequiplyServer(event) }
})
