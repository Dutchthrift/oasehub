import { Route, Switch } from 'wouter'
import { Sidebar } from '@/components/layout/Sidebar'
import { Dashboard } from '@/pages/Dashboard'
import { Calendar } from '@/pages/Calendar'
import { Projects } from '@/pages/Projects'
import { Inventory } from '@/pages/Inventory'
import { Clients } from '@/pages/Clients'
import { Tasks } from '@/pages/Tasks'
import { Inbox } from '@/pages/Inbox'
import { Login } from '@/pages/Login'
import { useAuth } from '@/hooks/useAuth'

function App() {
    const { user, isLoading } = useAuth()

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="animate-pulse text-oase-taupe">Loading...</div>
            </div>
        )
    }

    if (!user) {
        return <Login />
    }

    return (
        <div className="min-h-screen flex bg-oase-surface/50">
            <Sidebar />
            <main className="flex-1 overflow-auto">
                <Switch>
                    <Route path="/" component={Dashboard} />
                    <Route path="/calendar" component={Calendar} />
                    <Route path="/projects" component={Projects} />
                    <Route path="/projects/:id" component={Projects} />
                    <Route path="/inventory" component={Inventory} />
                    <Route path="/clients" component={Clients} />
                    <Route path="/tasks" component={Tasks} />
                    <Route path="/inbox" component={Inbox} />
                    <Route>
                        <div className="p-8 text-center text-muted-foreground">
                            404 - Page not found
                        </div>
                    </Route>
                </Switch>
            </main>
        </div>
    )
}

export default App
