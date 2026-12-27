import Image from 'next/image'
import { PageHero } from '@/components/PageHero'
import { teamMembers } from '@/data/team'
import { createPageMetadata } from '@/lib/siteMetadata'
import innerStyles from '@/app/inner.module.css'
import styles from './team.module.css'

export const metadata = createPageMetadata({
  title: 'Meet the Team — Matteo',
  description: 'Meet the people behind Matteo: engineering, sales, legal, support, and karaoke. They are all Matteo Bianchi.',
  path: '/team/',
})

export default function Team() {
  return (
    <div className={innerStyles.page}>
      <PageHero
        path="/team"
        title="Meet the team."
        description="Ten departments, one payroll. Standups are quick and everybody always agrees, mostly."
      />

      <section className={innerStyles.sectionSoft} aria-label="Team members">
        <ul className={`${innerStyles.sectionInner} ${styles.roster}`}>
          {teamMembers.map((member, index) => (
            <li key={member.id} className={styles.member} data-team-member={member.id}>
              <Image
                src={member.photo}
                alt={member.alt}
                className={styles.photo}
                loading={index < 2 ? 'eager' : 'lazy'}
              />
              <h2>{member.role}</h2>
              <p className={styles.name}>Matteo Bianchi</p>
              <p className={styles.bio}>{member.bio}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
