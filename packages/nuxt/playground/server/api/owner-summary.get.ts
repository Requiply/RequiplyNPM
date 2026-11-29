export default defineEventHandler(async (event) => {
  const report = await useRequiplyServer(event).reports.revenue({ groupBy: 'month' })
  // Hand the page only the figures it shows, never the raw report.
  return {
    currency: report.currency,
    totalRevenue: report.totals.totalRevenue,
    bookingCount: report.totals.bookingCount,
  }
})
