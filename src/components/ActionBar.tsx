import type { ReactNode } from 'react'

/** The one primary action. Sticky at the bottom on phones, inline on desktop. */
export default function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-peach bg-ink px-4 py-4 md:static md:z-auto md:border-0 md:bg-transparent md:px-0 md:py-0">
      <div className="mx-auto flex max-w-6xl gap-4 [&>*]:flex-1 md:[&>*]:flex-none">{children}</div>
    </div>
  )
}
