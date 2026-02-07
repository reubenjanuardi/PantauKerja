'use client'

import { MapPin, ClipboardList, Building2, Wallet } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { motion } from 'framer-motion'

const features = [
  {
    title: 'GPS Attendance',
    description: 'Precise location-based clock-in/out to ensure staff are exactly where they need to be.',
    icon: MapPin,
  },
  {
    title: 'Daily Logbook',
    description: 'Real-time monitoring for security and maintenance staff with photo proof capabilities.',
    icon: ClipboardList,
  },
  {
    title: 'Multi-Branch SaaS',
    description: 'Manage multiple church branches under one organization with centralized control.',
    icon: Building2,
  },
  {
    title: 'Automated Payroll',
    description: 'Generate accurate salary slips based on verified attendance and activity logs automatically.',
    icon: Wallet,
  },
]

const Features = () => {
  return (
    <section id="features" className="py-24 bg-muted/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Everything you need to run smoothly
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Comprehensive tools designed specifically for church operational needs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title + index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="h-full border-border/50 hover:border-primary/50 transition-colors">
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features
