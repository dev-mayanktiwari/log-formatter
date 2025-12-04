/**
 * Convert UTC timestamp to IST (Indian Standard Time)
 * IST is UTC+5:30
 */
export function convertUTCToIST(utcTimestamp) {
  if (!utcTimestamp || utcTimestamp === 'N/A') {
    return 'N/A'
  }

  try {
    // Handle different timestamp formats
    let date
    
    // Try to parse as ISO string
    if (typeof utcTimestamp === 'string') {
      // Handle formats like "2025-12-04T15:49:00.170+05:30" or "2025-12-04T15:49:00.170Z"
      date = new Date(utcTimestamp)
      
      // If parsing failed, try other formats
      if (isNaN(date.getTime())) {
        // Try format like "2025-12-04 15:49:00.170"
        date = new Date(utcTimestamp.replace(' ', 'T') + 'Z')
      }
    } else if (typeof utcTimestamp === 'number') {
      date = new Date(utcTimestamp)
    } else {
      return utcTimestamp
    }

    // Check if date is valid
    if (isNaN(date.getTime())) {
      return utcTimestamp
    }

    // Get the UTC time in milliseconds
    const utcTime = date.getTime()
    
    // Convert to IST by adding 5:30 hours (IST is UTC+5:30)
    const istOffsetMs = 5.5 * 60 * 60 * 1000 // 5 hours 30 minutes in milliseconds
    const istTime = utcTime + istOffsetMs
    
    // Create a date object from IST time (using UTC methods to avoid local timezone issues)
    const istDate = new Date(istTime)
    
    // Get UTC components (which now represent IST since we added the offset)
    const year = istDate.getUTCFullYear()
    const month = String(istDate.getUTCMonth() + 1).padStart(2, '0')
    const day = String(istDate.getUTCDate()).padStart(2, '0')
    const hours = String(istDate.getUTCHours()).padStart(2, '0')
    const minutes = String(istDate.getUTCMinutes()).padStart(2, '0')
    const seconds = String(istDate.getUTCSeconds()).padStart(2, '0')
    const milliseconds = String(istDate.getUTCMilliseconds()).padStart(3, '0')

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds} IST`
  } catch (error) {
    console.error('Error converting UTC to IST:', error)
    return utcTimestamp
  }
}

/**
 * Format timestamp showing both UTC and IST
 */
export function formatTimestampWithBoth(utcTimestamp) {
  if (!utcTimestamp || utcTimestamp === 'N/A') {
    return 'N/A'
  }

  const ist = convertUTCToIST(utcTimestamp)
  return {
    utc: utcTimestamp,
    ist: ist,
    display: `${utcTimestamp} (${ist})`
  }
}

