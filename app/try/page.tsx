import { TryFlow } from '@/components/try/try-flow'
import { JsonLd } from '@/components/seo/json-ld'
import { webPageSchema } from '@/lib/structured-data'
import { TRY_DESCRIPTION, TRY_TITLE, pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: TRY_TITLE,
  description: TRY_DESCRIPTION,
  path: '/try',
})

export default function TryPage() {
  return (
    <>
      <JsonLd
        data={webPageSchema({
          path: '/try',
          name: TRY_TITLE,
          description: TRY_DESCRIPTION,
        })}
      />
      <TryFlow />
    </>
  )
}
