import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'

/**
 * Text typed where it will be read, as it will look (DESIGN.md, Create an item): no label above and no line, except while
 * someone types in it.
 */
const BARE =
  'block w-full rounded-none border-0 bg-transparent p-0 outline-none placeholder:text-fg-subtle focus:shadow-[0_1px_0_var(--brand-secondary)]'

type Label = { 'aria-label': string }

/** A title. */
export function BareTitleField(props: InputHTMLAttributes<HTMLInputElement> & Label) {
  return (
    <input
      type="text"
      autoComplete="off"
      className={`${BARE} h-12 text-[28px] font-medium tracking-[-0.03em] sm:text-[34px]`}
      {...props}
    />
  )
}

/** A few lines of text. */
export function BareTextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement> & Label) {
  return (
    <textarea rows={4} className={`${BARE} resize-none text-base leading-[1.6] sm:text-[15px]`} {...props} />
  )
}
