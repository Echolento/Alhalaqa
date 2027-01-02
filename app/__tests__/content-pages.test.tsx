import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import HomePage from '@/app/page'
import FeaturesPage from '@/app/features/page'
import FaqPage from '@/app/faq/page'
import AboutPage from '@/app/about/page'
import ContactPage from '@/app/contact/page'
import GuidesPage from '@/app/guides/page'
import TuitionTrackingPage from '@/app/guides/tuition-tracking/page'
import PaymentRemindersPage from '@/app/guides/payment-reminders/page'
import ImportContactsPage from '@/app/guides/import-contacts/page'
import { FAQ_ITEMS, faqGroups, homeFaqItems } from '@/lib/faq'
import { GUIDES } from '@/lib/guides'

function jsonLdNodes(container: HTMLElement) {
  const nodes: any[] = []
  for (const script of Array.from(
    container.querySelectorAll('script[type="application/ld+json"]')
  )) {
    const parsed = JSON.parse(script.innerHTML)
    nodes.push(...(parsed['@graph'] ?? [parsed]))
  }
  return nodes
}

describe('Phase 1 public content pages', () => {
  it('renders the expanded homepage with definition, steps, FAQ preview, and internal links', () => {
    const { container } = render(<HomePage />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('كل معلم قرآن يستحق')
    expect(screen.getByRole('heading', { name: 'ما هي الحلقة؟' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'كيف تعمل الحلقة؟' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'كل حاجة في مكان واحد' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'أسئلة يتكرر السؤال عنها' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'أدوات تعمل مع بعضها' })).toBeNull()
    // The folded tools band contributes its unique items to the capabilities band.
    expect(screen.getByText('إيصالات واضحة قابلة للمراجعة')).toBeInTheDocument()
    expect(screen.getByText('يعمل كتطبيق على هاتفك')).toBeInTheDocument()

    // In-page links and the footer keep every public page one click away.
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'))
    for (const href of ['/features', '/faq', '/guides', '/about', '/contact']) {
      expect(hrefs.filter((value) => value === href).length).toBeGreaterThanOrEqual(1)
    }
    // The top of the page stays a single logo bar without a secondary nav row.
    expect(screen.queryByRole('navigation', { name: 'التنقل الرئيسي' })).toBeNull()
    expect(screen.getByRole('navigation', { name: 'المنتج' })).toBeInTheDocument()

    // Only the three homepage preview questions appear; the definition stays above.
    expect(homeFaqItems()).toHaveLength(3)
    for (const item of homeFaqItems()) {
      expect(screen.getByText(item.question)).toBeInTheDocument()
    }
    expect(screen.queryByText('ما هي منصة الحلقة؟')).toBeNull()
    expect(screen.queryByText('كيف أضيف طلابي إلى الحلقة؟')).toBeNull()

    // Mobile in-page index points at sections already on the page.
    const index = screen.getByRole('navigation', { name: 'فهرس الصفحة' })
    const indexLinks = Array.from(index.querySelectorAll('a')).map(
      (a) => a.getAttribute('href') ?? ''
    )
    expect(indexLinks).toEqual(['#features', '#how-it-works', '#faq'])
    for (const href of indexLinks) {
      expect(container.querySelector(href)).not.toBeNull()
    }

    const nodes = jsonLdNodes(container)
    expect(nodes.some((node) => node['@type'] === 'SoftwareApplication')).toBe(true)
    expect(nodes.some((node) => node['@type'] === 'FAQPage')).toBe(false)
  })

  it('renders the full FAQ page with grouped collapsed answers and matching schema', () => {
    const { container } = render(<FaqPage />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('الأسئلة الشائعة')
    for (const group of faqGroups()) {
      expect(screen.getByRole('heading', { name: group.title })).toBeInTheDocument()
    }
    expect(faqGroups().flatMap((group) => group.items)).toHaveLength(FAQ_ITEMS.length)
    for (const item of FAQ_ITEMS) {
      expect(screen.getByRole('heading', { name: item.question })).toBeInTheDocument()
      expect(screen.getByText(item.answer)).toBeInTheDocument()
    }
    // Every answer is collapsed behind its question by default.
    const details = Array.from(container.querySelectorAll('details'))
    expect(details).toHaveLength(FAQ_ITEMS.length)
    expect(details.every((detail) => !detail.open)).toBe(true)

    const nodes = jsonLdNodes(container)
    const faq = nodes.find((node) => node['@type'] === 'FAQPage')
    expect(faq).toBeTruthy()
    expect(faq.mainEntity).toHaveLength(FAQ_ITEMS.length)
    expect(faq.mainEntity[0].name).toBe(FAQ_ITEMS[0].question)
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe(FAQ_ITEMS[0].answer)
    expect(nodes.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true)
  })

  it('renders the features page with real product capabilities and schema', () => {
    const { container } = render(<FeaturesPage />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('مميزات الحلقة')
    for (const heading of [
      'تنظيم الطلاب والاشتراكات',
      'متابعة يومية واضحة',
      'رابط دفع خاص بكل ولي أمر',
      'مراجعة الإيصالات والتحقق منها',
      'تذكيرات تلقائية ويدوية',
      'تطبيق على هاتفك',
      'خصوصية بياناتك',
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    }
    const nodes = jsonLdNodes(container)
    expect(nodes.some((node) => node['@type'] === 'WebPage')).toBe(true)
    expect(nodes.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true)
  })

  it('renders about and contact pages with the public support email', () => {
    const about = render(<AboutPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('عن الحلقة')
    expect(about.container.querySelector('a[href="mailto:hello@alhalaqa.com"]')).not.toBeNull()
    about.unmount()

    const contact = render(<ContactPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('تواصل معنا')
    expect(contact.container.querySelector('a[href="mailto:hello@alhalaqa.com"]')).not.toBeNull()
  })

  it('lists every guide on the hub and renders each guide with Article schema', () => {
    const hub = render(<GuidesPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('دليل المعلم')
    for (const guide of GUIDES) {
      expect(
        hub.container.querySelector(`a[href="/guides/${guide.slug}"]`)
      ).not.toBeNull()
    }
    hub.unmount()

    for (const [Component, guide] of [
      [TuitionTrackingPage, GUIDES[0]],
      [PaymentRemindersPage, GUIDES[1]],
      [ImportContactsPage, GUIDES[2]],
    ] as const) {
      const { container, unmount } = render(<Component />)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(guide.heading)
      const article = jsonLdNodes(container).find((node) => node['@type'] === 'Article')
      expect(article).toBeTruthy()
      expect(article.headline).toBe(guide.heading)
      expect(article.inLanguage).toBe('ar')
      expect(article.datePublished).toBe('2026-12-29')
      expect(container.querySelector('a[href="/privacy"]')).not.toBeNull()
      unmount()
    }
  })

  it('renders example reminder templates clearly as editable examples', () => {
    render(<PaymentRemindersPage />)
    expect(screen.getByText('قوالب رسائل جاهزة')).toBeInTheDocument()
    expect(screen.getByText('يوم الاستحقاق')).toBeInTheDocument()
    expect(screen.getAllByText(/\[اسم الطالب\]/).length).toBeGreaterThan(0)
  })

  it('positions the product for academies and never promises a free account', () => {
    for (const Page of [HomePage, FaqPage, AboutPage, FeaturesPage]) {
      const { container, unmount } = render(<Page />)
      const text = container.textContent ?? ''
      expect(text).toMatch(/أكاديميات/)
      expect(text).not.toMatch(/مجان/)
      expect(text).not.toMatch(/يديرون حلقاتهم بأنفسهم/)
      unmount()
    }
    for (const item of FAQ_ITEMS) {
      expect(`${item.question} ${item.answer}`).not.toMatch(/مجان/)
    }
  })
})
