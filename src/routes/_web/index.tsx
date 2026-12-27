import { createFileRoute } from "@tanstack/react-router"
import { HeroSection } from "./-home-components/hero"
import { WorldsSection } from "./-home-components/worlds"
import { PagesSection } from "./-home-components/pages"
import { TeachersSection } from "./-home-components/teachers"
import { FeaturesSection } from "./-home-components/features"
import { FAQSection } from "./-home-components/faq"
import { FooterSection } from "./-home-components/footer"

export const Route = createFileRoute("/_web/")({
  component: Index,
})

function Index() {
  return (
    <div className="mx-auto flex w-full flex-col items-center justify-center">
      <HeroSection />
      <WorldsSection />
      <PagesSection />
      <TeachersSection />
      <FeaturesSection />
      <FAQSection className="px-4 lg:px-8" />
      <FooterSection className="px-4 lg:px-8" />
    </div>
  )
}
