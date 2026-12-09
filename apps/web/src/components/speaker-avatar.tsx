'use client'

import Image from 'next/image'
import { useState } from 'react'
import { UserRound } from 'lucide-react'
import type { Event } from '@/lib/events'
import styles from './card-elements.module.css'

export function SpeakerAvatar({ speaker }: { speaker: Event['speakers'][number] }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  const src =
    speaker.photoUrl && /^(https?:\/\/|\/[^/])/.test(speaker.photoUrl)
      ? speaker.photoUrl
      : undefined
  return (
    <span className={styles.avatar} title={speaker.name}>
      {src && failedSrc !== src ? (
        <Image
          src={src}
          width={96}
          height={96}
          alt={speaker.name}
          unoptimized
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <>
          <UserRound size={22} aria-hidden="true" />
          <span className="sr-only">{speaker.name}</span>
        </>
      )}
    </span>
  )
}
