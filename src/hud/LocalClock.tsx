import { useEffect, useState } from 'react'
import { profile } from '../content'

const format = new Intl.DateTimeFormat('en-GB', {
  timeZone: profile.timezone,
  hour: '2-digit',
  minute: '2-digit',
})

/** Ciudad + hora local de Victoria (Europe/Madrid), sea cual sea la zona del visitante. */
export function LocalClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(id)
  }, [])
  return (
    <p className="flex flex-col">
      <span className="hud-label whitespace-nowrap">{profile.clockCity}</span>
      <time className="hud-value text-xs" dateTime={now.toISOString()}>
        {format.format(now)} CET
      </time>
    </p>
  )
}
