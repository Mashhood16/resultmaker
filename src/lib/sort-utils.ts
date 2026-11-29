/**
 * Utility functions for consistent natural sorting of students by roll number.
 */

/**
 * Natural numeric comparator for student roll numbers.
 * Sorts roll numbers in proper numeric order: "1", "2", "3" ... "9", "10", "11", "REG-01", etc.
 * Any missing or empty roll numbers are placed at the end, sorted alphabetically by name.
 */
export function compareRollNumbers(
  rollA: string | null | undefined,
  rollB: string | null | undefined,
  nameA: string = '',
  nameB: string = ''
): number {
  const rA = (rollA || '').trim()
  const rB = (rollB || '').trim()

  // If neither has a roll number, fallback to name
  if (!rA && !rB) {
    return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' })
  }
  // Put missing roll numbers at the bottom
  if (!rA) return 1
  if (!rB) return -1

  const numA = parseInt(rA, 10)
  const numB = parseInt(rB, 10)

  // If both are pure integers (e.g. "1" and "10")
  if (!isNaN(numA) && !isNaN(numB) && String(numA) === rA && String(numB) === rB) {
    if (numA !== numB) return numA - numB
  }

  // Alphanumeric natural comparison (e.g. "1A", "2", "10", "REG-01", "REG-02")
  const comp = rA.localeCompare(rB, undefined, { numeric: true, sensitivity: 'base' })
  if (comp !== 0) return comp

  return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' })
}
