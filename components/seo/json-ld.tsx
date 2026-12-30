/**
 * Renders a JSON-LD block. Escapes `<` so a value can never close the script
 * element. Kept as a server-compatible component; no client bundle cost.
 */
export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  )
}
