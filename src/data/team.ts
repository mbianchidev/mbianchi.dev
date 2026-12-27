import type { StaticImageData } from 'next/image'
import ceo from '@/assets/team/ceo.webp'
import devrel from '@/assets/team/devrel.webp'
import karaoke from '@/assets/team/karaoke.webp'
import legal from '@/assets/team/legal.webp'
import people from '@/assets/team/people.webp'
import platform from '@/assets/team/platform.webp'
import solutions from '@/assets/team/solutions.webp'
import strategy from '@/assets/team/strategy.webp'
import support from '@/assets/team/support.webp'
import technicalStaff from '@/assets/team/technical-staff.webp'

export interface TeamMember {
  id: string
  role: string
  bio: string
  photo: StaticImageData
  alt: string
}

export const teamMembers: TeamMember[] = [
  {
    id: 'ceo',
    role: 'Founder & CEO',
    bio: 'Has the vision. Then checks the org chart and finds out who has to build it.',
    photo: ceo,
    alt: 'Matteo looking up into the distance at KCD Utrecht, conference lanyard on',
  },
  {
    id: 'platform',
    role: 'VP of Platform Engineering',
    bio: 'Merged 40+ PRs in Kubernetes and co-authored the CNPA exam. Still googles the kubectl flags.',
    photo: platform,
    alt: 'Matteo mid-explanation on stage at KCD Denmark, one hand stretched out',
  },
  {
    id: 'strategy',
    role: 'Chief Strategy Officer',
    bio: 'Was hired for the pose. The strategy is “it depends”.',
    photo: strategy,
    alt: 'Matteo in a dark blazer with bleached hair, chin resting on his fist',
  },
  {
    id: 'devrel',
    role: 'Head of DevRel',
    bio: '20+ conference talks. Give him a microphone and you are not getting it back.',
    photo: devrel,
    alt: 'Matteo talking into a microphone during a panel',
  },
  {
    id: 'solutions',
    role: 'Head of Solutions Engineering',
    bio: 'Made President’s Club at GitHub. The demo worked five minutes ago, he swears.',
    photo: solutions,
    alt: 'Matteo typing on a laptop during a live demo',
  },
  {
    id: 'people',
    role: 'Head of People',
    bio: 'Looks after a headcount of one. Performance reviews are awkward.',
    photo: people,
    alt: 'Studio headshot of Matteo in round glasses and a black T-shirt',
  },
  {
    id: 'legal',
    role: 'General Counsel',
    bio: 'Not a lawyer. Owns one blazer, so he got the job.',
    photo: legal,
    alt: 'Matteo in a dark blazer with his arms crossed, looking away from the camera',
  },
  {
    id: 'karaoke',
    role: 'VP of Karaoke',
    bio: 'Leads a band in Berlin and builds a karaoke machine. The only department that is always on time.',
    photo: karaoke,
    alt: 'Double exposure of Matteo singing into a microphone in a dark room',
  },
  {
    id: 'technical-staff',
    role: 'Member of Technical Staff',
    bio: 'Our newest title. You will find him at Grafana Labs, the rest of the team is very proud.',
    photo: technicalStaff,
    alt: 'Matteo with a moustache next to his laptop on stage in Barcelona',
  },
  {
    id: 'support',
    role: 'Customer Support',
    bio: 'Did you try turning it off and on again? He did, that is why he is here.',
    photo: support,
    alt: 'Matteo looking to the side while speaking at KCD Helsinki',
  },
]
