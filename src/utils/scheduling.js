import { addDays, isWeekend, format, isAfter, isBefore, startOfDay } from 'date-fns'

/**
 * Add N calendar or business days to a date.
 * Business days skip Saturday and Sunday.
 */
export function addOffsetDays(date, offset, dayType = 'business') {
  if (offset === 0) return new Date(date)
  if (dayType === 'calendar') return addDays(date, offset)

  let current = new Date(date)
  let remaining = offset
  while (remaining > 0) {
    current = addDays(current, 1)
    if (!isWeekend(current)) remaining--
  }
  return current
}

/**
 * Given a sequence and enrollment start date, return an array of
 * { stepId, scheduledDate } objects.
 */
export function computeScheduledDates(sequence, startDate) {
  const base = startOfDay(new Date(startDate))
  const results = []
  let cursor = base

  for (const step of sequence.steps) {
    const scheduled = addOffsetDays(cursor, step.dayOffset, step.dayType)
    results.push({ stepId: step.id, scheduledDate: scheduled })
    cursor = scheduled
  }

  return results
}

export function formatScheduledDate(date) {
  const d = new Date(date)
  const today = startOfDay(new Date())
  const tomorrow = addDays(today, 1)

  if (d.getTime() === today.getTime()) return 'Today'
  if (d.getTime() === tomorrow.getTime()) return 'Tomorrow'
  return format(d, 'MMM d, yyyy')
}

export function isOverdue(date) {
  const d = startOfDay(new Date(date))
  const today = startOfDay(new Date())
  return isBefore(d, today)
}

export function isDueToday(date) {
  const d = startOfDay(new Date(date))
  const today = startOfDay(new Date())
  return d.getTime() === today.getTime()
}

export function isDueFuture(date) {
  const d = startOfDay(new Date(date))
  const today = startOfDay(new Date())
  return isAfter(d, today)
}
