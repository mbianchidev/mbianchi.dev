import Link from 'next/link'
import styles from '@/app/home.module.css'

export function Announcement() {
  return (
    <aside className={styles.announcement} aria-label="Announcement">
      <p>
        <strong>New job!</strong> I now work at Grafana Labs as a Member of Technical Staff.
      </p>
      <Link href="/customers">
        See where else I worked
        <span aria-hidden="true">→</span>
      </Link>
    </aside>
  )
}
