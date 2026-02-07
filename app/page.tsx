import Navbar from '@/components/shared/Navbar'
import Hero from '@/components/landing/Hero'
import Features from '@/components/landing/Features'
import ActivityFeed from '@/components/landing/ActivityFeed'
import CallToAction from '@/components/landing/CallToAction'

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <Features />
      <ActivityFeed />
      <CallToAction />
      
      <footer className="bg-muted py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground text-sm">
          <p>© {new Date().getFullYear()} PantauKerja. All rights reserved.</p>
        </div>
      </footer>
    </main>
  )
}
