import { Button } from "@/components/ui/button"
import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { HomeOrrery } from "./home-orrery"

export const HeroSection = () => {
  return (
    <section className="home-hero home-starfield relative isolate min-h-[min(88svh,52rem)] w-full overflow-hidden">
      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,34rem)] lg:gap-8 lg:px-8 lg:py-24">
        <div className="space-y-8 text-center lg:text-left">
          <div className="mx-auto max-w-3xl text-4xl font-bold text-white md:text-6xl lg:mx-0">
            <h1 className="font-heading tracking-tight">
              SolSim is a
              <span className="bg-linear-to-r from-[#F0ABFC] to-[#7DD3FC] bg-clip-text px-2 text-transparent">
                sandbox
              </span>
              to learn about the Solar System
            </h1>
          </div>

          <p className="mx-auto max-w-xl text-lg text-slate-300 md:text-xl lg:mx-0">
            Scholars explore interactive models and guided lessons; teachers get
            printable activities and worksheets for the same concepts
            off-screen.
          </p>

          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Button asChild className="group/arrow w-5/6 font-bold sm:w-auto">
              <Link to="/" hash="pages">
                Start learning
                <ArrowRight className="ml-2 size-5 transition-transform group-hover/arrow:translate-x-1" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-5/6 border-white/30 bg-white/5 font-bold text-white hover:bg-white/10 hover:text-white sm:w-auto"
            >
              <Link to="/" hash="teachers">
                I&apos;m a teacher
              </Link>
            </Button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[22rem] sm:max-w-[28rem] lg:max-w-none">
          <HomeOrrery />
        </div>
      </div>
    </section>
  )
}
