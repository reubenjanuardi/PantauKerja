'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, MapPin } from 'lucide-react'

const activities = [
  {
    id: 1,
    role: 'Security',
    name: 'Budi Santoso',
    action: 'Patrol Checkpoint A',
    time: '09:00 AM',
    status: 'Completed',
    location: 'North Gate',
  },
  {
    id: 2,
    role: 'Coster',
    name: 'Siti Aminah',
    action: 'Cleaned Main Sanctuary',
    time: '09:15 AM',
    status: 'Verified',
    location: 'Main Hall',
  },
  {
    id: 3,
    role: 'Admin',
    name: 'Rina W.',
    action: 'Weekly Schedule Updated',
    time: '09:30 AM',
    status: 'Posted',
    location: 'Office',
  },
  {
    id: 4,
    role: 'Security',
    name: 'Ahmad R.',
    action: 'Package Received',
    time: '10:05 AM',
    status: 'Logged',
    location: 'Reception',
  },
]

const ActivityFeed = () => {
  return (
    <section className="py-24 bg-background overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-6">
              Real-time Operational Visibility
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Stay updated with live feeds of all operational activities. 
              From security patrols to maintenance tasks, everything is logged 
              with location and timestamps.
            </p>
            <ul className="space-y-4 mb-8">
              {['Live GPS Tracking', 'Photo Evidence Verification', 'Instant Notifications'].map((item, i) => (
                <li key={i} className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <span className="text-foreground font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="relative"
          >
            {/* Decoration */}
            <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-xl blur-xl" />
            
            <Card className="relative border-border shadow-2xl">
              <CardHeader className="border-b border-border/50 bg-muted/30">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                  Live Activity Feed
                  <Badge variant="secondary" className="ml-auto bg-green-500/10 text-green-600 hover:bg-green-500/20">
                    Live
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {activities.map((activity) => (
                    <div key={activity.id} className="p-4 flex items-start gap-4 hover:bg-muted/30 transition-colors">
                      <Avatar>
                        <AvatarFallback className={activity.role === 'Security' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}>
                          {activity.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <p className="text-sm font-medium text-foreground truncate">
                            {activity.name} <span className="text-muted-foreground font-normal">• {activity.role}</span>
                          </p>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {activity.time}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/90 font-medium">
                          {activity.action}
                        </p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          {activity.location}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="p-4 text-center">
                    <span className="text-xs text-muted-foreground animate-pulse">
                      Updating...
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        
        </div>
      </div>
    </section>
  )
}

export default ActivityFeed
